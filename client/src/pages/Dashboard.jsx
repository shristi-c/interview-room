import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [joinId, setJoinId] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const createRoom = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      const { data } = await api.post('/sessions', { title });
      navigate(`/room/${data.session.roomId}`);
    } catch (err) {
      setError(errorMessage(err));
      setCreating(false);
    }
  };

  const joinRoom = (e) => {
    e.preventDefault();
    // Accepts a bare room id OR a full invite link
    const id = joinId.trim().split('/').filter(Boolean).pop();
    if (id) navigate(`/room/${id}`);
  };

  return (
    <>
      <h1>Hi, {user.name}</h1>
      <p className="muted">Start a room as the interviewer, or join one with a room id or invite link.</p>

      <div className="grid-2">
        <form className="card" onSubmit={createRoom}>
          <h2>Start a room</h2>
          <p className="muted">You become the interviewer. Share the invite link with your candidate.</p>
          <div className="field">
            <label htmlFor="title">Room name (optional)</label>
            <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Frontend screening" maxLength={80} />
          </div>
          {error && <p className="error">{error}</p>}
          <button className="btn btn-primary" disabled={creating}>{creating ? 'Creating…' : 'Create room'}</button>
        </form>

        <form className="card" onSubmit={joinRoom}>
          <h2>Join a room</h2>
          <p className="muted">The first person to join an interviewer's room becomes the candidate. Anyone after that can watch.</p>
          <div className="field">
            <label htmlFor="join">Room id or invite link</label>
            <input id="join" value={joinId} onChange={(e) => setJoinId(e.target.value)} placeholder="9f3a1c7e" required />
          </div>
          <button className="btn">Join room</button>
        </form>
      </div>
    </>
  );
}
