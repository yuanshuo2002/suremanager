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

// 获取任务列表（含负责人）
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const tasks = database.all('SELECT * FROM tasks ORDER BY created_at DESC') as any[];

    const tasksWithAssignees = tasks.map(task => {
      const assignees = database.all(`
        SELECT e.* FROM employees e
        INNER JOIN task_assignments ta ON e.id = ta.employee_id
        WHERE ta.task_id = ?
      `, [task.id]);
      return { ...sanitizeRecord(task), assignees: assignees.map((a: any) => sanitizeRecord(a)) };
    });

    res.json({ success: true, data: tasksWithAssignees });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取任务列表失败' } });
  }
});

// 获取单个任务
router.get('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const task = database.get('SELECT * FROM tasks WHERE id = ?', [id]) as any;

    if (!task) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: '任务不存在' } });
    }

    const assignees = database.all(`
      SELECT e.* FROM employees e
      INNER JOIN task_assignments ta ON e.id = ta.employee_id
      WHERE ta.task_id = ?
    `, [id]);

    res.json({ success: true, data: { ...sanitizeRecord(task), assignees: assignees.map((a: any) => sanitizeRecord(a)) } });
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取任务详情失败' } });
  }
});

// 创建任务
router.post('/', (req: AuthRequest, res: Response) => {
  const { task_code, project_id, title, description, status, priority, estimated_hours, due_date, assignee_ids } = req.body;

  if (!task_code || !project_id || !title) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: '任务编号、项目、标题为必填项' } });
  }

  try {
    const result = database.run(
      `INSERT INTO tasks (task_code, project_id, title, description, status, priority, estimated_hours, due_date, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [sanitizeString(task_code), project_id, sanitizeString(title), sanitizeString(description) || '', status || 'todo', priority || 'medium', estimated_hours || null, due_date || null]
    );

    const taskId = result.lastInsertRowid;

    // 添加负责人
    if (assignee_ids && assignee_ids.length > 0) {
      for (const employeeId of assignee_ids) {
        database.run('INSERT INTO task_assignments (task_id, employee_id, assigned_by) VALUES (?, ?, 1)', [taskId, employeeId]);
      }
    }

    const task = database.get('SELECT * FROM tasks WHERE id = ?', [taskId]);
    const assignees = database.all('SELECT e.* FROM employees e INNER JOIN task_assignments ta ON e.id = ta.employee_id WHERE ta.task_id = ?', [taskId]);

    res.status(201).json({ success: true, data: { ...sanitizeRecord(task), assignees: assignees.map((a: any) => sanitizeRecord(a)) } });
  } catch (error: any) {
    console.error('Create task error:', error);
    if (error.message?.includes('UNIQUE')) {
      res.status(400).json({ success: false, error: { code: 'DUPLICATE', message: '任务编号已存在' } });
    } else {
      res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '创建任务失败' } });
    }
  }
});

// 更新任务
router.put('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  try {
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.task_code !== undefined) { fields.push('task_code = ?'); values.push(sanitizeString(updates.task_code)); }
    if (updates.project_id !== undefined) { fields.push('project_id = ?'); values.push(updates.project_id); }
    if (updates.title !== undefined) { fields.push('title = ?'); values.push(sanitizeString(updates.title)); }
    if (updates.description !== undefined) { fields.push('description = ?'); values.push(sanitizeString(updates.description)); }
    if (updates.status !== undefined) {
      fields.push('status = ?');
      values.push(updates.status);
      if (updates.status === 'done') {
        fields.push('completed_at = CURRENT_TIMESTAMP');
      }
    }
    if (updates.priority !== undefined) { fields.push('priority = ?'); values.push(updates.priority); }
    if (updates.estimated_hours !== undefined) { fields.push('estimated_hours = ?'); values.push(updates.estimated_hours); }
    if (updates.due_date !== undefined) { fields.push('due_date = ?'); values.push(updates.due_date); }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    database.run(`UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`, values);

    // 更新负责人
    if (updates.assignee_ids !== undefined) {
      database.run('DELETE FROM task_assignments WHERE task_id = ?', [id]);
      for (const employeeId of updates.assignee_ids) {
        database.run('INSERT INTO task_assignments (task_id, employee_id, assigned_by) VALUES (?, ?, 1)', [id, employeeId]);
      }
    }

    const task = database.get('SELECT * FROM tasks WHERE id = ?', [id]);
    const assignees = database.all('SELECT e.* FROM employees e INNER JOIN task_assignments ta ON e.id = ta.employee_id WHERE ta.task_id = ?', [id]);

    res.json({ success: true, data: { ...sanitizeRecord(task), assignees: assignees.map((a: any) => sanitizeRecord(a)) } });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '更新任务失败' } });
  }
});

// 删除任务
router.delete('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    database.run('DELETE FROM tasks WHERE id = ?', [id]);
    res.json({ success: true, data: null });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '删除任务失败' } });
  }
});

// 按项目获取任务
router.get('/project/:projectId', (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;

  try {
    const tasks = database.all('SELECT * FROM tasks WHERE project_id = ? ORDER BY created_at DESC', [projectId]) as any[];

    const tasksWithAssignees = tasks.map(task => {
      const assignees = database.all('SELECT e.* FROM employees e INNER JOIN task_assignments ta ON e.id = ta.employee_id WHERE ta.task_id = ?', [task.id]);
      return { ...sanitizeRecord(task), assignees: assignees.map((a: any) => sanitizeRecord(a)) };
    });

    res.json({ success: true, data: tasksWithAssignees });
  } catch (error) {
    console.error('Get tasks by project error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取任务列表失败' } });
  }
});

// 获取统计
router.get('/stats/summary', (req: AuthRequest, res: Response) => {
  try {
    const total = database.get('SELECT COUNT(*) as count FROM tasks') as any;
    const pending = database.get("SELECT COUNT(*) as count FROM tasks WHERE status != 'done'") as any;
    const completed = database.get("SELECT COUNT(*) as count FROM tasks WHERE status = 'done'") as any;

    res.json({ success: true, data: { total: total?.count || 0, pending: pending?.count || 0, completed: completed?.count || 0 } });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '获取统计失败' } });
  }
});

// 生成下一个编号
router.get('/code/next', (req: AuthRequest, res: Response) => {
  try {
    const result = database.get('SELECT task_code FROM tasks ORDER BY task_code DESC LIMIT 1') as any;

    let nextCode = 'TSK001';
    if (result) {
      const match = result.task_code.match(/^([A-Z]+)(\d+)$/);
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
