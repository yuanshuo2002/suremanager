import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer process to use
// ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Database operations
  db: {
    query: (sql: string, params: any[] = []) => 
      ipcRenderer.invoke('db:query', sql, params),
    execute: (sql: string, params: any[] = []) => 
      ipcRenderer.invoke('db:execute', sql, params),
    get: (sql: string, params: any[] = []) => 
      ipcRenderer.invoke('db:get', sql, params),
    transaction: (operations: Array<{sql: string, params: any[]}>) => 
      ipcRenderer.invoke('db:transaction', operations),
  },
  
  // Dialog operations
  dialog: {
    openFile: (options: any) => ipcRenderer.invoke('dialog:openFile', options),
    saveFile: (options: any) => ipcRenderer.invoke('dialog:saveFile', options),
  },
  
  // App info
  app: {
    getVersion: () => ipcRenderer.invoke('app:getVersion'),
    getPath: (name: string) => ipcRenderer.invoke('app:getPath', name),
  },
  
  // Platform info
  platform: process.platform,
  
  // Window controls (for Windows/Linux)
  windowControls: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
  },
  
  // Event listeners
  on: (channel: string, callback: (...args: any[]) => void) => {
    const validChannels = ['db:update', 'app:update'];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (event, ...args) => callback(...args));
    }
  },
  
  removeListener: (channel: string, callback: (...args: any[]) => void) => {
    ipcRenderer.removeListener(channel, callback);
  },
});

// Type definitions for the exposed API
export interface ElectronAPI {
  db: {
    query: (sql: string, params?: any[]) => Promise<any[]>;
    execute: (sql: string, params?: any[]) => Promise<any>;
    get: (sql: string, params?: any[]) => Promise<any>;
    transaction: (operations: Array<{sql: string, params: any[]}>) => Promise<any>;
  };
  dialog: {
    openFile: (options: any) => Promise<string | null>;
    saveFile: (options: any) => Promise<string | null>;
  };
  app: {
    getVersion: () => Promise<string>;
    getPath: (name: string) => Promise<string>;
  };
  platform: string;
  windowControls: {
    minimize: () => void;
    maximize: () => void;
    close: () => void;
  };
  on: (channel: string, callback: (...args: any[]) => void) => void;
  removeListener: (channel: string, callback: (...args: any[]) => void) => void;
}

// Extend the Window interface
declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}