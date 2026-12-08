function ResultView({ result }) {
  if (!result) return <p className="muted">Run your code to see the output here.</p>;

  if (result.type === 'run') {
    return (
      <>
        <div className="result-status">{result.status}{result.time ? ` · ${result.time}s` : ''}</div>
        {result.stdout && <pre className="out">{result.stdout}</pre>}
        {result.error && <pre className="out err">{result.error}</pre>}
        {!result.stdout && !result.error && <p className="muted">The program printed nothing.</p>}
      </>
    );
  }

  // submit result
  return (
    <>
      <div className={`result-status ${result.passed === result.total && result.total > 0 ? 'ok' : 'bad'}`}>
        {result.compileError ? 'Compilation error' : `${result.passed} of ${result.total} tests passed`}
      </div>
      {result.compileError && <pre className="out err">{result.compileError}</pre>}
      <ul className="tests">
        {result.results.map((t) => (
          <li key={t.index} className={t.passed ? 'pass' : 'fail'}>
            <div>
              {t.passed ? 'Passed' : 'Failed'} · test {t.index}{t.hidden ? ' (hidden)' : ''} · {t.status}
            </div>
            {!t.hidden && !t.passed && (
              <pre className="out">
{`Input:\n${t.input}\nExpected:\n${t.expected}\nGot:\n${t.actual}${t.error ? `\n${t.error}` : ''}`}
              </pre>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function OutputPanel({ result, stdin, onStdinChange, readOnly }) {
  return (
    <div className="output-panel">
      <div className="output-col">
        <div className="panel-title">Program input</div>
        <textarea
          value={stdin}
          onChange={(e) => onStdinChange(e.target.value)}
          placeholder="Anything typed here is sent to your program's stdin when you press Run."
          readOnly={readOnly}
        />
      </div>
      <div className="output-col">
        <div className="panel-title">
          Output{result ? <span className="muted"> — {result.type} by {result.by}</span> : null}
        </div>
        <div className="output-body">
          <ResultView result={result} />
        </div>
      </div>
    </div>
  );
}
