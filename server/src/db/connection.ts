import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/suremanager.db');

let sqlDb: SqlJsDatabase | null = null;
let SQL: any = null;

export async function initDatabase(): Promise<void> {
  if (sqlDb) return;

  SQL = await initSqlJs();

  const dbDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    sqlDb = new SQL.Database(buffer);
  } else {
    sqlDb = new SQL.Database();
  }

  initializeSchema(sqlDb!);

  // 定期保存数据库
  setInterval(() => {
    saveDatabase();
  }, 30000);
}

function initializeSchema(db: SqlJsDatabase) {
  const schemaPath = path.join(__dirname, '../../database/schema.sql');
  if (fs.existsSync(schemaPath)) {
    const schema = fs.readFileSync(schemaPath, 'utf8');
    db.run(schema);
  }

  // 确保 users 表存在
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 创建默认管理员用户（如果不存在）
  const existingAdmin = db.exec("SELECT id FROM users WHERE email = 'admin@suremanager.com'");
  if (existingAdmin.length === 0 || existingAdmin[0].values.length === 0) {
    db.run("INSERT INTO users (email, password_hash, name, role) VALUES ('admin@suremanager.com', 'admin123', '管理员', 'admin')");
    console.log('Default admin user created: admin@suremanager.com / admin123');
  }

  saveDatabase();
}

export function saveDatabase() {
  if (sqlDb) {
    const data = sqlDb.export();
    const buffer = Buffer.from(data);
    const dbDir = path.dirname(DB_PATH);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, buffer);
  }
}

// 封装的数据库操作
export const database = {
  all(sql: string, params: any[] = []): any[] {
    if (!sqlDb) throw new Error('Database not initialized');
    const stmt = sqlDb.prepare(sql);
    if (params.length > 0) {
      stmt.bind(params);
    }
    const results: any[] = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  },

  get(sql: string, params: any[] = []): any | null {
    const results = this.all(sql, params);
    return results.length > 0 ? results[0] : null;
  },

  run(sql: string, params: any[] = []): { lastInsertRowid: number; changes: number } {
    if (!sqlDb) throw new Error('Database not initialized');
    const stmt = sqlDb.prepare(sql);
    if (params.length > 0) {
      stmt.bind(params);
    }
    stmt.step();
    stmt.free();

    const result = sqlDb.exec('SELECT last_insert_rowid() as id');
    const lastId = result[0]?.values[0]?.[0] as number || 0;
    const changes = sqlDb.getRowsModified();

    return { lastInsertRowid: lastId, changes };
  },

  exec(sql: string): void {
    if (!sqlDb) throw new Error('Database not initialized');
    sqlDb.run(sql);
  }
};

export function closeDatabase() {
  if (sqlDb) {
    saveDatabase();
    sqlDb.close();
    sqlDb = null;
  }
}
