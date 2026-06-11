import { Router, Response } from 'express';
import { database } from '../db/connection.js';
import { authMiddleware } from '../middleware/auth.js';
import type { AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

// 清理控制字符，防止 JSON 解析错误
function sanitizeString(value: any): any {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value.replace(/[\x00-\x1F\x7F]/g, '').trim();
  }
  return value;
}

function sanitizeRecord<T extends Record<string, any>>(record: T): T {
  if (!record) return record;
  const sanitized: any = {};
  for (const key of Object.keys(record)) {
    const value = record[key];
    if (typeof value === 'string') {
      sanitized[key] = sanitizeString(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

// 获取员工列表
router.get('/', (req: AuthRequest, res: Response) => {
  const { sort = 'created_at', order = 'DESC', status = 'all' } = req.query as any;

  const allowedFields = ['created_at', 'updated_at', 'name', 'employee_id', 'role', 'department', 'experience_level'];
  const field = allowedFields.includes(sort) ? sort : 'created_at';
  const sortOrder = order === 'ASC' ? 'ASC' : 'DESC';

  // 状态筛选逻辑 - 使用 else if 确保互斥
  let whereClause = '1=1';
  if (status === 'active') {
    whereClause = 'is_active = 1';
  } else if (status === 'inactive') {
    whereClause = 'is_active = 0';
  }
  // else: status === 'all' 或其他值，whereClause 保持 '1=1'

  console.log(`[员工查询] 收到 status="${status}" → WHERE ${whereClause}`);

  try {
    const employees = database.all(
      `SELECT * FROM employees WHERE ${whereClause} ORDER BY ${field} ${sortOrder}`
    );
    const sanitized = employees.map((emp: any) => sanitizeRecord(emp));
    res.json({ success: true, data: sanitized });
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取员工列表失败' } });
  }
});

// 获取单个员工
router.get('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const employee = database.get('SELECT * FROM employees WHERE id = ?', [id]);

    if (!employee) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: '员工不存在' } });
    }

    res.json({ success: true, data: sanitizeRecord(employee) });
  } catch (error) {
    console.error('Get employee error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取员工详情失败' } });
  }
});

// 创建员工
router.post('/', (req: AuthRequest, res: Response) => {
  const { employee_id, name, email, role, department, skills, experience_level, is_active } = req.body;

  if (!employee_id || !name || !role) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: '工号、姓名、角色为必填项' } });
  }

  try {
    // 清理控制字符，防止 JSON 解析错误
    const cleanStr = (s: any): string | null => {
      if (s == null) return null;
      return String(s).replace(/[\x00-\x1F\x7F]/g, '').trim();
    };

    const result = database.run(
      `INSERT INTO employees (employee_id, name, email, role, department, skills, experience_level, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [cleanStr(employee_id), cleanStr(name), cleanStr(email) || null, cleanStr(role), cleanStr(department), JSON.stringify(skills || []), cleanStr(experience_level) || 'mid', is_active !== false ? 1 : 0]
    );

    const employee = database.get('SELECT * FROM employees WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json({ success: true, data: sanitizeRecord(employee) });
  } catch (error: any) {
    console.error('Create employee error:', error);
    if (error.message?.includes('UNIQUE')) {
      res.status(400).json({ success: false, error: { code: 'DUPLICATE', message: '工号或邮箱已存在' } });
    } else {
      res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '创建员工失败' } });
    }
  }
});

// 更新员工
router.put('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  try {
    // 清理控制字符，防止 JSON 解析错误
    const cleanStr = (s: any): string | null => {
      if (s == null) return null;
      return String(s).replace(/[\x00-\x1F\x7F]/g, '').trim();
    };

    const fields: string[] = [];
    const values: any[] = [];

    if (updates.employee_id !== undefined) { fields.push('employee_id = ?'); values.push(cleanStr(updates.employee_id)); }
    if (updates.name !== undefined) { fields.push('name = ?'); values.push(cleanStr(updates.name)); }
    if (updates.email !== undefined) { fields.push('email = ?'); values.push(cleanStr(updates.email) || null); }
    if (updates.role !== undefined) { fields.push('role = ?'); values.push(cleanStr(updates.role)); }
    if (updates.department !== undefined) { fields.push('department = ?'); values.push(cleanStr(updates.department)); }
    if (updates.skills !== undefined) { fields.push('skills = ?'); values.push(JSON.stringify(updates.skills)); }
    if (updates.experience_level !== undefined) { fields.push('experience_level = ?'); values.push(cleanStr(updates.experience_level)); }
    if (updates.is_active !== undefined) { fields.push('is_active = ?'); values.push(updates.is_active ? 1 : 0); }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    database.run(`UPDATE employees SET ${fields.join(', ')} WHERE id = ?`, values);

    const employee = database.get('SELECT * FROM employees WHERE id = ?', [id]);
    res.json({ success: true, data: sanitizeRecord(employee) });
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '更新员工失败' } });
  }
});

// 删除员工（软删除）
router.delete('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    database.run('UPDATE employees SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
    res.json({ success: true, data: null });
  } catch (error) {
    console.error('Delete employee error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '删除员工失败' } });
  }
});

// 获取统计
router.get('/stats/summary', (req: AuthRequest, res: Response) => {
  try {
    const total = database.get('SELECT COUNT(*) as count FROM employees') as any;
    const active = database.get('SELECT COUNT(*) as count FROM employees WHERE is_active = 1') as any;

    res.json({ success: true, data: { total: total?.count || 0, active: active?.count || 0 } });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取统计失败' } });
  }
});

// 生成下一个编号
router.get('/code/next', (req: AuthRequest, res: Response) => {
  try {
    const result = database.get('SELECT employee_id FROM employees ORDER BY employee_id DESC LIMIT 1') as any;

    let nextCode = 'A001';
    if (result) {
      const match = result.employee_id.match(/^([A-Z]+)(\d+)$/);
      if (match) {
        const prefix = match[1];
        const num = parseInt(match[2], 10) + 1;
        nextCode = prefix + num.toString().padStart(3, '0');
      }
    }

    res.json({ success: true, data: { code: nextCode } });
  } catch (error) {
    console.error('Generate code error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '生成编号失败' } });
  }
});

export default router;
