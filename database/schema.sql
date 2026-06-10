-- SureManager Database Schema
-- SQLite database for project management and task allocation

-- Employees table
CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id TEXT UNIQUE NOT NULL, -- Company employee ID
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    role TEXT NOT NULL DEFAULT 'developer', -- developer, designer, tester, etc.
    department TEXT,
    skills TEXT, -- JSON array of skills
    experience_level TEXT DEFAULT 'mid', -- junior, mid, senior
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'planning', -- planning, active, on_hold, completed, cancelled
    priority TEXT DEFAULT 'medium', -- low, medium, high, critical
    start_date DATE,
    end_date DATE,
    estimated_completion_date DATE,
    progress_percentage INTEGER DEFAULT 0,
    product_manager_id INTEGER, -- References employees(id)
    created_by INTEGER REFERENCES employees(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_code TEXT UNIQUE NOT NULL,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'todo', -- todo, in_progress, in_review, done, blocked
    priority TEXT DEFAULT 'medium', -- low, medium, high, critical
    estimated_hours REAL,
    actual_hours REAL,
    due_date DATE,
    completed_at DATETIME,
    created_by INTEGER REFERENCES employees(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Task assignments (many-to-many between tasks and employees)
CREATE TABLE IF NOT EXISTS task_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    assigned_by INTEGER REFERENCES employees(id),
    notes TEXT,
    UNIQUE(task_id, employee_id)
);

-- Product requirements table
CREATE TABLE IF NOT EXISTS product_requirements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    requirement_code TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    type TEXT DEFAULT 'feature', -- feature, bug_fix, improvement, technical_debt
    status TEXT DEFAULT 'proposed', -- proposed, approved, in_progress, implemented, verified
    priority TEXT DEFAULT 'medium',
    source TEXT, -- customer, internal, market_analysis
    acceptance_criteria TEXT,
    created_by INTEGER REFERENCES employees(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Task-Requirement mapping (many-to-many)
CREATE TABLE IF NOT EXISTS task_requirements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    requirement_id INTEGER NOT NULL REFERENCES product_requirements(id) ON DELETE CASCADE,
    UNIQUE(task_id, requirement_id)
);

-- Project progress history
CREATE TABLE IF NOT EXISTS progress_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    progress_percentage INTEGER,
    milestone TEXT,
    notes TEXT,
    recorded_by INTEGER REFERENCES employees(id)
);

-- Comments/Notes for tasks
CREATE TABLE IF NOT EXISTS task_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    employee_id INTEGER NOT NULL REFERENCES employees(id),
    comment TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_task_assignments_task_id ON task_assignments(task_id);
CREATE INDEX IF NOT EXISTS idx_task_assignments_employee_id ON task_assignments(employee_id);
CREATE INDEX IF NOT EXISTS idx_product_requirements_project_id ON product_requirements(project_id);
CREATE INDEX IF NOT EXISTS idx_progress_history_project_id ON progress_history(project_id);
CREATE INDEX IF NOT EXISTS idx_task_comments_task_id ON task_comments(task_id);