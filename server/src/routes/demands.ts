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

// 获取需求列表
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const demands = database.all('SELECT * FROM product_requirements ORDER BY created_at DESC');
    res.json({ success: true, data: demands.map((d: any) => sanitizeRecord(d)) });
  } catch (error) {
    console.error('Get demands error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取需求列表失败' } });
  }
});

// 获取单个需求
router.get('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const demand = database.get('SELECT * FROM product_requirements WHERE id = ?', [id]);

    if (!demand) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: '需求不存在' } });
    }

    res.json({ success: true, data: sanitizeRecord(demand) });
  } catch (error) {
    console.error('Get demand error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取需求详情失败' } });
  }
});

// 创建需求
router.post('/', (req: AuthRequest, res: Response) => {
  const { requirement_code, project_id, title, description, type, status, priority, source, acceptance_criteria } = req.body;

  if (!requirement_code || !project_id || !title) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: '需求编号、项目、标题为必填项' } });
  }

  try {
    const result = database.run(
      `INSERT INTO product_requirements (requirement_code, project_id, title, description, type, status, priority, source, acceptance_criteria, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [sanitizeString(requirement_code), project_id, sanitizeString(title), sanitizeString(description) || '', type || 'feature', status || 'proposed', priority || 'medium', sanitizeString(source) || '', sanitizeString(acceptance_criteria) || '']
    );

    const demand = database.get('SELECT * FROM product_requirements WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json({ success: true, data: sanitizeRecord(demand) });
  } catch (error: any) {
    console.error('Create demand error:', error);
    if (error.message?.includes('UNIQUE')) {
      res.status(400).json({ success: false, error: { code: 'DUPLICATE', message: '需求编号已存在' } });
    } else {
      res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '创建需求失败' } });
    }
  }
});

// 更新需求
router.put('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  try {
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.requirement_code !== undefined) { fields.push('requirement_code = ?'); values.push(sanitizeString(updates.requirement_code)); }
    if (updates.project_id !== undefined) { fields.push('project_id = ?'); values.push(updates.project_id); }
    if (updates.title !== undefined) { fields.push('title = ?'); values.push(sanitizeString(updates.title)); }
    if (updates.description !== undefined) { fields.push('description = ?'); values.push(sanitizeString(updates.description)); }
    if (updates.type !== undefined) { fields.push('type = ?'); values.push(updates.type); }
    if (updates.status !== undefined) { fields.push('status = ?'); values.push(updates.status); }
    if (updates.priority !== undefined) { fields.push('priority = ?'); values.push(updates.priority); }
    if (updates.source !== undefined) { fields.push('source = ?'); values.push(sanitizeString(updates.source)); }
    if (updates.acceptance_criteria !== undefined) { fields.push('acceptance_criteria = ?'); values.push(sanitizeString(updates.acceptance_criteria)); }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    database.run(`UPDATE product_requirements SET ${fields.join(', ')} WHERE id = ?`, values);

    const demand = database.get('SELECT * FROM product_requirements WHERE id = ?', [id]);
    res.json({ success: true, data: sanitizeRecord(demand) });
  } catch (error) {
    console.error('Update demand error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '更新需求失败' } });
  }
});

// 删除需求
router.delete('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    database.run('DELETE FROM product_requirements WHERE id = ?', [id]);
    res.json({ success: true, data: null });
  } catch (error) {
    console.error('Delete demand error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '删除需求失败' } });
  }
});

// 按项目获取需求
router.get('/project/:projectId', (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;

  try {
    const demands = database.all('SELECT * FROM product_requirements WHERE project_id = ? ORDER BY created_at DESC', [projectId]);
    res.json({ success: true, data: demands.map((d: any) => sanitizeRecord(d)) });
  } catch (error) {
    console.error('Get demands by project error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取需求列表失败' } });
  }
});

// 按状态获取需求
router.get('/status/:status', (req: AuthRequest, res: Response) => {
  const { status } = req.params;

  try {
    const demands = database.all('SELECT * FROM product_requirements WHERE status = ? ORDER BY created_at DESC', [status]);
    res.json({ success: true, data: demands.map((d: any) => sanitizeRecord(d)) });
  } catch (error) {
    console.error('Get demands by status error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取需求列表失败' } });
  }
});

// 获取统计
router.get('/stats/summary', (req: AuthRequest, res: Response) => {
  try {
    const total = database.get('SELECT COUNT(*) as count FROM product_requirements') as any;
    res.json({ success: true, data: { total: total?.count || 0 } });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取统计失败' } });
  }
});

// 生成下一个编号
router.get('/code/next', (req: AuthRequest, res: Response) => {
  try {
    const result = database.get('SELECT requirement_code FROM product_requirements ORDER BY requirement_code DESC LIMIT 1') as any;

    let nextCode = 'REQ001';
    if (result) {
      const match = result.requirement_code.match(/^([A-Z]+)(\d+)$/);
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
