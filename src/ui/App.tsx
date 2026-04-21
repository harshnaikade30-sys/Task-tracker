import React, { useEffect, useMemo, useState } from 'react';
import { Moon, Sun, X } from 'lucide-react';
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

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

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
    const result = await createTask({ title: search.trim(), column: 'todo' });
    if (!result) return;
    const freshTasks = await refreshTasks();
    const created = freshTasks.find((t) => t.id === Number(result.id));
    if (created) {
      setActiveTask({ ...created, reminderEnabled: Boolean(created.reminderEnabled), archived: Boolean(created.archived) });
      setIsModalOpen(true);
    }
  };

  const openCreateModal = () => {
    setActiveTask(null);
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
    setSearch('');
  };

  return (
    <div className="app-shell">
      <div className="title-bar">
        <div className="title-bar-left">
          <div className="title-bar-dot" />
          <span className="title-bar-name">Task Tracker</span>
        </div>
        <div className="title-bar-right">
          <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <button
            className="icon-btn close"
            onClick={() => window.taskApi.toggleWindow()}
            aria-label="Close"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <SpotlightBar
        value={search}
        onChange={setSearch}
        onEnter={handleCreateFromSearch}
        onAddClick={openCreateModal}
      />

      <KanbanBoard
        tasks={filteredTasks}
        onEditTask={(task) => { setActiveTask(task); setIsModalOpen(true); }}
        onDeleteTask={(task) => deleteTask(task.id)}
        onReorder={reorderTasks}
      />

      <TaskModal
        open={isModalOpen}
        initialTask={activeTask}
        onSave={handleSaveTask}
        onClose={() => { setIsModalOpen(false); setActiveTask(null); }}
      />
    </div>
  );
};
