import Editor from '@monaco-editor/react';

// Monaco is the same editor that powers VS Code.
export default function CodeEditor({ value, language, onChange, readOnly }) {
  return (
    <Editor
      height="100%"
      theme="vs-dark"
      language={language}
      value={value}
      onChange={(v) => onChange(v ?? '')}
      options={{
        fontSize: 14,
        minimap: { enabled: false },
        readOnly,
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 4,
      }}
    />
  );
}
