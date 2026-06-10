/**
 * Data Import Script
 * Imports exported JSON data to the server
 *
 * Usage: node scripts/import-data.js <export-file-path> [server-url]
 * Example: node scripts/import-data.js ../data/export.json http://223.247.96.246:3001/api
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const args = process.argv.slice(2);
const exportFilePath = args[0] || path.join(__dirname, '../data/export.json');
const serverUrl = args[1] || 'http://223.247.96.246:3001/api';

if (!fs.existsSync(exportFilePath)) {
  console.error(`Export file not found: ${exportFilePath}`);
  console.error('Run "node scripts/export-data.js" first to export your local data.');
  process.exit(1);
}

const exportData = JSON.parse(fs.readFileSync(exportFilePath, 'utf8'));

console.log(`Importing data from: ${exportFilePath}`);
console.log(`Server: ${serverUrl}`);
console.log('');

function httpRequest(url, data) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const client = urlObj.protocol === 'https:' ? https : http;

    const postData = JSON.stringify(data);

    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
    };

    const req = client.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(body);
          resolve(result);
        } catch (e) {
          reject(new Error(`Invalid response: ${body}`));
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function importData() {
  try {
    console.log('Sending data to server...');
    const result = await httpRequest(`${serverUrl}/import/bulk`, exportData);

    if (result.success) {
      console.log('Import completed successfully!');
      console.log('');
      console.log('Results:');
      console.log('┌─────────────────────┬──────────┬──────────┐');
      console.log('│ Table               │ Imported │ Skipped  │');
      console.log('├─────────────────────┼──────────┼──────────┤');

      const data = result.data;
      const tables = [
        ['employees', data.employees],
        ['projects', data.projects],
        ['tasks', data.tasks],
        ['task_assignments', data.task_assignments],
        ['product_requirements', data.product_requirements],
        ['task_requirements', data.task_requirements],
        ['progress_history', data.progress_history],
        ['task_comments', data.task_comments],
      ];

      for (const [name, stats] of tables) {
        console.log(`│ ${name.padEnd(19)} │ ${String(stats.imported).padStart(8)} │ ${String(stats.skipped).padStart(8)} │`);
      }
      console.log('└─────────────────────┴──────────┴──────────┘');
    } else {
      console.error('Import failed:', result.error);
      process.exit(1);
    }
  } catch (error) {
    console.error('Import error:', error.message);
    console.error('');
    console.error('Make sure:');
    console.error('  1. The server is running at the specified URL');
    console.error('  2. The server has been updated with the import route');
    process.exit(1);
  }
}

importData();
