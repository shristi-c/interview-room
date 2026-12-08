const crypto = require('crypto');
const express = require('express');
const Session = require('../models/Session');
const auth = require('../middleware/auth');

const router = express.Router();

// POST /api/sessions  -> create a room. The creator becomes the interviewer.
router.post('/', auth, async (req, res) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
    const session = await Session.create({
      roomId: crypto.randomBytes(4).toString('hex'), // e.g. "9f3a1c7e"
      title: title || 'Mock interview',
      interviewer: req.user.id,
    });
    res.status(201).json({ session });
  } catch (err) {
    console.error('create session error:', err);
    res.status(500).json({ message: 'Could not create the room' });
  }
});

// GET /api/sessions  -> my history (as interviewer or candidate)
router.get('/', auth, async (req, res) => {
  try {
    const sessions = await Session.find({
      $or: [{ interviewer: req.user.id }, { candidate: req.user.id }],
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('interviewer candidate', 'name')
      .populate('question', 'title difficulty')
      .lean();

    const withRole = sessions.map((s) => ({
      ...s,
      myRole: String(s.interviewer?._id) === req.user.id ? 'interviewer' : 'candidate',
    }));
    res.json({ sessions: withRole });
  } catch (err) {
    console.error('list sessions error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/sessions/:roomId  -> used by the Room page to check the room exists
router.get('/:roomId', auth, async (req, res) => {
  try {
    const session = await Session.findOne({ roomId: req.params.roomId })
      .populate('interviewer candidate', 'name')
      .lean();
    if (!session) return res.status(404).json({ message: 'Room not found' });
    res.json({ session });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/sessions/:roomId/feedback  -> interviewer rates the candidate after the session ends
router.put('/:roomId/feedback', auth, async (req, res) => {
  try {
    const rating = Number(req.body?.rating);
    const comments = typeof req.body?.comments === 'string' ? req.body.comments.slice(0, 2000) : '';
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5' });
    }

    const session = await Session.findOne({ roomId: req.params.roomId });
    if (!session) return res.status(404).json({ message: 'Room not found' });
    if (String(session.interviewer) !== req.user.id) {
      return res.status(403).json({ message: 'Only the interviewer can leave feedback' });
    }
    if (session.status !== 'ended') {
      return res.status(400).json({ message: 'End the session before leaving feedback' });
    }

    session.feedback = { rating, comments };
    await session.save();
    res.json({ ok: true });
  } catch (err) {
    console.error('feedback error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
