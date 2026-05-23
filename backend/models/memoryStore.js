const memoryTasks = [];

const createId = () =>
  typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export const getMemoryTasks = () =>
  [...memoryTasks].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

export const createMemoryTask = (taskData) => {
  const now = new Date().toISOString();
  const task = {
    _id: createId(),
    title: taskData.title,
    description: taskData.description || '',
    status: taskData.status || 'todo',
    priority: taskData.priority || 'medium',
    dueDate: taskData.dueDate || null,
    createdAt: now,
    updatedAt: now
  };

  memoryTasks.unshift(task);
  return task;
};

export const updateMemoryTask = (id, updates) => {
  const index = memoryTasks.findIndex((task) => task._id === id);

  if (index === -1) {
    return null;
  }

  memoryTasks[index] = {
    ...memoryTasks[index],
    ...updates,
    updatedAt: new Date().toISOString()
  };

  return memoryTasks[index];
};

export const deleteMemoryTask = (id) => {
  const index = memoryTasks.findIndex((task) => task._id === id);

  if (index === -1) {
    return null;
  }

  const [deletedTask] = memoryTasks.splice(index, 1);
  return deletedTask;
};
