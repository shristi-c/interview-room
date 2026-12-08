const mongoose = require('mongoose');
const Session = require('../models/Session');
const Question = require('../models/Question');
const { verifyToken } = require('../utils/token');
const TEMPLATES = require('../constants/templates');
const { rooms } = require('./roomStore');

const MAX_CODE = 50000;

// ---------- helpers ----------
function buildTimer(room) {
  if (!room.timer) return null;
  // serverNow lets every browser correct for its own clock being a few seconds off
  return { startedAt: room.timer.startedAt, durationMs: room.timer.durationMs, serverNow: Date.now() };
}

const listUsers = (room) =>
  Array.from(room.users.values()).map((u) => ({ name: u.name, role: u.role }));

function snapshot(room) {
  return {
    code: room.code,
    language: room.language,
    question: room.question,
    timer: buildTimer(room),
    lastResult: room.lastResult,
    users: listUsers(room),
  };
}

async function createRoomState(session) {
  let question = null;
  if (session.question) {
    question = await Question.findById(session.question).select('-testCases').lean();
  }
  const language = session.language || 'python';
  return {
    code: session.finalCode || TEMPLATES[language] || '',
    language,
    question,
    timer: null,
    lastResult: null,
    lastVerdict: null,
    users: new Map(),
    cleanupTimer: null,
  };
}

// ---------- main ----------
module.exports = function registerRoomHandlers(io) {
  // Every socket must present a valid JWT before it can do anything.
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      const payload = verifyToken(token);
      socket.user = { id: payload.id, name: payload.name };
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  // The server decides who a socket is and which room it is in. Never trust the client for that.
  const ctxOf = (socket) => {
    const roomId = socket.data.roomId;
    const room = roomId && rooms.get(roomId);
    const me = room && room.users.get(socket.id);
    return room && me ? { roomId, room, me } : null;
  };

  io.on('connection', (socket) => {
    // ---- join ----
    socket.on('join-room', async (payload, ack = () => {}) => {
      try {
        const roomId = payload && payload.roomId;
        if (typeof roomId !== 'string') return ack({ ok: false, error: 'Invalid room' });

        const session = await Session.findOne({ roomId });
        if (!session) return ack({ ok: false, error: 'Room not found' });
        if (session.status === 'ended') return ack({ ok: false, error: 'This session has already ended' });

        // Roles: creator = interviewer, first other person = candidate, everyone else = observer
        const uid = socket.user.id;
        let role = 'observer';
        if (String(session.interviewer) === uid) {
          role = 'interviewer';
        } else if (!session.candidate || String(session.candidate) === uid) {
          role = 'candidate';
          if (!session.candidate) {
            session.candidate = uid;
            session.status = 'active';
            await session.save();
          }
        }

        let room = rooms.get(roomId);
        if (!room) {
          room = await createRoomState(session);
          rooms.set(roomId, room);
        }
        clearTimeout(room.cleanupTimer);

        socket.join(roomId);
        socket.data.roomId = roomId;
        room.users.set(socket.id, { userId: uid, name: socket.user.name, role });

        io.to(roomId).emit('users-update', listUsers(room));
        ack({ ok: true, role, state: snapshot(room) });
      } catch (err) {
        console.error('join-room error:', err);
        ack({ ok: false, error: 'Could not join the room' });
      }
    });

    // ---- live code sync ----
    socket.on('code-change', (code) => {
      const ctx = ctxOf(socket);
      if (!ctx || ctx.me.role === 'observer') return;
      if (typeof code !== 'string' || code.length > MAX_CODE) return;
      ctx.room.code = code;
      socket.to(ctx.roomId).emit('code-change', code); // everyone EXCEPT the sender
    });

    // ---- language ----
    socket.on('language-change', (language) => {
      const ctx = ctxOf(socket);
      if (!ctx || ctx.me.role === 'observer') return;
      if (typeof language !== 'string' || !TEMPLATES[language]) return;
      ctx.room.language = language;
      ctx.room.code = TEMPLATES[language];
      io.to(ctx.roomId).emit('language-change', { language, code: ctx.room.code });
    });

    // ---- question (interviewer only) ----
    socket.on('set-question', async (questionId) => {
      try {
        const ctx = ctxOf(socket);
        if (!ctx) return;
        if (ctx.me.role !== 'interviewer') {
          return socket.emit('error-message', 'Only the interviewer can choose the question');
        }
        if (!mongoose.isValidObjectId(questionId)) return;
        const q = await Question.findById(questionId).select('-testCases').lean(); // never send test cases
        if (!q) return;
        ctx.room.question = q;
        ctx.room.lastVerdict = null;
        await Session.updateOne({ roomId: ctx.roomId }, { question: q._id });
        io.to(ctx.roomId).emit('question-update', q);
      } catch (err) {
        console.error('set-question error:', err);
      }
    });

    // ---- timer (interviewer only) ----
    socket.on('timer-start', (minutes) => {
      const ctx = ctxOf(socket);
      if (!ctx || ctx.me.role !== 'interviewer') return;
      const m = Number(minutes);
      if (!Number.isFinite(m) || m < 1 || m > 180) return;
      ctx.room.timer = { startedAt: Date.now(), durationMs: Math.round(m * 60 * 1000) };
      io.to(ctx.roomId).emit('timer-update', buildTimer(ctx.room));
    });

    socket.on('timer-stop', () => {
      const ctx = ctxOf(socket);
      if (!ctx || ctx.me.role !== 'interviewer') return;
      ctx.room.timer = null;
      io.to(ctx.roomId).emit('timer-update', null);
    });

    // ---- end session (interviewer only): save everything to MongoDB ----
    socket.on('end-session', async (_payload, ack = () => {}) => {
      const ctx = ctxOf(socket);
      if (!ctx || ctx.me.role !== 'interviewer') {
        return ack({ ok: false, error: 'Only the interviewer can end the session' });
      }
      try {
        const { room, roomId } = ctx;
        await Session.updateOne(
          { roomId },
          {
            status: 'ended',
            finalCode: room.code,
            language: room.language,
            question: room.question ? room.question._id : null,
            verdict: room.lastVerdict || { passed: 0, total: 0, submitted: false },
            endedAt: new Date(),
          }
        );
        io.to(roomId).emit('session-ended');
        clearTimeout(room.cleanupTimer);
        rooms.delete(roomId);
        ack({ ok: true });
      } catch (err) {
        console.error('end-session error:', err);
        ack({ ok: false, error: 'Could not save the session' });
      }
    });

    // ---- leave ----
    socket.on('disconnect', async () => {
      const roomId = socket.data.roomId;
      const room = roomId && rooms.get(roomId);
      if (!room) return;

      room.users.delete(socket.id);
      io.to(roomId).emit('users-update', listUsers(room));

      if (room.users.size === 0) {
        // Everyone left: keep the code safe in MongoDB, free the memory after an hour
        Session.updateOne({ roomId }, { finalCode: room.code, language: room.language }).catch(() => {});
        room.cleanupTimer = setTimeout(() => {
          const r = rooms.get(roomId);
          if (r && r.users.size === 0) rooms.delete(roomId);
        }, 60 * 60 * 1000);
      }
    });
  });
};
