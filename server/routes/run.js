const express = require('express');
const rateLimit = require('express-rate-limit');
const auth = require('../middleware/auth');
const Question = require('../models/Question');
const { rooms, getParticipant } = require('../sockets/roomStore');
const { getLanguages, resolveLanguageId, runCode } = require('../services/judge0');

const router = express.Router();
const MAX_CODE = 50000;

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many runs. Please wait a minute and try again.' },
});

// Ignores trailing spaces/newlines so "5\n" and "5" both match.
const normalize = (s) =>
  (s || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .trim();

// Shared checks for /run and /submit. Returns null (and responds) if something is wrong.
function validate(req, res) {
  const { roomId, language, code, stdin } = req.body || {};
  if ([roomId, language, code].some((v) => typeof v !== 'string')) {
    res.status(400).json({ message: 'roomId, language and code are required' });
    return null;
  }
  if (code.length > MAX_CODE) {
    res.status(400).json({ message: `Code is too long (max ${MAX_CODE} characters)` });
    return null;
  }
  const room = rooms.get(roomId);
  if (!room) {
    res.status(404).json({ message: 'This room is not active' });
    return null;
  }
  const me = getParticipant(room, req.user.id);
  if (!me || me.role === 'observer') {
    res.status(403).json({ message: 'You are not allowed to run code in this room' });
    return null;
  }
  return {
    room,
    roomId,
    language,
    code,
    me,
    stdin: typeof stdin === 'string' ? stdin.slice(0, 10000) : '',
  };
}

// GET /api/languages
router.get('/languages', auth, async (req, res) => {
  try {
    const list = await getLanguages();
    res.json(list.map(({ key, label, monaco }) => ({ key, label, monaco })));
  } catch (err) {
    res.status(502).json({ message: err.message });
  }
});

// POST /api/run  -> run with custom input (the "Run" button)
router.post('/run', auth, limiter, async (req, res) => {
  const v = validate(req, res);
  if (!v) return;
  try {
    const languageId = await resolveLanguageId(v.language);
    const r = await runCode({ source: v.code, languageId, stdin: v.stdin });
    const payload = {
      type: 'run',
      by: v.me.name,
      status: r.status,
      stdout: r.stdout,
      error: [r.compileOutput, r.stderr, r.message].filter(Boolean).join('\n'),
      time: r.time,
    };
    v.room.lastResult = payload;
    req.app.get('io').to(v.roomId).emit('run-result', payload);
    res.json(payload);
  } catch (err) {
    res.status(502).json({ message: err.message });
  }
});

// POST /api/submit  -> run against ALL test cases of the current question (the "Submit" button)
router.post('/submit', auth, limiter, async (req, res) => {
  const v = validate(req, res);
  if (!v) return;
  if (!v.room.question) return res.status(400).json({ message: 'No question has been selected yet' });

  try {
    const question = await Question.findById(v.room.question._id).lean(); // includes hidden tests
    if (!question) return res.status(404).json({ message: 'Question not found' });

    const languageId = await resolveLanguageId(v.language);
    const results = [];
    let compileError = '';

    for (let i = 0; i < question.testCases.length; i++) {
      const tc = question.testCases[i];
      const r = await runCode({ source: v.code, languageId, stdin: tc.input });

      if (r.statusId === 6) {
        // 6 = compilation error: no point running the remaining tests
        compileError = r.compileOutput || r.message || 'Compilation failed';
        break;
      }

      const passed = r.statusId === 3 && normalize(r.stdout) === normalize(tc.expectedOutput);
      const item = { index: i + 1, hidden: tc.hidden, passed, status: r.status, time: r.time };
      if (!tc.hidden) {
        // Only visible tests reveal input / expected / actual. Hidden ones show pass or fail only.
        item.input = tc.input;
        item.expected = tc.expectedOutput;
        item.actual = r.stdout;
        item.error = r.stderr;
      }
      results.push(item);
    }

    const total = question.testCases.length;
    const passedCount = results.filter((x) => x.passed).length;
    const payload = {
      type: 'submit',
      by: v.me.name,
      questionTitle: question.title,
      passed: passedCount,
      total,
      compileError,
      results,
    };
    v.room.lastResult = payload;
    v.room.lastVerdict = { passed: passedCount, total, submitted: true };
    req.app.get('io').to(v.roomId).emit('submit-result', payload);
    res.json(payload);
  } catch (err) {
    res.status(502).json({ message: err.message });
  }
});

module.exports = router;
