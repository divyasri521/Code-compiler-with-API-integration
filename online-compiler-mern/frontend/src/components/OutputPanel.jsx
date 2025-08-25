import React from 'react';
import './OutputPanel.css';

const OutputPanel = ({ output, error, executionTime, memoryUsage, isLoading }) => {
  const formatMemoryUsage = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatExecutionTime = (ms) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  return (
    <div className="output-panel">
      <div className="output-header">
        <h3>Output</h3>
        <div className="execution-info">
          {executionTime > 0 && (
            <span className="info-item">
              <span className="info-label">Time:</span>
              <span className="info-value">{formatExecutionTime(executionTime)}</span>
            </span>
          )}
          {memoryUsage > 0 && (
            <span className="info-item">
              <span className="info-label">Memory:</span>
              <span className="info-value">{formatMemoryUsage(memoryUsage)}</span>
            </span>
          )}
        </div>
      </div>

      <div className="output-content">
        {isLoading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Executing code...</p>
          </div>
        ) : (
          <>
            {error && (
              <div className="error-output">
                <div className="output-header-error">
                  <span className="error-icon">⚠</span>
                  <span>Error</span>
                </div>
                <pre className="error-text">{error}</pre>
              </div>
            )}
            
            {output && (
              <div className="success-output">
                <div className="output-header-success">
                  <span className="success-icon">✓</span>
                  <span>Output</span>
                </div>
                <pre className="output-text">{output}</pre>
              </div>
            )}
            
            {!output && !error && !isLoading && (
              <div className="empty-state">
                <div className="empty-icon">▶</div>
                <p>Click "Run Code" to execute your program</p>
                <small>Output will appear here</small>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default OutputPanel;
