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

// 获取项目列表
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const projects = database.all(`
      SELECT p.*,
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as total_tasks,
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id AND status = 'done') as completed_tasks
      FROM projects p ORDER BY p.created_at DESC
    `);

    res.json({ success: true, data: projects.map((p: any) => sanitizeRecord(p)) });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取项目列表失败' } });
  }
});

// 获取单个项目
router.get('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const project = database.get('SELECT * FROM projects WHERE id = ?', [id]);

    if (!project) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: '项目不存在' } });
    }

    res.json({ success: true, data: sanitizeRecord(project) });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取项目详情失败' } });
  }
});

// 创建项目
router.post('/', (req: AuthRequest, res: Response) => {
  const { project_code, name, description, status, priority, start_date, end_date, estimated_completion_date, product_manager_id } = req.body;

  if (!project_code || !name) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: '项目编号和名称为必填项' } });
  }

  try {
    const result = database.run(
      `INSERT INTO projects (project_code, name, description, status, priority, start_date, end_date, estimated_completion_date, product_manager_id, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [sanitizeString(project_code), sanitizeString(name), sanitizeString(description) || '', status || 'planning', priority || 'medium', start_date || null, end_date || null, estimated_completion_date || null, product_manager_id || null]
    );

    const project = database.get('SELECT * FROM projects WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json({ success: true, data: sanitizeRecord(project) });
  } catch (error: any) {
    console.error('Create project error:', error);
    if (error.message?.includes('UNIQUE')) {
      res.status(400).json({ success: false, error: { code: 'DUPLICATE', message: '项目编号已存在' } });
    } else {
      res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '创建项目失败' } });
    }
  }
});

// 更新项目
router.put('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  try {
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.project_code !== undefined) { fields.push('project_code = ?'); values.push(sanitizeString(updates.project_code)); }
    if (updates.name !== undefined) { fields.push('name = ?'); values.push(sanitizeString(updates.name)); }
    if (updates.description !== undefined) { fields.push('description = ?'); values.push(sanitizeString(updates.description)); }
    if (updates.status !== undefined) { fields.push('status = ?'); values.push(updates.status); }
    if (updates.priority !== undefined) { fields.push('priority = ?'); values.push(updates.priority); }
    if (updates.start_date !== undefined) { fields.push('start_date = ?'); values.push(updates.start_date); }
    if (updates.end_date !== undefined) { fields.push('end_date = ?'); values.push(updates.end_date); }
    if (updates.estimated_completion_date !== undefined) { fields.push('estimated_completion_date = ?'); values.push(updates.estimated_completion_date); }
    if (updates.product_manager_id !== undefined) { fields.push('product_manager_id = ?'); values.push(updates.product_manager_id); }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    database.run(`UPDATE projects SET ${fields.join(', ')} WHERE id = ?`, values);

    const project = database.get('SELECT * FROM projects WHERE id = ?', [id]);
    res.json({ success: true, data: sanitizeRecord(project) });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '更新项目失败' } });
  }
});

// 删除项目
router.delete('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    database.run('DELETE FROM projects WHERE id = ?', [id]);
    res.json({ success: true, data: null });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '删除项目失败' } });
  }
});

// 按状态获取
router.get('/status/:status', (req: AuthRequest, res: Response) => {
  const { status } = req.params;

  try {
    const projects = database.all('SELECT * FROM projects WHERE status = ? ORDER BY created_at DESC', [status]);
    res.json({ success: true, data: projects.map((p: any) => sanitizeRecord(p)) });
  } catch (error) {
    console.error('Get projects by status error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取项目列表失败' } });
  }
});

// 获取统计
router.get('/stats/summary', (req: AuthRequest, res: Response) => {
  try {
    const total = database.get('SELECT COUNT(*) as count FROM projects') as any;
    const active = database.get("SELECT COUNT(*) as count FROM projects WHERE status = 'active'") as any;

    res.json({ success: true, data: { total: total?.count || 0, active: active?.count || 0 } });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取统计失败' } });
  }
});

// 生成下一个编号
router.get('/code/next', (req: AuthRequest, res: Response) => {
  try {
    const result = database.get('SELECT project_code FROM projects ORDER BY project_code DESC LIMIT 1') as any;

    let nextCode = 'PRJ001';
    if (result) {
      const match = result.project_code.match(/^([A-Z]+)(\d+)$/);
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
