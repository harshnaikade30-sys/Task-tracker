import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Bell, Calendar, Clock, GripVertical, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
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
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined
  };

  const dueDate = task.dueAt ? new Date(task.dueAt) : null;
  const overdue = !!dueDate && dueDate.getTime() < Date.now();
  const estLabel = task.estMinutes != null
    ? task.estMinutes < 60 ? `${task.estMinutes}m` : `${Math.round(task.estMinutes / 60)}h`
    : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="task-card"
      onContextMenu={(e) => { e.preventDefault(); setMenuOpen(true); }}
    >
      <div className="task-card-top">
        <div className="task-card-priority" style={{ backgroundColor: task.priorityColor }} />
        <div className="task-card-title">{task.title}</div>
        <div className="task-card-drag" {...attributes} {...listeners}>
          <GripVertical size={13} />
        </div>
      </div>

      {(estLabel || dueDate || task.reminderEnabled) && (
        <div className="task-card-meta">
          {estLabel && (
            <span className="badge badge-default">
              <Clock size={9} />
              {estLabel}
            </span>
          )}
          {dueDate && (
            <span className={`badge ${overdue ? 'badge-overdue' : 'badge-default'}`}>
              <Calendar size={9} />
              {dueDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </span>
          )}
          {task.reminderEnabled && (
            <span className="badge badge-reminder">
              <Bell size={9} />
              Reminder
            </span>
          )}
        </div>
      )}

      <div className="task-card-actions">
        <button
          className="task-menu-btn"
          onClick={(e) => { e.stopPropagation(); setMenuOpen((m) => !m); }}
        >
          <MoreHorizontal size={12} />
        </button>
      </div>

      {menuOpen && (
        <>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 29 }}
            onClick={() => setMenuOpen(false)}
          />
          <div className="task-card-menu">
            <button className="menu-item" onClick={() => { setMenuOpen(false); onEdit(); }}>
              <Pencil size={12} /> Edit task
            </button>
            <div className="menu-divider" />
            <button className="menu-item destructive" onClick={() => { setMenuOpen(false); onDelete(); }}>
              <Trash2 size={12} /> Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
};
