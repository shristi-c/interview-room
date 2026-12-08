import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/axios.js';

export default function History() {
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/sessions')
      .then((res) => setSessions(res.data.sessions))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!sessions) return <p className="muted">Loading…</p>;

  return (
    <>
      <h1>Session history</h1>
      {sessions.length === 0 && (
        <p className="muted">No sessions yet. Start a room from the dashboard and your interviews will appear here.</p>
      )}
      <div className="stack">
        {sessions.map((s) => (
          <div className="card" key={s._id}>
            <div className="row between">
              <strong>{s.title}</strong>
              <span className={`badge status-${s.status}`}>{s.status}</span>
            </div>
            <p className="muted">
              {new Date(s.createdAt).toLocaleString()} · room {s.roomId} · you were the {s.myRole}
            </p>
            <p>
              Question: {s.question?.title || 'none chosen'} · Interviewer: {s.interviewer?.name} · Candidate:{' '}
              {s.candidate?.name || 'nobody joined'}
            </p>
            {s.verdict?.submitted && (
              <p>Result: {s.verdict.passed} of {s.verdict.total} tests passed</p>
            )}
            {s.feedback?.rating && (
              <p>
                Rating: {s.feedback.rating} of 5{s.feedback.comments ? ` — ${s.feedback.comments}` : ''}
              </p>
            )}
            {s.status !== 'ended' && (
              <Link className="btn btn-small" to={`/room/${s.roomId}`}>Open room</Link>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
