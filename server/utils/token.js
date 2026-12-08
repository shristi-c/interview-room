const jwt = require('jsonwebtoken');

function signToken(user) {
  return jwt.sign({ id: user._id.toString(), name: user.name }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
}

// Throws if the token is missing, tampered with, or expired.
function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = { signToken, verifyToken };
