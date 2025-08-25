import React from 'react';
import './LanguageSelector.css';

const LanguageSelector = ({ language, onLanguageChange }) => {
  const languages = [
    { id: 'javascript', name: 'JavaScript', icon: '' },
    { id: 'python', name: 'Python', icon: '' },
    { id: 'java', name: 'Java', icon: '' },
    { id: 'cpp', name: 'C++', icon: '' },
    { id: 'c', name: 'C', icon: '' }
  ];

  const currentLanguage = languages.find(lang => lang.id === language);

  return (
    <div className="language-selector">
      <div className="language-display">
        <span className="language-icon">{currentLanguage?.icon}</span>
        <span className="language-name">{currentLanguage?.name}</span>
        <span className="dropdown-arrow">▼</span>
      </div>
      
      <select 
        value={language} 
        onChange={(e) => onLanguageChange(e.target.value)}
        className="language-select"
      >
        {languages.map(lang => (
          <option key={lang.id} value={lang.id}>
            {lang.icon} {lang.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default LanguageSelector;
