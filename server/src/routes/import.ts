import { Router, Response } from 'express';
import { database } from '../db/connection.js';

const router = Router();

router.post('/bulk', async (req: any, res: Response) => {
  const { employees, projects, tasks, task_assignments, product_requirements, task_requirements, progress_history, task_comments } = req.body;

  const results = {
    employees: { imported: 0, skipped: 0 },
    projects: { imported: 0, skipped: 0 },
    tasks: { imported: 0, skipped: 0 },
    task_assignments: { imported: 0, skipped: 0 },
    product_requirements: { imported: 0, skipped: 0 },
    task_requirements: { imported: 0, skipped: 0 },
    progress_history: { imported: 0, skipped: 0 },
    task_comments: { imported: 0, skipped: 0 },
  };

  try {
    if (employees && Array.isArray(employees)) {
      for (const emp of employees) {
        try {
          const existing = database.get('SELECT id FROM employees WHERE employee_id = ?', [emp.employee_id]);
          if (existing) { results.employees.skipped++; }
          else {
            database.run(
              `INSERT INTO employees (employee_id, name, email, role, department, skills, experience_level, is_active, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [emp.employee_id, emp.name, emp.email, emp.role, emp.department, emp.skills, emp.experience_level, emp.is_active, emp.created_at, emp.updated_at]
            );
            results.employees.imported++;
          }
        } catch (e) { results.employees.skipped++; }
      }
    }

    if (projects && Array.isArray(projects)) {
      for (const proj of projects) {
        try {
          const existing = database.get('SELECT id FROM projects WHERE project_code = ?', [proj.project_code]);
          if (existing) { results.projects.skipped++; }
          else {
            database.run(
              `INSERT INTO projects (project_code, name, description, status, priority, start_date, end_date, estimated_completion_date, progress_percentage, product_manager_id, created_by, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [proj.project_code, proj.name, proj.description, proj.status, proj.priority, proj.start_date, proj.end_date, proj.estimated_completion_date, proj.progress_percentage, proj.product_manager_id, proj.created_by, proj.created_at, proj.updated_at]
            );
            results.projects.imported++;
          }
        } catch (e) { results.projects.skipped++; }
      }
    }

    if (tasks && Array.isArray(tasks)) {
      for (const task of tasks) {
        try {
          const existing = database.get('SELECT id FROM tasks WHERE task_code = ?', [task.task_code]);
          if (existing) { results.tasks.skipped++; }
          else {
            database.run(
              `INSERT INTO tasks (task_code, project_id, title, description, status, priority, estimated_hours, actual_hours, due_date, completed_at, created_by, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [task.task_code, task.project_id, task.title, task.description, task.status, task.priority, task.estimated_hours, task.actual_hours, task.due_date, task.completed_at, task.created_by, task.created_at, task.updated_at]
            );
            results.tasks.imported++;
          }
        } catch (e) { results.tasks.skipped++; }
      }
    }

    if (task_assignments && Array.isArray(task_assignments)) {
      for (const assignment of task_assignments) {
        try {
          database.run(
            `INSERT OR IGNORE INTO task_assignments (task_id, employee_id, assigned_at, assigned_by, notes) VALUES (?, ?, ?, ?, ?)`,
            [assignment.task_id, assignment.employee_id, assignment.assigned_at, assignment.assigned_by, assignment.notes]
          );
          results.task_assignments.imported++;
        } catch (e) { results.task_assignments.skipped++; }
      }
    }

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Bulk import error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: '批量导入失败' } });
  }
});

export default router;
