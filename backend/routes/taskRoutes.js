import express from 'express';

import Task from '../models/Task.js';
import {
  createMemoryTask,
  deleteMemoryTask,
  getMemoryTasks,
  updateMemoryTask
} from '../models/memoryStore.js';

const router = express.Router();
let useMemoryStore = false;

export const setUseMemoryStore = (value) => {
  useMemoryStore = value;
};

const sanitizeTaskPayload = (payload) => ({
  title: payload.title?.trim() || '',
  description: payload.description?.trim() || '',
  status: payload.status || 'todo',
  priority: payload.priority || 'medium',
  dueDate: payload.dueDate ? new Date(payload.dueDate) : null
});

router.get('/', async (_req, res) => {
  if (useMemoryStore) {
    return res.json(getMemoryTasks());
  }

  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch tasks', error: error.message });
  }
});

router.post('/', async (req, res) => {
  const payload = sanitizeTaskPayload(req.body);

  if (!payload.title) {
    return res.status(400).json({ message: 'Title is required' });
  }

  if (useMemoryStore) {
    return res.status(201).json(createMemoryTask(payload));
  }

  try {
    const task = await Task.create(payload);
    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create task', error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  const payload = sanitizeTaskPayload(req.body);

  if (useMemoryStore) {
    const task = updateMemoryTask(req.params.id, payload);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    return res.json(task);
  }

  try {
    const task = await Task.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json(task);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update task', error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  if (useMemoryStore) {
    const task = deleteMemoryTask(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    return res.json({ message: 'Task deleted successfully' });
  }

  try {
    const task = await Task.findByIdAndDelete(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete task', error: error.message });
  }
});

export default router;
