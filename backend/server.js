import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';

import taskRoutes, { setUseMemoryStore } from './routes/taskRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*'
  })
);
app.use(express.json());

app.use('/api/tasks', taskRoutes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

async function connectDB() {
  if (!process.env.MONGODB_URI) {
    setUseMemoryStore(true);
    console.log('No MONGODB_URI configured. Using in-memory task storage.');
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    setUseMemoryStore(false);
    console.log('Connected to MongoDB using MONGODB_URI');
  } catch (error) {
    console.warn('Failed to connect to MongoDB, falling back to in-memory storage:', error.message);
    setUseMemoryStore(true);
  }
}

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

process.on('SIGINT', async () => {
  try {
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error shutting down server:', error);
    process.exit(1);
  }
});
