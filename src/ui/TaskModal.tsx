import React, { useEffect, useState } from 'react';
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

const DEFAULT_COLOR = '#3b82f6';

export const TaskModal: React.FC<Props> = ({ open, initialTask, onSave, onClose }) => {
  const [state, setState] = useState<FormState>({
    title: '',
    column: 'todo',
    priorityColor: DEFAULT_COLOR,
    estValue: '',
    estUnit: 'minutes',
    dueAt: '',
    reminderEnabled: false,
    reminderAt: ''
  });

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      const estMinutes = initialTask.estMinutes ?? 0;
      const estUnit: 'minutes' | 'hours' = estMinutes >= 60 ? 'hours' : 'minutes';
      const estValue = estMinutes
        ? estUnit === 'hours'
          ? String(Math.round(estMinutes / 60))
          : String(estMinutes)
        : '';

      setState({
        title: initialTask.title,
        column: initialTask.column,
        priorityColor: initialTask.priorityColor,
        estValue,
        estUnit,
        dueAt: initialTask.dueAt ?? '',
        reminderEnabled: initialTask.reminderEnabled,
        reminderAt: initialTask.reminderAt ?? ''
      });
    } else {
      setState({
        title: '',
        column: 'todo',
        priorityColor: DEFAULT_COLOR,
        estValue: '',
        estUnit: 'minutes',
        dueAt: '',
        reminderEnabled: false,
        reminderAt: ''
      });
    }
  }, [open, initialTask]);

  if (!open) return null;

  const handleSave = () => {
    const estMinutes =
      state.estValue.trim() === ''
        ? null
        : state.estUnit === 'minutes'
          ? Number(state.estValue)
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
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
      >
        <h2>{initialTask ? 'Edit Task' : 'New Task'}</h2>
        <div className="modal-body">
          <label>
            <span>Title</span>
            <input
              value={state.title}
              onChange={(e) => setState((s) => ({ ...s, title: e.target.value }))}
              autoFocus
            />
          </label>
          <div className="modal-row">
            <label>
              <span>Column</span>
              <select
                value={state.column}
                onChange={(e) => setState((s) => ({ ...s, column: e.target.value as ColumnKey }))}
              >
                <option value="urgent">Urgent</option>
                <option value="necessary">Necessary</option>
                <option value="todo">To Do</option>
              </select>
            </label>
            <label>
              <span>Priority Color</span>
              <input
                type="color"
                value={state.priorityColor}
                onChange={(e) => setState((s) => ({ ...s, priorityColor: e.target.value }))}
              />
            </label>
          </div>
          <div className="modal-row">
            <label>
              <span>Estimated Time</span>
              <div className="est-input">
                <input
                  type="number"
                  min={0}
                  value={state.estValue}
                  onChange={(e) => setState((s) => ({ ...s, estValue: e.target.value }))}
                />
                <select
                  value={state.estUnit}
                  onChange={(e) =>
                    setState((s) => ({ ...s, estUnit: e.target.value as 'minutes' | 'hours' }))
                  }
                >
                  <option value="minutes">min</option>
                  <option value="hours">hr</option>
                </select>
              </div>
            </label>
            <label>
              <span>Due Date</span>
              <input
                type="datetime-local"
                value={state.dueAt}
                onChange={(e) => setState((s) => ({ ...s, dueAt: e.target.value }))}
              />
            </label>
          </div>

          <div className="modal-row">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={state.reminderEnabled}
                onChange={(e) =>
                  setState((s) => ({ ...s, reminderEnabled: e.target.checked }))
                }
              />
              <span>Reminder</span>
            </label>
            <input
              type="datetime-local"
              disabled={!state.reminderEnabled}
              value={state.reminderAt}
              onChange={(e) => setState((s) => ({ ...s, reminderAt: e.target.value }))}
            />
          </div>
        </div>
        <div className="modal-footer">
          <button className="ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" onClick={handleSave}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

