import React from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { java } from '@codemirror/lang-java';
import { cpp } from '@codemirror/lang-cpp';
import './CodeEditor.css';

const CodeEditor = ({ code, language, onChange }) => {
  const getLanguageExtension = () => {
    switch (language) {
      case 'javascript':
        return javascript({ jsx: true });
      case 'python':
        return python();
      case 'java':
        return java();
      case 'cpp':
        return cpp();
      case 'c':
        return cpp(); // C and C++ use the same language extension
      default:
        return javascript({ jsx: true });
    }
  };

  return (
    <div className="code-editor">
      <div className="editor-header">
        <span className="language-badge">{language.toUpperCase()}</span>
        <span className="line-count">{code.split('\n').length} lines</span>
      </div>
      <div className="editor-container">
        <CodeMirror
          value={code}
          height="100%"
          extensions={[getLanguageExtension()]}
          onChange={onChange}
          theme="dark"
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            highlightSpecialChars: true,
            foldGutter: true,
            drawSelection: true,
            dropCursor: true,
            allowMultipleSelections: true,
            indentOnInput: true,
            bracketMatching: true,
            closeBrackets: true,
            autocompletion: true,
            rectangularSelection: true,
            crosshairCursor: true,
            highlightActiveLine: true,
            highlightSelectionMatches: true,
            closeBracketsKeymap: true,
            defaultKeymap: true,
            searchKeymap: true,
            historyKeymap: true,
            foldKeymap: true,
            completionKeymap: true,
            lintKeymap: true,
          }}
          style={{
            fontSize: '15px',
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
          }}
        />
      </div>
    </div>
  );
};

export default CodeEditor;
