import React from 'react';
import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import type { ColumnKey, Task } from './types';
import { COLUMN_CONFIG } from './types';
import { TaskCard } from './TaskCard';

interface Props {
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onReorder: (items: { id: number; column: ColumnKey; orderIndex: number }[]) => void;
}

export const KanbanBoard: React.FC<Props> = ({ tasks, onEditTask, onDeleteTask, onReorder }) => {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const tasksByColumn: Record<ColumnKey, Task[]> = { urgent: [] as Task[], necessary: [] as Task[], todo: [] as Task[] };
  tasks.forEach((t) => tasksByColumn[t.column].push(t));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = Number(active.id);
    const overId = Number(over.id);
    let sourceCol: ColumnKey | null = null;
    let targetCol: ColumnKey | null = null;

    (Object.keys(tasksByColumn) as ColumnKey[]).forEach((col) => {
      if (tasksByColumn[col].some((t) => t.id === activeId)) sourceCol = col;
      if (tasksByColumn[col].some((t) => t.id === overId)) targetCol = col;
    });
    if (!sourceCol || !targetCol) return;

    const sc = sourceCol as ColumnKey;
    const tc = targetCol as ColumnKey;
    const sourceList = tasksByColumn[sc];
    const targetList = sc === tc ? sourceList : tasksByColumn[tc];
    const oldIndex = sourceList.findIndex((t) => t.id === activeId);
    const newIndex = targetList.findIndex((t) => t.id === overId);
    if (oldIndex === -1 || newIndex === -1) return;

    if (sc === tc) {
      tasksByColumn[sc] = arrayMove(sourceList, oldIndex, newIndex);
    } else {
      const moved = sourceList.splice(oldIndex, 1)[0];
      moved.column = tc;
      targetList.splice(newIndex, 0, moved);
    }

    const updates: { id: number; column: ColumnKey; orderIndex: number }[] = [];
    (Object.keys(tasksByColumn) as ColumnKey[]).forEach((col) => {
      tasksByColumn[col].forEach((t, i) => updates.push({ id: t.id, column: col, orderIndex: i }));
    });
    onReorder(updates);
  };

  return (
    <div className="kanban-board">
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        {COLUMN_CONFIG.map((col) => (
          <div className="kanban-column" key={col.key}>
            <div className="kanban-column-header">
              <span className="kanban-column-dot" style={{ backgroundColor: col.color }} />
              <span className="kanban-column-label">{col.label}</span>
              <span className="kanban-column-count">{tasksByColumn[col.key].length}</span>
            </div>
            <SortableContext
              items={tasksByColumn[col.key].map((t) => t.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="kanban-column-body">
                {tasksByColumn[col.key].length === 0 && (
                  <div className="column-empty">No tasks</div>
                )}
                {tasksByColumn[col.key].map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEdit={() => onEditTask(task)}
                    onDelete={() => onDeleteTask(task)}
                  />
                ))}
              </div>
            </SortableContext>
          </div>
        ))}
      </DndContext>
    </div>
  );
};
