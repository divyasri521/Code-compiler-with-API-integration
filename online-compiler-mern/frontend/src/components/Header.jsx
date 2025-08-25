import React from 'react';
import './Header.css';

const Header = ({ onMenuClick, onExecute, isLoading, onFileManagerToggle }) => {
  return (
    <header className="header">
      <div className="header-left">
        <button className="menu-button" onClick={onMenuClick}>
          <span className="menu-icon">☰</span>
        </button>
        <div className="brand">
          
          <h1 className="brand-title">CodeRunner</h1>
          
        </div>
      </div>
      

      
      <div className="header-right">
        <button 
          className="file-manager-toggle"
          onClick={onFileManagerToggle}
          title="Toggle File Manager"
        >
          📁
        </button>

      </div>
    </header>
  );
};

export default Header;
