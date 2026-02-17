import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import boardRoutes from './routes/boards.js';
import listRoutes from './routes/lists.js';
import taskRoutes from './routes/tasks.js';
import activityRoutes from './routes/activities.js';
import userRoutes from './routes/users.js';

await connectDB();

const app = express();
const httpServer = createServer(app);

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];

const io = new Server(httpServer, {
  cors: { origin: allowedOrigins, methods: ['GET', 'POST'] },
});
app.set('io', io);

io.on('connection', (socket) => {
  socket.on('board:join', (boardId) => {
    socket.join(`board-${boardId}`);
  });
  socket.on('board:leave', (boardId) => {
    socket.leave(`board-${boardId}`);
  });
});

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/boards', boardRoutes);
app.use('/lists', listRoutes);
app.use('/tasks', taskRoutes);
app.use('/activities', activityRoutes);
app.use('/users', userRoutes);

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
