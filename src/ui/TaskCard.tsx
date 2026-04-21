import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Task } from './types';

interface Props {
  task: Task;
  onEdit: () => void;
  onDelete: () => void;
}

export const TaskCard: React.FC<Props> = ({ task, onEdit, onDelete }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id
  });
  const [menuOpen, setMenuOpen] = useState(false);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.8 : 1
  };

  const dueDate = task.dueAt ? new Date(task.dueAt) : null;
  const overdue = !!dueDate && dueDate.getTime() < Date.now();

  const estLabel =
    task.estMinutes != null
      ? task.estMinutes < 60
        ? `~${task.estMinutes} min`
        : `~${Math.round(task.estMinutes / 60)} hr`
      : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="task-card"
      onContextMenu={(e) => {
        e.preventDefault();
        setMenuOpen(true);
      }}
    >
      <div className="task-card-header">
        <div className="task-card-title-row">
          <div
            className="task-card-priority"
            style={{ backgroundColor: task.priorityColor }}
          />
          <div className="task-card-title">{task.title}</div>
        </div>
        <div
          className="task-card-handle"
          {...attributes}
          {...listeners}
          aria-label="Drag to reorder"
        >
          ::
        </div>
      </div>
      <div className="task-card-meta">
        {estLabel && <span className="badge badge-soft">{estLabel}</span>}
        {dueDate && (
          <span className={`badge badge-soft ${overdue ? 'badge-danger' : ''}`}>
            {dueDate.toLocaleDateString()}
          </span>
        )}
        {task.reminderEnabled && <span className="badge badge-dot">REM</span>}
      </div>
      <div className="task-card-menu-trigger" onClick={() => setMenuOpen((m) => !m)}>
        ⋯
      </div>
      {menuOpen && (
        <div className="task-card-menu">
          <button
            onClick={() => {
              setMenuOpen(false);
              onEdit();
            }}
          >
            Edit
          </button>
          <button
            onClick={() => {
              setMenuOpen(false);
              onEdit();
            }}
          >
            Set Reminder
          </button>
          <button
            className="danger"
            onClick={() => {
              setMenuOpen(false);
              onDelete();
            }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
};

