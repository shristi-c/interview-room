const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config();

const http = require('http');
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const registerRoomHandlers = require('./sockets/roomHandler');

// ---- fail fast if the .env is incomplete ----
for (const key of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`\nMissing ${key}. Copy server/.env.example to server/.env and fill it in.\n`);
    process.exit(1);
  }
}
if (!process.env.JUDGE0_URL) {
  console.warn('Warning: JUDGE0_URL is not set. The editor works, but Run/Submit will fail until you set it.');
}

const app = express();
const server = http.createServer(app);

// Needed on Render/Railway so rate limiting sees the real client IP
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '200kb' }));

// Socket.IO has its OWN cors setting, separate from Express
const io = new Server(server, { cors: { origin: allowedOrigins, methods: ['GET', 'POST'] } });
app.set('io', io); // so REST routes can broadcast to rooms

// ---- routes ----
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use(
  '/api/auth',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false })
);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/questions', require('./routes/questions'));
app.use('/api/sessions', require('./routes/sessions'));
app.use('/api', require('./routes/run')); // /api/languages, /api/run, /api/submit

app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// ---- last-resort error handler ----
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
});

// ---- sockets ----
registerRoomHandlers(io);

// ---- start ----
const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => server.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
