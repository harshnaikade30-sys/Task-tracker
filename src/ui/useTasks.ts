import { useCallback, useEffect, useState } from 'react';
import type { ColumnKey, Task } from './types';

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);

  const load = useCallback(async () => {
    const data = await window.taskApi.listTasks();
    setTasks(
      data.map((t) => ({
        ...t,
        reminderEnabled: Boolean(t.reminderEnabled),
        archived: Boolean(t.archived)
      }))
    );
    return data;
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const refreshTasks = useCallback(async () => {
    const data = await window.taskApi.listTasks();
    setTasks(
      data.map((t) => ({
        ...t,
        reminderEnabled: Boolean(t.reminderEnabled),
        archived: Boolean(t.archived)
      }))
    );
    return data;
  }, []);

  const createTask = useCallback(
    async (payload: Partial<Task> & { title: string; column: ColumnKey }) => {
      const result = await window.taskApi.createTask(payload);
      await refreshTasks();
      return result;
    },
    [refreshTasks]
  );

  const updateTask = useCallback(
    async (id: number, updates: Partial<Task>) => {
      await window.taskApi.updateTask(id, updates);
      await refreshTasks();
    },
    [refreshTasks]
  );

  const deleteTask = useCallback(
    async (id: number) => {
      await window.taskApi.deleteTask(id);
      await refreshTasks();
    },
    [refreshTasks]
  );

  const reorderTasks = useCallback(
    async (items: { id: number; column: ColumnKey; orderIndex: number }[]) => {
      await window.taskApi.reorderTasks(items);
      await refreshTasks();
    },
    [refreshTasks]
  );

  return { tasks, refreshTasks, createTask, updateTask, deleteTask, reorderTasks };
}

