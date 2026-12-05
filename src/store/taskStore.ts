import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Task, Category, Priority } from '../types';
import { emitOp, newOpId } from '../sync/opSink';
import { toRemoteCategory, toRemoteTask } from '../sync/mapping';
import { useCelebrationStore } from './celebrationStore';

interface TaskState {
  tasks: Task[];
  categories: Category[];
  
  // Task actions
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  completeTask: (id: string) => void;
  getTasks: () => Task[];
  getTasksByCategory: (categoryId: string) => Task[];
  getTasksByPriority: (priority: Priority) => Task[];
  getCompletedTasks: () => Task[];
  getPendingTasks: () => Task[];
  getOverdueTasks: () => Task[];
  searchTasks: (query: string) => Task[];
  
  // Category actions
  addCategory: (category: Omit<Category, 'id'>) => void;
  updateCategory: (id: string, updates: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  getCategories: () => Category[];
  
  // Utility
  importData: (tasks: Task[], categories: Category[]) => void;
  clearAll: () => void;
  applyRemote: (tasks: Task[], categories: Category[]) => void;
}

const defaultCategories: Category[] = [
  { id: 'my-day', name: 'My Day', color: '#9d88ff', icon: 'inbox', isCustom: false },
  { id: 'upcoming', name: 'Upcoming', color: '#7d5fff', icon: 'calendar', isCustom: false },
  { id: 'important', name: 'Important', color: '#ff6b6b', icon: 'star', isCustom: false },
  { id: 'work', name: 'Work', color: '#4c6ef5', icon: 'briefcase', isCustom: false },
  { id: 'personal', name: 'Personal', color: '#15aabf', icon: 'user', isCustom: false },
  { id: 'study', name: 'Study', color: '#a78bfa', icon: 'book', isCustom: false },
  { id: 'health', name: 'Health', color: '#51cf66', icon: 'heart', isCustom: false },
];

export const useTaskStore = create<TaskState>()(
  persist(
    (set, get) => ({
      tasks: [],
      categories: defaultCategories,

      // Task actions
      addTask: (taskData) => {
        const id =
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `task-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const now = new Date();
        const newTask: Task = {
          ...taskData,
          id,
          createdAt: now,
          updatedAt: now,
          completed: false,
        };

        set((state) => ({
          tasks: [...state.tasks, newTask],
        }));
        emitOp({
          opId: newOpId(),
          type: 'task.upsert',
          task: toRemoteTask(newTask),
          taskId: id,
        });
      },

      updateTask: (id, updates) => {
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? { ...task, ...updates, updatedAt: new Date() }
              : task
          ),
        }));
        const updated = get().tasks.find((task) => task.id === id);
        if (updated) {
          emitOp({
            opId: newOpId(),
            type: 'task.upsert',
            task: toRemoteTask(updated),
            taskId: id,
          });
        }
      },

      deleteTask: (id) => {
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== id),
        }));
        emitOp({ opId: newOpId(), type: 'task.remove', taskId: id });
      },

      completeTask: (id) => {
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? {
                  ...task,
                  completed: !task.completed,
                  completedAt: task.completed ? undefined : new Date(),
                  updatedAt: new Date(),
                }
              : task
          ),
        }));
        const updated = get().tasks.find((task) => task.id === id);
        if (updated) {
          emitOp({
            opId: newOpId(),
            type: 'task.upsert',
            task: toRemoteTask(updated),
            taskId: id,
          });
          if (updated.completed) {
            useCelebrationStore.getState().celebrate({ kind: 'task', title: updated.title });
          }
        }
      },

      getTasks: () => get().tasks,

      getTasksByCategory: (categoryId) => {
        return get().tasks.filter((task) => task.category === categoryId);
      },

      getTasksByPriority: (priority) => {
        return get().tasks.filter((task) => task.priority === priority);
      },

      getCompletedTasks: () => {
        return get().tasks.filter((task) => task.completed);
      },

      getPendingTasks: () => {
        return get().tasks.filter((task) => !task.completed);
      },

      getOverdueTasks: () => {
        const now = new Date();
        return get().tasks.filter(
          (task) =>
            !task.completed &&
            task.deadline &&
            new Date(task.deadline) < now
        );
      },

      searchTasks: (query) => {
        const lowerQuery = query.toLowerCase();
        return get().tasks.filter(
          (task) =>
            task.title.toLowerCase().includes(lowerQuery) ||
            task.description?.toLowerCase().includes(lowerQuery) ||
            task.tags.some((tag) =>
              tag.toLowerCase().includes(lowerQuery)
            )
        );
      },

      // Category actions
      addCategory: (categoryData) => {
        const id =
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `cat-${Date.now()}`;
        const newCategory: Category = {
          ...categoryData,
          id,
        };

        set((state) => ({
          categories: [...state.categories, newCategory],
        }));
        emitOp({
          opId: newOpId(),
          type: 'category.upsert',
          category: toRemoteCategory(newCategory),
          categoryId: id,
        });
      },

      updateCategory: (id, updates) => {
        set((state) => ({
          categories: state.categories.map((cat) =>
            cat.id === id ? { ...cat, ...updates } : cat
          ),
        }));
        const updated = get().categories.find((cat) => cat.id === id);
        if (updated) {
          emitOp({
            opId: newOpId(),
            type: 'category.upsert',
            category: toRemoteCategory(updated),
            categoryId: id,
          });
        }
      },

      deleteCategory: (id) => {
        const moved = get().tasks.filter((task) => task.category === id);
        set((state) => ({
          categories: state.categories.filter((cat) => cat.id !== id),
          // Move tasks from deleted category to "Personal"
          tasks: state.tasks.map((task) =>
            task.category === id ? { ...task, category: 'personal' } : task
          ),
        }));
        emitOp({ opId: newOpId(), type: 'category.remove', categoryId: id });
        for (const task of moved) {
          emitOp({
            opId: newOpId(),
            type: 'task.upsert',
            task: toRemoteTask({ ...task, category: 'personal', updatedAt: new Date() }),
            taskId: task.id,
          });
        }
      },

      getCategories: () => get().categories,

      importData: (importedTasks, importedCategories) => {
        const existingCategoryIds = new Set(get().categories.map((c) => c.id));
        const newCategories = importedCategories.filter(
          (c) => c.id && !existingCategoryIds.has(c.id)
        );
        const mergedCategories = [...get().categories, ...newCategories];
        const validCategoryIds = new Set(mergedCategories.map((c) => c.id));

        const tasks = importedTasks.map((task, index) => ({
          ...task,
          id: task.id || `task-imported-${Date.now()}-${index}`,
          completed: Boolean(task.completed),
          tags: task.tags ?? [],
          category: validCategoryIds.has(task.category) ? task.category : 'personal',
          createdAt: task.createdAt ? new Date(task.createdAt) : new Date(),
          updatedAt: task.updatedAt ? new Date(task.updatedAt) : new Date(),
          deadline: task.deadline ? new Date(task.deadline) : undefined,
          completedAt: task.completedAt ? new Date(task.completedAt) : undefined,
        }));

        set({ tasks, categories: mergedCategories });
      },

      clearAll: () => {
        set({
          tasks: [],
          categories: defaultCategories,
        });
      },

      applyRemote: (remoteTasks, remoteCategories) => {
        set((state) => {
          const taskMap = new Map(state.tasks.map((task) => [task.id, task]));
          for (const task of remoteTasks) taskMap.set(task.id, task);

          const categoryMap = new Map(state.categories.map((cat) => [cat.id, cat]));
          for (const category of remoteCategories) categoryMap.set(category.id, category);

          return {
            tasks: Array.from(taskMap.values()),
            categories: Array.from(categoryMap.values()),
          };
        });
      },
    }),
    {
      name: 'anantha-task-store',
      version: 1,
      migrate: (persistedState: any) => ({
        ...persistedState,
        tasks: [],
        categories: defaultCategories,
      }),
    }
  )
);
