const { verifyToken } = require('../utils/token');

// Protects REST routes. Expects:  Authorization: Bearer <token>
module.exports = function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Not authorized' });

  try {
    const payload = verifyToken(token);
    req.user = { id: payload.id, name: payload.name };
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token. Please log in again.' });
  }
};
