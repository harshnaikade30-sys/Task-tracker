import React from 'react';
import { Plus, Search } from 'lucide-react';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onEnter: () => void;
  onAddClick: () => void;
}

export const SpotlightBar: React.FC<Props> = ({ value, onChange, onEnter, onAddClick }) => {
  return (
    <div className="spotlight-section">
      <div className="spotlight-bar">
        <Search size={14} className="spotlight-icon" />
        <input
          id="spotlight-input"
          className="spotlight-input"
          placeholder="Search or press Enter to create a task..."
          value={value}
          autoFocus
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onEnter();
            else if (e.key === 'Escape') window.taskApi.toggleWindow();
          }}
        />
        {!value && <span className="spotlight-kbd">↵ to create</span>}
        <button className="spotlight-add" onClick={onAddClick} aria-label="New task">
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
};
