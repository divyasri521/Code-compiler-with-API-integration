import React, { useState, useEffect } from 'react';
import CodeEditor from './components/CodeEditor';
import OutputPanel from './components/OutputPanel';
import LanguageSelector from './components/LanguageSelector';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import FileManager from './components/FileManager';
import InputPanel from './components/InputPanel';
import './App.css';

function App() {
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [executionTime, setExecutionTime] = useState(0);
  const [memoryUsage, setMemoryUsage] = useState(0);
  const [showSidebar, setShowSidebar] = useState(false);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [input, setInput] = useState('');
  const [showInput, setShowInput] = useState(true);
  const [currentFile, setCurrentFile] = useState(null);
  const [showFileManager, setShowFileManager] = useState(true);

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

  // Load default code template
  useEffect(() => {
    const templates = {
      javascript: 'console.log("Hello, World!");',
      python: 'print("Hello, World!")',
      java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    return 0;
}`,
      c: `#include <stdio.h>

int main() {
    printf("Hello, World!\\n");
    return 0;
}`
    };
    setCode(templates[language] || templates.javascript);
  }, [language]);

  // Execute code
  const executeCode = async () => {
    if (!code.trim()) {
      setError('Please enter some code to execute');
      return;
    }

    setIsLoading(true);
    setError('');
    setOutput('');

    try {
      const response = await fetch(`${API_BASE_URL}/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          code, 
          language, 
          input: input || '' 
        }),
      });

      const data = await response.json();

      if (data.success) {
        setOutput(data.output || '');
        setError(data.error || '');
        setExecutionTime(data.executionTime || 0);
        setMemoryUsage(data.memoryUsage || 0);
      } else {
        setError(data.error || 'Execution failed');
      }
    } catch (err) {
      setError('Failed to connect to server. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  // Load execution logs
  const loadLogs = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/logs?limit=20`);
      const data = await response.json();
      if (data.success) {
        setLogs(data.logs);
      }
    } catch (err) {
      console.error('Failed to load logs:', err);
    }
  };

  // Load statistics
  const loadStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/logs/stats/summary`);
      const data = await response.json();
      if (data.success) {
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  };

  // Load data when sidebar is opened
  useEffect(() => {
    if (showSidebar) {
      loadLogs();
      loadStats();
    }
  }, [showSidebar]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event) => {
      // Ctrl/Cmd + N for new file
      if ((event.ctrlKey || event.metaKey) && event.key === 'n') {
        event.preventDefault();
        handleNewFile();
      }
      // Ctrl/Cmd + S for save (we'll implement this later)
      if ((event.ctrlKey || event.metaKey) && event.key === 's') {
        event.preventDefault();
        // handleSaveFile();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [language]); // Re-run when language changes

  // File management functions
  const handleNewFile = () => {
    // Reset to default template for current language
    const templates = {
      javascript: 'console.log("Hello, World!");',
      python: 'print("Hello, World!")',
      java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    return 0;
}`,
      c: `#include <stdio.h>

int main() {
    printf("Hello, World!\\n");
    return 0;
}`
    };
    
    setCode(templates[language] || templates.javascript);
    setInput('');
    setOutput('');
    setError('');
    setCurrentFile(null);
    setShowInput(false);
    
    // Show success message
    console.log('New file created successfully!');
  };

  const handleFileSelect = (file) => {
    setCode(file.code);
    setLanguage(file.language);
    setInput(file.input || '');
    setOutput('');
    setError('');
    setCurrentFile(file);
    setShowInput(!!file.input);
  };

  const handleSaveFile = () => {
    // This will be handled by the FileManager component
    console.log('Save file triggered');
  };

  const handleInputToggle = (show) => {
    setShowInput(show);
  };

  return (
    <div className="app">
      <Header 
        onMenuClick={() => setShowSidebar(!showSidebar)}
        onExecute={executeCode}
        isLoading={isLoading}
        onFileManagerToggle={() => setShowFileManager(!showFileManager)}
      />
      
      <div className="main-content">
        <Sidebar 
          isOpen={showSidebar}
          logs={logs}
          stats={stats}
          onClose={() => setShowSidebar(false)}
        />
        
        {showFileManager && (
          <FileManager
            onFileSelect={handleFileSelect}
            onNewFile={handleNewFile}
            onSaveFile={handleSaveFile}
            currentFile={currentFile}
            code={code}
            language={language}
            input={input}
          />
        )}
        
        <div className="compiler-container">
          <div className="compiler-header">
            <LanguageSelector 
              language={language} 
              onLanguageChange={setLanguage} 
            />
            <div className="compiler-actions">
              <button 
                className="run-button"
                onClick={executeCode}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="spinner"></span>
                    Running...
                  </>
                ) : (
                  <>
                    <span className="play-icon">▶</span>
                    Run Code
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="editor-output-container">
            <div className="editor-section">
              <CodeEditor 
                code={code}
                language={language}
                onChange={setCode}
              />
              <InputPanel
                input={input}
                onInputChange={setInput}
                onToggleInput={handleInputToggle}
              />
            </div>
            
            <div className="output-section">
              <OutputPanel 
                output={output}
                error={error}
                executionTime={executionTime}
                memoryUsage={memoryUsage}
                isLoading={isLoading}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;