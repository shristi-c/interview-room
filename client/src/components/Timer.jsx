import { useEffect, useState } from 'react';

const format = (ms) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  return `${String(m).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

// The server sends ONE start time. Each browser counts down by itself,
// so late joiners see the right time and nothing is broadcast every second.
export default function Timer({ timer, isInterviewer, onStart, onStop }) {
  const [now, setNow] = useState(Date.now());
  const [minutes, setMinutes] = useState(30);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  if (!timer) {
    if (!isInterviewer) return <div className="timer muted">No timer</div>;
    return (
      <div className="timer">
        <input
          type="number"
          min="1"
          max="180"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          aria-label="Minutes"
        />
        <span className="muted">min</span>
        <button className="btn btn-small" onClick={() => onStart(Number(minutes))}>Start timer</button>
      </div>
    );
  }

  // timer.offset = (server clock - my clock), measured when the timer arrived
  const remaining = timer.startedAt + timer.durationMs - (now + timer.offset);
  const done = remaining <= 0;

  return (
    <div className={`timer ${done ? 'timer-done' : remaining < 60000 ? 'timer-low' : ''}`}>
      <strong>{done ? "Time's up" : format(remaining)}</strong>
      {isInterviewer && <button className="btn btn-small" onClick={onStop}>Stop</button>}
    </div>
  );
}
