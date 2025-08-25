import React, { useState } from 'react';
import './Sidebar.css';

const Sidebar = ({ isOpen, logs, stats, onClose }) => {
  const [activeTab, setActiveTab] = useState('logs');

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const formatExecutionTime = (ms) => {
    if (!ms) return 'N/A';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const getLanguageIcon = (language) => {
    const icons = {
      javascript: '⚡',
      python: '🐍',
      java: '☕',
      cpp: '⚙️',
      c: '🔧'
    };
    return icons[language] || '📄';
  };

  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? 'active' : ''}`} onClick={onClose}></div>
      <div className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h2>Execution History</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="sidebar-tabs">
          <button 
            className={`tab-button ${activeTab === 'logs' ? 'active' : ''}`}
            onClick={() => setActiveTab('logs')}
          >
            📋 Logs
          </button>
          <button 
            className={`tab-button ${activeTab === 'stats' ? 'active' : ''}`}
            onClick={() => setActiveTab('stats')}
          >
            📊 Statistics
          </button>
        </div>

        <div className="sidebar-content">
          {activeTab === 'logs' && (
            <div className="logs-tab">
              {logs.length === 0 ? (
                <div className="empty-logs">
                  <div className="empty-icon">📝</div>
                  <p>No execution logs yet</p>
                  <small>Run some code to see history</small>
                </div>
              ) : (
                <div className="logs-list">
                  {logs.map((log) => (
                    <div key={log._id} className="log-item">
                      <div className="log-header">
                        <span className="log-language">
                          {getLanguageIcon(log.language)} {log.language}
                        </span>
                        <span className="log-time">{formatDate(log.timestamp)}</span>
                      </div>
                      <div className="log-details">
                        <span className="log-execution-time">
                          ⏱️ {formatExecutionTime(log.executionTime)}
                        </span>
                        {log.error ? (
                          <span className="log-status error">❌ Error</span>
                        ) : (
                          <span className="log-status success">✅ Success</span>
                        )}
                      </div>
                      {log.error && (
                        <div className="log-error-preview">
                          {log.error.substring(0, 100)}...
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="stats-tab">
              {!stats ? (
                <div className="loading-stats">
                  <div className="loading-spinner"></div>
                  <p>Loading statistics...</p>
                </div>
              ) : (
                <div className="stats-content">
                  <div className="stat-card">
                    <h3>Total Executions</h3>
                    <div className="stat-value">{stats.stats.totalExecutions}</div>
                  </div>
                  
                  <div className="stat-card">
                    <h3>Success Rate</h3>
                    <div className="stat-value">
                      {stats.stats.totalExecutions > 0 
                        ? `${Math.round(((stats.stats.totalExecutions - stats.stats.totalErrors) / stats.stats.totalExecutions) * 100)}%`
                        : '0%'
                      }
                    </div>
                  </div>
                  
                  <div className="stat-card">
                    <h3>Avg Execution Time</h3>
                    <div className="stat-value">
                      {formatExecutionTime(stats.stats.avgExecutionTime)}
                    </div>
                  </div>

                  <div className="language-stats">
                    <h3>Language Usage</h3>
                    {stats.languageStats.map((langStat) => (
                      <div key={langStat._id} className="language-stat-item">
                        <span className="lang-name">
                          {getLanguageIcon(langStat._id)} {langStat._id}
                        </span>
                        <span className="lang-count">{langStat.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Sidebar;
