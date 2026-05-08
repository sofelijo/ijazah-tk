import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

// Routes
import authRouter from './modules/auth/auth.routes';
import tenantRouter from './modules/tenants/tenant.routes';
import templateRouter from './modules/templates/template.routes';
import studentRouter from './modules/students/student.routes';
import generatorRouter from './modules/generator/generator.routes';
import verifyRouter from './modules/verify/verify.routes';

// Import workers
import './jobs/pdf-worker';

// Middleware
import { errorHandler } from './middleware/error-handler';

const app = express();
const httpServer = createServer(app);

// Socket.IO setup
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// Global middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(process.env.UPLOAD_DIR || './uploads'));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/tenants', tenantRouter);
app.use('/api/templates', templateRouter);
app.use('/api/students', studentRouter);
app.use('/api/generate', generatorRouter);
app.use('/verify', verifyRouter); // Public route - no /api prefix

// Error handler
app.use(errorHandler);

// Make io accessible to routes
app.set('io', io);

// Socket.IO connection
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  socket.on('join-job', (jobId: string) => {
    socket.join(`job:${jobId}`);
    console.log(`[Socket.IO] ${socket.id} joined job:${jobId}`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

// Start server
const PORT = process.env.API_PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`🚀 API Server running on http://localhost:${PORT}`);
  console.log(`📡 WebSocket ready`);
});

export { io };
export default app;
