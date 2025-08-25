import React, { useState } from 'react';
import './InputPanel.css';

const InputPanel = ({ input, onInputChange, onToggleInput }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
    onToggleInput && onToggleInput(!isExpanded);
  };

  return (
    <div className="input-panel">
      <div className="input-header">
        <div className="input-title">
          📥 Input
          <span className="input-subtitle">Provide input for your program</span>
        </div>
        <button 
          className={`input-toggle ${isExpanded ? 'active' : ''}`}
          onClick={handleToggle}
        >
          {isExpanded ? 'Hide' : 'Show'} Input
        </button>
      </div>
      
      {isExpanded && (
        <div className="input-content">
          <textarea
            className="input-textarea"
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder="Enter input for your program here...
Example:
5
10 20 30 40 50
Hello World"
            rows={6}
          />
          <div className="input-help">
            <div className="help-item">
              <span className="help-icon">💡</span>
              <span>Enter input values that your program expects</span>
            </div>
            <div className="help-item">
              <span className="help-icon">📝</span>
              <span>Each line will be provided as input to your program</span>
            </div>
            <div className="help-item">
              <span className="help-icon">⚡</span>
              <span>Leave empty if your program doesn't need input</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InputPanel;

