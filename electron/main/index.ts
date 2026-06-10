import { app, BrowserWindow, ipcMain, dialog, globalShortcut } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import Database from 'better-sqlite3';

console.log('Starting SureManager...');
console.log('Electron app:', app);
console.log('App is packaged:', app.isPackaged);

// Keep a global reference of the window object to prevent garbage collection
let mainWindow: BrowserWindow | null = null;

// Database instance
let db: Database.Database | null = null;

function createDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'suremanager.db');
  console.log('Database path:', dbPath);
  
  // Create database directory if it doesn't exist
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  
  db = new Database(dbPath);
  
  // Enable WAL mode for better performance
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  
  // Initialize database with schema
  // Try multiple possible paths for schema file
  const possiblePaths = [
    path.join(__dirname, '../../database/schema.sql'),
    path.join(__dirname, '../../../database/schema.sql'),
    path.join(app.getAppPath(), 'database/schema.sql'),
    path.join(process.cwd(), 'database/schema.sql'),
  ];
  
  let schemaPath = '';
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      schemaPath = p;
      break;
    }
  }
  
  if (schemaPath) {
    const schema = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schema);
    console.log('Database initialized with schema from:', schemaPath);
  } else {
    console.error('Schema file not found. Searched in:', possiblePaths);
  }
  
  return db;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, '../preload/index.js'),
    },
    titleBarStyle: 'hiddenInset', // For macOS
    titleBarOverlay: {
      color: '#ffffff',
      symbolColor: '#000000',
      height: 36
    },
    show: false,
    backgroundColor: '#ffffff',
  });

  // Load the app - check if we're in development mode
  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  
  if (isDev) {
    // In development, load from webpack-dev-server
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    // In production, load the built file
    mainWindow.loadFile(path.join(__dirname, '../../renderer/index.html'));
  }

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// App lifecycle
app.whenReady().then(() => {
  createDatabase();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers for database operations
ipcMain.handle('db:query', async (event, sql: string, params: any[] = []) => {
  if (!db) throw new Error('Database not initialized');
  try {
    const stmt = db.prepare(sql);
    return stmt.all(...params);
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
});

ipcMain.handle('db:execute', async (event, sql: string, params: any[] = []) => {
  if (!db) throw new Error('Database not initialized');
  try {
    const stmt = db.prepare(sql);
    return stmt.run(...params);
  } catch (error) {
    console.error('Database execute error:', error);
    throw error;
  }
});

ipcMain.handle('db:get', async (event, sql: string, params: any[] = []) => {
  if (!db) throw new Error('Database not initialized');
  try {
    const stmt = db.prepare(sql);
    return stmt.get(...params);
  } catch (error) {
    console.error('Database get error:', error);
    throw error;
  }
});

ipcMain.handle('db:transaction', async (event, operations: Array<{sql: string, params: any[]}>) => {
  if (!db) throw new Error('Database not initialized');
  try {
    const transaction = db.transaction(() => {
      const results = [];
      for (const op of operations) {
        const stmt = db!.prepare(op.sql);
        results.push(stmt.run(...op.params));
      }
      return results;
    });
    return transaction();
  } catch (error) {
    console.error('Database transaction error:', error);
    throw error;
  }
});

// File dialog for importing/exporting data
ipcMain.handle('dialog:openFile', async (event, options: any) => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, options);
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('dialog:saveFile', async (event, options: any) => {
  if (!mainWindow) return null;
  const result = await dialog.showSaveDialog(mainWindow, options);
  return result.canceled ? null : result.filePath;
});

// App info
ipcMain.handle('app:getVersion', () => {
  return app.getVersion();
});

ipcMain.handle('app:getPath', (event, name: string) => {
  return app.getPath(name as any);
});