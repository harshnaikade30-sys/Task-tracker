export type ColumnKey = 'urgent' | 'necessary' | 'todo';

export interface Task {
  id: number;
  title: string;
  column: ColumnKey;
  priorityColor: string;
  estMinutes: number | null;
  dueAt: string | null;
  reminderAt: string | null;
  reminderEnabled: boolean;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  archived: boolean;
}

export const COLUMN_CONFIG: { key: ColumnKey; label: string; color: string }[] = [
  { key: 'urgent', label: 'Urgent', color: '#ef4444' },
  { key: 'necessary', label: 'Necessary', color: '#eab308' },
  { key: 'todo', label: 'To Do', color: '#3b82f6' }
];

