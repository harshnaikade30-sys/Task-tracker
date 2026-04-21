/// <reference types="vite/client" />

import type { TaskDto } from '../electron/preload';

declare global {
  interface Window {
    taskApi: {
      listTasks: () => Promise<TaskDto[]>;
      searchTasks: (query: string) => Promise<TaskDto[]>;
      createTask: (payload: Partial<TaskDto>) => Promise<{ id: number }>;
      updateTask: (id: number, updates: Partial<TaskDto>) => Promise<void>;
      reorderTasks: (items: { id: number; column: 'urgent' | 'necessary' | 'todo'; orderIndex: number }[]) => Promise<void>;
      deleteTask: (id: number) => Promise<void>;
      getTheme: () => Promise<'dark' | 'light'>;
      toggleWindow: () => void;
      onTasksUpdated: (callback: () => void) => () => void;
      onFocusSearch: (callback: () => void) => () => void;
    };
  }
}

