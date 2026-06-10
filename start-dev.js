const { spawn } = require('child_process');
const path = require('path');

console.log('Starting SureManager Development Environment...\n');

// Start webpack-dev-server
console.log('1. Starting webpack-dev-server...');
const webpack = spawn('npm', ['run', 'dev:renderer'], {
  stdio: 'pipe',
  shell: true,
  cwd: __dirname,
});

webpack.stdout.on('data', (data) => {
  const output = data.toString();
  if (output.includes('compiled successfully')) {
    console.log('   ✓ Webpack dev server ready');
    console.log('   ✓ Frontend: http://localhost:3000\n');
  }
});

webpack.stderr.on('data', (data) => {
  console.error('Webpack error:', data.toString());
});

// Wait for webpack to start, then start electron
console.log('2. Starting Electron...');
const electron = spawn('npm', ['run', 'start'], {
  stdio: 'pipe',
  shell: true,
  cwd: __dirname,
  env: { ...process.env, NODE_ENV: 'development' },
});

electron.stdout.on('data', (data) => {
  const output = data.toString();
  if (output.includes('Database initialized')) {
    console.log('   ✓ Electron started successfully');
    console.log('   ✓ Database initialized\n');
    console.log('════════════════════════════════════════════════════════════');
    console.log('  SureManager is running!');
    console.log('  - The application window should open automatically');
    console.log('  - Press Ctrl+C to stop all processes');
    console.log('════════════════════════════════════════════════════════════\n');
  }
});

electron.stderr.on('data', (data) => {
  const output = data.toString();
  // Ignore Autofill errors
  if (!output.includes('Autofill')) {
    console.error('Electron error:', output);
  }
});

// Handle process exit
process.on('SIGINT', () => {
  console.log('\nStopping SureManager...');
  webpack.kill();
  electron.kill();
  process.exit(0);
});

process.on('exit', () => {
  webpack.kill();
  electron.kill();
});