/**
 * Data Export Script
 * Exports local SQLite database to JSON for backup/migration
 *
 * Usage: node scripts/export-data.js
 */

const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// Find local database
const userDataPath = process.env.APPDATA || (process.platform === 'darwin' ? path.join(process.env.HOME, 'Library/Application Support') : '/tmp');
const dbPath = path.join(userDataPath, 'suremanager/suremanager.db');

if (!fs.existsSync(dbPath)) {
  console.error(`Database not found at: ${dbPath}`);
  console.error('Make sure SureManager has been run at least once to create the database.');
  process.exit(1);
}

const db = new Database(dbPath, { readonly: true });

// Export all tables
const exportData = {
  exportedAt: new Date().toISOString(),
  employees: db.prepare('SELECT * FROM employees').all(),
  projects: db.prepare('SELECT * FROM projects').all(),
  tasks: db.prepare('SELECT * FROM tasks').all(),
  task_assignments: db.prepare('SELECT * FROM task_assignments').all(),
  product_requirements: db.prepare('SELECT * FROM product_requirements').all(),
  task_requirements: db.prepare('SELECT * FROM task_requirements').all(),
  progress_history: db.prepare('SELECT * FROM progress_history').all(),
  task_comments: db.prepare('SELECT * FROM task_comments').all(),
};

db.close();

// Save to file
const outputPath = path.join(__dirname, '../data/export.json');
const outputDir = path.dirname(outputPath);

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2), 'utf8');

console.log(`Data exported successfully to: ${outputPath}`);
console.log(`- Employees: ${exportData.employees.length}`);
console.log(`- Projects: ${exportData.projects.length}`);
console.log(`- Tasks: ${exportData.tasks.length}`);
console.log(`- Product Requirements: ${exportData.product_requirements.length}`);
console.log(`- Task Assignments: ${exportData.task_assignments.length}`);
