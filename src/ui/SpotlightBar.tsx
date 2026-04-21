import React from 'react';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onEnter: () => void;
  onAddClick: () => void;
}

export const SpotlightBar: React.FC<Props> = ({ value, onChange, onEnter, onAddClick }) => {
  return (
    <div className="spotlight-bar">
      <input
        id="spotlight-input"
        className="spotlight-input"
        placeholder="Search or create task..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            onEnter();
          } else if (e.key === 'Escape') {
            window.taskApi.toggleWindow();
          }
        }}
      />
      <button className="spotlight-add" onClick={onAddClick} aria-label="Add task">
        +
      </button>
    </div>
  );
};

