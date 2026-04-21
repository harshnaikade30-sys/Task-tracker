import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ColumnKey, Task } from './types';

interface Props {
  open: boolean;
  initialTask: Task | null;
  onSave: (values: Partial<Task> & { title: string; column: ColumnKey }) => void;
  onClose: () => void;
}

interface FormState {
  title: string;
  column: ColumnKey;
  priorityColor: string;
  estValue: string;
  estUnit: 'minutes' | 'hours';
  dueAt: string;
  reminderEnabled: boolean;
  reminderAt: string;
}

const COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#3b82f6', '#8b5cf6', '#ec4899', '#64748b'
];

const DEFAULT: FormState = {
  title: '',
  column: 'todo',
  priorityColor: '#3b82f6',
  estValue: '',
  estUnit: 'minutes',
  dueAt: '',
  reminderEnabled: false,
  reminderAt: ''
};

export const TaskModal: React.FC<Props> = ({ open, initialTask, onSave, onClose }) => {
  const [state, setState] = useState<FormState>(DEFAULT);

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      const estMinutes = initialTask.estMinutes ?? 0;
      const estUnit: 'minutes' | 'hours' = estMinutes >= 60 ? 'hours' : 'minutes';
      setState({
        title: initialTask.title,
        column: initialTask.column,
        priorityColor: initialTask.priorityColor,
        estValue: estMinutes ? (estUnit === 'hours' ? String(Math.round(estMinutes / 60)) : String(estMinutes)) : '',
        estUnit,
        dueAt: initialTask.dueAt ?? '',
        reminderEnabled: initialTask.reminderEnabled,
        reminderAt: initialTask.reminderAt ?? ''
      });
    } else {
      setState(DEFAULT);
    }
  }, [open, initialTask]);

  if (!open) return null;

  const set = <K extends keyof FormState>(key: K, val: FormState[K]) =>
    setState((s) => ({ ...s, [key]: val }));

  const handleSave = () => {
    const estMinutes =
      state.estValue.trim() === '' ? null
      : state.estUnit === 'minutes' ? Number(state.estValue)
      : Number(state.estValue) * 60;

    onSave({
      title: state.title.trim() || 'New Task',
      column: state.column,
      priorityColor: state.priorityColor,
      estMinutes: estMinutes ?? null,
      dueAt: state.dueAt || null,
      reminderEnabled: state.reminderEnabled,
      reminderAt: state.reminderEnabled ? state.reminderAt || null : null
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">{initialTask ? 'Edit Task' : 'New Task'}</span>
          <button className="icon-btn" onClick={onClose}>
            <X size={14} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-field">
            <label className="form-label">Title</label>
            <input
              className="form-input"
              placeholder="Task title..."
              value={state.title}
              autoFocus
              onChange={(e) => set('title', e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label className="form-label">Column</label>
              <select
                className="form-select"
                value={state.column}
                onChange={(e) => set('column', e.target.value as ColumnKey)}
              >
                <option value="urgent">Urgent</option>
                <option value="necessary">Necessary</option>
                <option value="todo">To Do</option>
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">Estimated Time</label>
              <div className="est-row">
                <input
                  type="number"
                  min={0}
                  className="form-input"
                  placeholder="0"
                  value={state.estValue}
                  onChange={(e) => set('estValue', e.target.value)}
                />
                <select
                  className="form-select"
                  value={state.estUnit}
                  onChange={(e) => set('estUnit', e.target.value as 'minutes' | 'hours')}
                >
                  <option value="minutes">min</option>
                  <option value="hours">hr</option>
                </select>
              </div>
            </div>
          </div>

          <div className="form-field">
            <label className="form-label">Priority Color</label>
            <div className="color-swatches">
              {COLORS.map((c) => (
                <button
                  key={c}
                  className={`color-swatch${state.priorityColor === c ? ' active' : ''}`}
                  style={{ backgroundColor: c, color: c }}
                  onClick={() => set('priorityColor', c)}
                  aria-label={c}
                />
              ))}
            </div>
          </div>

          <div className="form-field">
            <label className="form-label">Due Date</label>
            <input
              type="datetime-local"
              className="form-input"
              value={state.dueAt}
              onChange={(e) => set('dueAt', e.target.value)}
            />
          </div>

          <div className="form-field">
            <div className="toggle-row">
              <input
                type="checkbox"
                id="reminder-toggle"
                checked={state.reminderEnabled}
                onChange={(e) => set('reminderEnabled', e.target.checked)}
              />
              <label className="toggle-label" htmlFor="reminder-toggle">Set reminder</label>
            </div>
            {state.reminderEnabled && (
              <input
                type="datetime-local"
                className="form-input"
                style={{ marginTop: 6 }}
                value={state.reminderAt}
                onChange={(e) => set('reminderAt', e.target.value)}
              />
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>
            {initialTask ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </div>
    </div>
  );
};
