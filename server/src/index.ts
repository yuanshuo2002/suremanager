import express from 'express';
import cors from 'cors';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase, closeDatabase } from './db/connection.js';

import authRoutes from './routes/auth.js';
import employeeRoutes from './routes/employees.js';
import projectRoutes from './routes/projects.js';
import taskRoutes from './routes/tasks.js';
import demandRoutes from './routes/demands.js';
import importRoutes from './routes/import.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// 中间件
app.use(cors());
app.use(express.json());

// 静态文件 - 前端
const distPath = path.join(__dirname, '../../dist/renderer');
app.use(express.static(distPath));

// 请求日志
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// API 路由
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/demands', demandRoutes);
app.use('/api/import', importRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'SureManager API is running', timestamp: new Date().toISOString() });
});

// 错误处理
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    error: { code: 'SERVER_ERROR', message: '服务器内部错误' }
  });
});

// SPA 路由 - 所有未匹配的路由返回 index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// 初始化数据库并启动服务器
async function start() {
  try {
    await initDatabase();
    console.log('Database initialized');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   SureManager API Server                                  ║
║                                                           ║
║   Running on: http://localhost:${PORT}                      ║
║   API Base:   http://localhost:${PORT}/api                  ║
║                                                           ║
║   Endpoints:                                              ║
║   - POST   /api/auth/register  - 注册用户                  ║
║   - POST   /api/auth/login     - 用户登录                 ║
║   - GET    /api/employees      - 员工管理                 ║
║   - GET    /api/projects       - 项目管理                 ║
║   - GET    /api/tasks          - 任务管理                ║
║   - GET    /api/demands        - 需求管理                ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  closeDatabase();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down...');
  closeDatabase();
  process.exit(0);
});

start();

export default app;
