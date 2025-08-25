import React, { useState, useEffect } from 'react';
import './FileManager.css';

const FileManager = ({ 
  onFileSelect, 
  onNewFile, 
  onSaveFile, 
  currentFile,
  code,
  language,
  input
}) => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [saveForm, setSaveForm] = useState({
    filename: '',
    description: '',
    tags: '',
    isPublic: false
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredFiles, setFilteredFiles] = useState([]);

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

  // Load files on component mount
  useEffect(() => {
    loadFiles();
  }, []);

  // Filter files based on search query
  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = files.filter(file => 
        file.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
        file.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        file.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      );
      setFilteredFiles(filtered);
    } else {
      setFilteredFiles(files);
    }
  }, [searchQuery, files]);

  const loadFiles = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/files?user=guest`);
      const data = await response.json();
      if (data.success) {
        setFiles(data.files);
        setFilteredFiles(data.files);
      }
    } catch (error) {
      console.error('Failed to load files:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewFileClick = () => {
    onNewFile();
    // Show a brief success message
    const message = document.createElement('div');
    message.textContent = 'New file created!';
    message.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: linear-gradient(135deg, #10b981, #059669);
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      font-weight: 600;
      z-index: 10000;
      animation: slideIn 0.3s ease;
    `;
    document.body.appendChild(message);
    
    setTimeout(() => {
      message.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => {
        document.body.removeChild(message);
      }, 300);
    }, 2000);
  };

  const handleSaveFile = async () => {
    if (!saveForm.filename.trim()) {
      alert('Please enter a filename');
      return;
    }

    try {
      const fileData = {
        filename: saveForm.filename,
        code,
        language,
        input: input || '',
        description: saveForm.description,
        tags: saveForm.tags.split(',').map(tag => tag.trim()).filter(tag => tag),
        isPublic: saveForm.isPublic,
        user: 'guest'
      };

      const response = await fetch(`${API_BASE_URL}/files`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(fileData),
      });

      const data = await response.json();
      if (data.success) {
        setShowSaveModal(false);
        setSaveForm({ filename: '', description: '', tags: '', isPublic: false });
        loadFiles();
        alert('File saved successfully!');
      } else {
        alert(data.error || 'Failed to save file');
      }
    } catch (error) {
      console.error('Error saving file:', error);
      alert('Failed to save file');
    }
  };

  const handleOpenFile = async (fileId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/files/${fileId}`);
      const data = await response.json();
      if (data.success) {
        onFileSelect(data.file);
        setShowOpenModal(false);
      } else {
        alert(data.error || 'Failed to open file');
      }
    } catch (error) {
      console.error('Error opening file:', error);
      alert('Failed to open file');
    }
  };

  const handleDeleteFile = async (fileId, filename) => {
    if (!confirm(`Are you sure you want to delete "${filename}"?`)) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/files/${fileId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ user: 'guest' }),
      });

      const data = await response.json();
      if (data.success) {
        loadFiles();
        alert('File deleted successfully!');
      } else {
        alert(data.error || 'Failed to delete file');
      }
    } catch (error) {
      console.error('Error deleting file:', error);
      alert('Failed to delete file');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getLanguageIcon = (lang) => {
    const icons = {
      javascript: '⚡',
      python: '🐍',
      java: '☕',
      cpp: '⚙️',
      c: '🔧'
    };
    return icons[lang] || '📄';
  };

  return (
    <div className="file-panel">
      <div className="file-panel-header">
        <div className="file-panel-title">
          📁 Files
        </div>
        <button 
          className="refresh-btn"
          onClick={loadFiles}
          disabled={loading}
        >
          🔄
        </button>
      </div>

      <div className="file-actions">
        <button 
          className="file-btn new-file-btn"
          onClick={handleNewFileClick}
          title="New File (Ctrl+N)"
        >
          ➕ New
        </button>
        <button 
          className="file-btn open-file-btn"
          onClick={() => setShowOpenModal(true)}
        >
          📂 Open
        </button>
        <button 
          className="file-btn save-file-btn"
          onClick={() => setShowSaveModal(true)}
        >
          💾 Save
        </button>
      </div>

      <div className="search-container">
        <input
          type="text"
          placeholder="Search files..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
      </div>

      <div className="file-list">
        {loading ? (
          <div className="loading-files">
            <div className="spinner"></div>
            <span>Loading files...</span>
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="empty-files">
            <div className="empty-icon">📁</div>
            <p>No files found</p>
            <small>Create your first file to get started</small>
          </div>
        ) : (
          filteredFiles.map((file) => (
            <div 
              key={file._id} 
              className={`file-item ${currentFile?._id === file._id ? 'active' : ''}`}
              onClick={() => handleOpenFile(file._id)}
            >
              <div className="file-item-header">
                <div className="file-name">
                  {getLanguageIcon(file.language)} {file.filename}
                </div>
                <span className="file-language">{file.language.toUpperCase()}</span>
              </div>
              <div className="file-meta">
                <span>{formatDate(file.updatedAt)}</span>
                <div className="file-actions-menu">
                  <button
                    className="file-action-btn delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFile(file._id, file.filename);
                    }}
                  >
                    🗑️
                  </button>
                </div>
              </div>
              {file.description && (
                <div className="file-description">
                  {file.description}
                </div>
              )}
              {file.tags && file.tags.length > 0 && (
                <div className="file-tags">
                  {file.tags.map((tag, index) => (
                    <span key={index} className="tag">{tag}</span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Save Modal */}
      {showSaveModal && (
        <div className="modal-overlay" onClick={() => setShowSaveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">💾 Save File</h3>
              <button 
                className="modal-close"
                onClick={() => setShowSaveModal(false)}
              >
                ×
              </button>
            </div>
            <form className="modal-form" onSubmit={(e) => { e.preventDefault(); handleSaveFile(); }}>
              <div className="form-group">
                <label className="form-label">Filename *</label>
                <input
                  type="text"
                  className="form-input"
                  value={saveForm.filename}
                  onChange={(e) => setSaveForm({...saveForm, filename: e.target.value})}
                  placeholder="Enter filename..."
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input form-textarea"
                  value={saveForm.description}
                  onChange={(e) => setSaveForm({...saveForm, description: e.target.value})}
                  placeholder="Describe your code..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tags</label>
                <input
                  type="text"
                  className="form-input"
                  value={saveForm.tags}
                  onChange={(e) => setSaveForm({...saveForm, tags: e.target.value})}
                  placeholder="Enter tags separated by commas..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">
                  <input
                    type="checkbox"
                    checked={saveForm.isPublic}
                    onChange={(e) => setSaveForm({...saveForm, isPublic: e.target.checked})}
                  />
                  Make this file public
                </label>
              </div>
              <div className="modal-actions">
                <button 
                  type="button" 
                  className="modal-btn modal-btn-secondary"
                  onClick={() => setShowSaveModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="modal-btn modal-btn-primary"
                >
                  Save File
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Open Modal */}
      {showOpenModal && (
        <div className="modal-overlay" onClick={() => setShowOpenModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">📂 Open File</h3>
              <button 
                className="modal-close"
                onClick={() => setShowOpenModal(false)}
              >
                ×
              </button>
            </div>
            <div className="file-selection-list">
              {files.length === 0 ? (
                <div className="empty-files">
                  <p>No saved files found</p>
                </div>
              ) : (
                files.map((file) => (
                  <div 
                    key={file._id}
                    className="file-selection-item"
                    onClick={() => handleOpenFile(file._id)}
                  >
                    <div className="file-selection-header">
                      <span className="file-selection-name">
                        {getLanguageIcon(file.language)} {file.filename}
                      </span>
                      <span className="file-selection-language">{file.language.toUpperCase()}</span>
                    </div>
                    <div className="file-selection-meta">
                      <span>{formatDate(file.updatedAt)}</span>
                      {file.description && <span className="file-selection-desc">{file.description}</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileManager;
