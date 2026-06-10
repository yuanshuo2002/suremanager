const fs = require('fs');
const Database = require('better-sqlite3');

const dbPath = '/www/wwwroot/suremanager/server/data/suremanager.db';
const db = new Database(dbPath);

const data = JSON.parse(fs.readFileSync('/www/wwwroot/suremanager/data/export.json', 'utf8'));

console.log('开始导入数据...');

// 导入员工
const insertEmployee = db.prepare(`
  INSERT OR REPLACE INTO employees (id, employee_id, name, email, role, department, skills, experience_level, is_active, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const emp of data.employees) {
  insertEmployee.run(emp.id, emp.employee_id, emp.name, emp.email, emp.role, emp.department, emp.skills, emp.experience_level, emp.is_active, emp.created_at, emp.updated_at);
}
console.log(`导入 ${data.employees.length} 名员工`);

// 导入项目
const insertProject = db.prepare(`
  INSERT OR REPLACE INTO projects (id, project_code, name, description, status, priority, start_date, end_date, estimated_completion_date, progress_percentage, product_manager_id, created_by, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const proj of data.projects) {
  insertProject.run(proj.id, proj.project_code, proj.name, proj.description, proj.status, proj.priority, proj.start_date, proj.end_date, proj.estimated_completion_date, proj.progress_percentage, proj.product_manager_id, proj.created_by, proj.created_at, proj.updated_at);
}
console.log(`导入 ${data.projects.length} 个项目`);

// 导入任务
const insertTask = db.prepare(`
  INSERT OR REPLACE INTO tasks (id, task_code, project_id, title, description, status, priority, estimated_hours, actual_hours, due_date, completed_at, created_by, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const task of data.tasks) {
  insertTask.run(task.id, task.task_code, task.project_id, task.title, task.description, task.status, task.priority, task.estimated_hours, task.actual_hours, task.due_date, task.completed_at, task.created_by, task.created_at, task.updated_at);
}
console.log(`导入 ${data.tasks.length} 个任务`);

// 导入任务分配
const insertAssignment = db.prepare(`
  INSERT OR REPLACE INTO task_assignments (id, task_id, employee_id, assigned_at, assigned_by, notes)
  VALUES (?, ?, ?, ?, ?, ?)
`);

for (const a of data.task_assignments) {
  insertAssignment.run(a.id, a.task_id, a.employee_id, a.assigned_at, a.assigned_by, a.notes);
}
console.log(`导入 ${data.task_assignments.length} 个任务分配`);

// 导入进度历史
const insertHistory = db.prepare(`
  INSERT OR REPLACE INTO progress_history (id, project_id, recorded_at, progress_percentage, milestone, notes, recorded_by)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

for (const h of data.progress_history) {
  insertHistory.run(h.id, h.project_id, h.recorded_at, h.progress_percentage, h.milestone, h.notes, h.recorded_by);
}
console.log(`导入 ${data.progress_history.length} 条进度历史`);

console.log('数据导入完成！');
db.close();
