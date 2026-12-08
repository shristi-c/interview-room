// Live, in-memory state of every active room.
//   rooms: Map<roomId, { code, language, question, timer, lastResult, lastVerdict, users: Map<socketId, {...}> }>
// Shared between the socket handlers and the REST routes (/run, /submit).
// Note: if the server restarts, live state resets. Finished sessions are safe in MongoDB.
const rooms = new Map();

function getParticipant(room, userId) {
  for (const u of room.users.values()) {
    if (u.userId === userId) return u;
  }
  return null;
}

module.exports = { rooms, getParticipant };
