import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { database } from '../db/connection.js';
import { generateToken, hashPassword, verifyPassword } from '../middleware/auth.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'suremanager-secret-key-2024';

// 注册
router.post('/register', (req: Request, res: Response) => {
  const { email, password, name } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '请填写所有必填字段' }
    });
  }

  try {
    const existing = database.get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(400).json({
        success: false,
        error: { code: 'EMAIL_EXISTS', message: '该邮箱已注册' }
      });
    }

    const passwordHash = hashPassword(password);
    const result = database.run(
      'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
      [email, passwordHash, name]
    );

    const user = database.get('SELECT id, email, name, role FROM users WHERE id = ?', [result.lastInsertRowid]);
    const token = generateToken(user!.id as number, user!.email as string);

    res.status(201).json({
      success: true,
      data: { user, token }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: '注册失败' }
    });
  }
});

// 登录
router.post('/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '请输入邮箱和密码' }
    });
  }

  try {
    const user = database.get('SELECT * FROM users WHERE email = ? AND is_active = 1', [email]) as any;

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: '邮箱或密码错误' }
      });
    }

    if (!verifyPassword(password, user.password_hash)) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: '邮箱或密码错误' }
      });
    }

    const token = generateToken(user.id, user.email);

    res.json({
      success: true,
      data: {
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: '登录失败' }
    });
  }
});

// 获取当前用户
router.get('/me', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: '未登录' }
    });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
    const user = database.get('SELECT id, email, name, role FROM users WHERE id = ?', [decoded.userId]);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: '用户不存在' }
      });
    }

    res.json({ success: true, data: user });
  } catch {
    res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: '登录已过期' }
    });
  }
});

export default router;
