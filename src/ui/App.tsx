import React, { useEffect, useMemo, useState } from 'react';
import { SpotlightBar } from './SpotlightBar';
import { KanbanBoard } from './KanbanBoard';
import { TaskModal } from './TaskModal';
import type { ColumnKey, Task } from './types';
import { useTasks } from './useTasks';

export const App: React.FC = () => {
  const { tasks, refreshTasks, createTask, updateTask, deleteTask, reorderTasks } = useTasks();
  const [search, setSearch] = useState('');
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    window.taskApi.getTheme().then(setTheme).catch(() => {});
    const unsub = window.taskApi.onTasksUpdated(() => refreshTasks());
    const unsubFocus = window.taskApi.onFocusSearch(() => {
      const el = document.getElementById('spotlight-input');
      el?.focus();
    });
    return () => {
      unsub?.();
      unsubFocus?.();
    };
  }, [refreshTasks]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const filteredTasks = useMemo(() => {
    if (!search.trim()) return tasks;
    const q = search.toLowerCase();
    return tasks.filter((t) => t.title.toLowerCase().includes(q));
  }, [tasks, search]);

  const handleCreateFromSearch = async () => {
    if (!search.trim()) return;
    const existing = tasks.find((t) => t.title.toLowerCase() === search.toLowerCase());
    if (existing) {
      setActiveTask(existing);
      setIsModalOpen(true);
      return;
    }
    const result = await createTask({
      title: search.trim(),
      column: 'todo'
    });
    if (!result) return;
    const created = (await refreshTasks()).find((t) => t.id === result.id);
    if (created) {
      setActiveTask(created);
      setIsModalOpen(true);
    }
  };

  const openCreateModal = () => {
    setActiveTask(null);
    setIsModalOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setActiveTask(task);
    setIsModalOpen(true);
  };

  const handleSaveTask = async (values: Partial<Task> & { title: string; column: ColumnKey }) => {
    if (activeTask) {
      await updateTask(activeTask.id, values);
    } else {
      await createTask(values);
    }
    setIsModalOpen(false);
    setActiveTask(null);
  };

  const handleDeleteTask = async (task: Task) => {
    await deleteTask(task.id);
  };

  const handleReorder = async (items: { id: number; column: ColumnKey; orderIndex: number }[]) => {
    await reorderTasks(items);
  };

  return (
    <div className="app-shell">
      <SpotlightBar
        value={search}
        onChange={setSearch}
        onEnter={handleCreateFromSearch}
        onAddClick={openCreateModal}
      />
      <KanbanBoard
        tasks={filteredTasks}
        onEditTask={handleEditTask}
        onDeleteTask={handleDeleteTask}
        onReorder={handleReorder}
      />
      <TaskModal
        open={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setActiveTask(null);
        }}
        initialTask={activeTask}
        onSave={handleSaveTask}
      />
    </div>
  );
};

