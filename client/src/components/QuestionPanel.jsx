export default function QuestionPanel({ question, role, questions, onSelect }) {
  return (
    <div className="question-panel">
      {role === 'interviewer' && (
        <div className="field">
          <label htmlFor="q-select">Choose a question</label>
          <select
            id="q-select"
            value={question?._id || ''}
            onChange={(e) => e.target.value && onSelect(e.target.value)}
          >
            <option value="">Select a question…</option>
            {questions.map((q) => (
              <option key={q._id} value={q._id}>
                {q.title} ({q.difficulty})
              </option>
            ))}
          </select>
        </div>
      )}

      {!question ? (
        <p className="muted">
          {role === 'interviewer'
            ? 'Pick a question to share it with the candidate.'
            : 'Waiting for the interviewer to pick a question.'}
        </p>
      ) : (
        <>
          <h2>{question.title}</h2>
          <span className={`badge diff-${question.difficulty}`}>{question.difficulty}</span>
          <p className="desc">{question.description}</p>
          <h4>Sample input</h4>
          <pre>{question.sampleInput}</pre>
          <h4>Sample output</h4>
          <pre>{question.sampleOutput}</pre>
        </>
      )}
    </div>
  );
}
