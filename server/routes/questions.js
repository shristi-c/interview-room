const express = require('express');
const Question = require('../models/Question');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/questions  -> id, title, difficulty only. Test cases are NEVER sent to the browser.
router.get('/', auth, async (req, res) => {
  try {
    const questions = await Question.find().select('title difficulty').sort({ createdAt: 1, _id: 1 });
    res.json({ questions });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
