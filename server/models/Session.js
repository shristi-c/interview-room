const mongoose = require('mongoose');

// A Session is one interview room: who ran it, what was asked, how it went.
const sessionSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, unique: true, index: true },
    title: { type: String, default: 'Mock interview', trim: true, maxlength: 80 },
    interviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', default: null },
    language: { type: String, default: 'python' },
    finalCode: { type: String, default: '' },
    verdict: {
      passed: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      submitted: { type: Boolean, default: false },
    },
    feedback: {
      rating: { type: Number, min: 1, max: 5 },
      comments: { type: String, default: '' },
    },
    status: { type: String, enum: ['waiting', 'active', 'ended'], default: 'waiting' },
    endedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Session', sessionSchema);
