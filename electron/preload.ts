import { contextBridge, ipcRenderer } from 'electron';

type ColumnKey = 'urgent' | 'necessary' | 'todo';

export interface TaskDto {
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

const api = {
  listTasks: (): Promise<TaskDto[]> => ipcRenderer.invoke('tasks:list'),
  searchTasks: (query: string): Promise<TaskDto[]> => ipcRenderer.invoke('tasks:search', query),
  createTask: (payload: Partial<TaskDto>): Promise<{ id: number }> => ipcRenderer.invoke('tasks:create', payload),
  updateTask: (id: number, updates: Partial<TaskDto>): Promise<void> =>
    ipcRenderer.invoke('tasks:update', id, updates),
  reorderTasks: (items: { id: number; column: ColumnKey; orderIndex: number }[]): Promise<void> =>
    ipcRenderer.invoke('tasks:reorder', items),
  deleteTask: (id: number): Promise<void> => ipcRenderer.invoke('tasks:delete', id),
  getTheme: (): Promise<'dark' | 'light'> => ipcRenderer.invoke('theme:get'),
  toggleWindow: () => ipcRenderer.send('app:toggle-window'),
  onTasksUpdated: (callback: () => void) => {
    ipcRenderer.on('tasks-updated', callback);
    return () => ipcRenderer.off('tasks-updated', callback);
  },
  onFocusSearch: (callback: () => void) => {
    ipcRenderer.on('focus-search', callback);
    return () => ipcRenderer.off('focus-search', callback);
  }
};

declare global {
  interface Window {
    taskApi: typeof api;
  }
}

contextBridge.exposeInMainWorld('taskApi', api);

