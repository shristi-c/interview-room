import { useState } from 'react';
import api, { errorMessage } from '../api/axios.js';

export default function FeedbackForm({ roomId, onDone }) {
  const [rating, setRating] = useState(3);
  const [comments, setComments] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.put(`/sessions/${roomId}/feedback`, { rating: Number(rating), comments });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="modal-card">
      <h2>Session saved</h2>
      <p className="muted">Rate the candidate. They will see this in their history.</p>
      <div className="field">
        <label htmlFor="rating">Rating</label>
        <select id="rating" value={rating} onChange={(e) => setRating(e.target.value)}>
          <option value="1">1 – Needs a lot of work</option>
          <option value="2">2 – Below expectations</option>
          <option value="3">3 – Meets expectations</option>
          <option value="4">4 – Strong</option>
          <option value="5">5 – Excellent</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="comments">Comments</label>
        <textarea
          id="comments"
          rows="4"
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          placeholder="What went well? What should they practise?"
        />
      </div>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button type="button" className="btn" onClick={onDone}>Skip</button>
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save feedback'}</button>
      </div>
    </form>
  );
}
