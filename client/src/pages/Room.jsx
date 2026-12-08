import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api/axios.js';
import { createSocket } from '../socket.js';
import { FALLBACK_LANGUAGES } from '../languages.js';
import CodeEditor from '../components/CodeEditor.jsx';
import OutputPanel from '../components/OutputPanel.jsx';
import QuestionPanel from '../components/QuestionPanel.jsx';
import Timer from '../components/Timer.jsx';
import FeedbackForm from '../components/FeedbackForm.jsx';

// Server sends {startedAt, durationMs, serverNow}. Keep the clock difference so every browser agrees.
const toTimer = (t) =>
  t ? { startedAt: t.startedAt, durationMs: t.durationMs, offset: t.serverNow - Date.now() } : null;

export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();

  const [status, setStatus] = useState('connecting'); // connecting | ready | error
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [role, setRole] = useState('');
  const [users, setUsers] = useState([]);

  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('python');
  const [languages, setLanguages] = useState([]);
  const [question, setQuestion] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [timer, setTimer] = useState(null);

  const [stdin, setStdin] = useState('');
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [ended, setEnded] = useState(false);
  const [copied, setCopied] = useState(false);

  const socketRef = useRef(null);
  const lastRemote = useRef(null); // the last code we RECEIVED from someone else (echo guard)

  // ---------- connect ----------
  useEffect(() => {
    let cancelled = false;

    api.get('/languages')
      .then((res) => !cancelled && setLanguages(res.data))
      .catch(() => !cancelled && setNotice('Run and Submit are unavailable: the server cannot reach Judge0. Check JUDGE0_URL in server/.env.'));
    api.get('/questions')
      .then((res) => !cancelled && setQuestions(res.data.questions))
      .catch(() => {});

    const socket = createSocket();
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join-room', { roomId }, (res) => {
        if (cancelled) return;
        if (!res || !res.ok) {
          setError(res?.error || 'Could not join the room');
          setStatus('error');
          return;
        }
        const s = res.state;
        setRole(res.role);
        setCode(s.code);
        lastRemote.current = s.code;
        setLanguage(s.language);
        setQuestion(s.question);
        setTimer(toTimer(s.timer));
        setUsers(s.users);
        if (s.lastResult) setResult(s.lastResult);
        setNotice('');
        setStatus('ready');
      });
    });

    socket.on('connect_error', (err) => {
      setError(err.message === 'Authentication error' ? 'Your login expired. Please log in again.' : 'Cannot reach the server.');
      setStatus('error');
    });
    socket.on('disconnect', () => setNotice('Connection lost. Trying to reconnect…'));

    socket.on('code-change', (newCode) => {
      lastRemote.current = newCode;
      setCode(newCode);
    });
    socket.on('language-change', ({ language: lang, code: newCode }) => {
      lastRemote.current = newCode;
      setLanguage(lang);
      setCode(newCode);
    });
    socket.on('question-update', (q) => setQuestion(q));
    socket.on('timer-update', (t) => setTimer(toTimer(t)));
    socket.on('users-update', (list) => setUsers(list));
    socket.on('run-result', (r) => setResult(r));
    socket.on('submit-result', (r) => setResult(r));
    socket.on('session-ended', () => setEnded(true));
    socket.on('error-message', (msg) => setNotice(msg));

    return () => {
      cancelled = true;
      socket.disconnect();
    };
  }, [roomId]);

  // ---------- derived ----------
  const canEdit = (role === 'interviewer' || role === 'candidate') && !ended;
  const languageList = languages.length ? languages : FALLBACK_LANGUAGES;
  const monacoLanguage = languageList.find((l) => l.key === language)?.monaco || language;

  // ---------- actions ----------
  const handleCodeChange = (value) => {
    // Monaco may report the change we just applied from a remote update. Ignore that one echo.
    const isEcho = value === lastRemote.current;
    lastRemote.current = null;
    if (isEcho) return;
    setCode(value);
    socketRef.current?.emit('code-change', value);
  };

  const changeLanguage = (e) => {
    const next = e.target.value;
    if (next === language) return;
    if (window.confirm('Switching language replaces the code with a starter template for everyone. Continue?')) {
      socketRef.current?.emit('language-change', next);
    }
  };

  const execute = async (path) => {
    setRunning(true);
    setNotice('');
    try {
      // The result is broadcast to the whole room through the socket ('run-result' / 'submit-result')
      await api.post(path, { roomId, language, code, stdin });
    } catch (err) {
      setNotice(errorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  const endSession = () => {
    if (!window.confirm('End the session for everyone? The code and result will be saved.')) return;
    socketRef.current?.emit('end-session', null, (res) => {
      if (!res?.ok) setNotice(res?.error || 'Could not end the session');
    });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/room/${roomId}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setNotice(`Copy this link manually: ${window.location.origin}/room/${roomId}`);
    }
  };

  // ---------- render ----------
  if (status === 'connecting') return <div className="center-screen muted">Joining room…</div>;
  if (status === 'error') {
    return (
      <div className="center-screen">
        <div className="card narrow">
          <h2>Cannot open this room</h2>
          <p className="error">{error}</p>
          <button className="btn" onClick={() => navigate('/')}>Back to dashboard</button>
        </div>
      </div>
    );
  }

  return (
    <div className="room">
      <header className="room-header">
        <div className="row">
          <strong>Room {roomId}</strong>
          <span className={`badge role-${role}`}>{role}</span>
          <button className="btn btn-small" onClick={copyLink}>{copied ? 'Link copied' : 'Copy invite link'}</button>
        </div>
        <div className="row users">
          {users.map((u, i) => (
            <span key={i} className={`chip role-${u.role}`}>{u.name} ({u.role})</span>
          ))}
        </div>
        <Timer
          timer={timer}
          isInterviewer={role === 'interviewer' && !ended}
          onStart={(m) => socketRef.current?.emit('timer-start', m)}
          onStop={() => socketRef.current?.emit('timer-stop')}
        />
        <div className="row">
          <button className="btn btn-small" onClick={() => navigate('/')}>Leave</button>
          {role === 'interviewer' && !ended && (
            <button className="btn btn-small btn-danger" onClick={endSession}>End session</button>
          )}
        </div>
      </header>

      {notice && <div className="notice">{notice}</div>}

      <div className="room-body">
        <aside className="room-left">
          <QuestionPanel
            question={question}
            role={role}
            questions={questions}
            onSelect={(id) => socketRef.current?.emit('set-question', id)}
          />
        </aside>

        <section className="room-right">
          <div className="toolbar">
            <select value={language} onChange={changeLanguage} disabled={!canEdit} aria-label="Language">
              {languageList.map((l) => (
                <option key={l.key} value={l.key}>{l.label}</option>
              ))}
            </select>
            {role === 'observer' && <span className="muted">You are watching. Editing is turned off.</span>}
            <div className="spacer" />
            <button className="btn" onClick={() => execute('/run')} disabled={!canEdit || running}>
              {running ? 'Running…' : 'Run'}
            </button>
            <button
              className="btn btn-primary"
              onClick={() => execute('/submit')}
              disabled={!canEdit || running || !question}
              title={question ? '' : 'Pick a question first'}
            >
              Submit
            </button>
          </div>

          <div className="editor-wrap">
            <CodeEditor value={code} language={monacoLanguage} onChange={handleCodeChange} readOnly={!canEdit} />
          </div>

          <OutputPanel result={result} stdin={stdin} onStdinChange={setStdin} readOnly={!canEdit} />
        </section>
      </div>

      {ended && (
        <div className="modal">
          {role === 'interviewer' ? (
            <FeedbackForm roomId={roomId} onDone={() => navigate('/history')} />
          ) : (
            <div className="modal-card">
              <h2>Session ended</h2>
              <p className="muted">The interviewer closed the room. Your result and any feedback will appear in your history.</p>
              <button className="btn btn-primary" onClick={() => navigate('/history')}>Go to history</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
