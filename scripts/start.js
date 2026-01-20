#!/usr/bin/env node
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const BUILD_DIR = path.join(process.cwd(), '.build');

console.log('🚀 Starting production server...\n');

// Check if build exists
const nextBuildDir = path.join(BUILD_DIR, '.next');
if (!fs.existsSync(nextBuildDir)) {
  console.error('❌ No build found. Please run "npm run build" first.');
  process.exit(1);
}

// Start Next.js production server
const nextProcess = spawn('npm', ['start'], {
  cwd: BUILD_DIR,
  stdio: 'inherit',
  shell: true
});

nextProcess.on('error', (error) => {
  console.error('Failed to start production server:', error);
  process.exit(1);
});

nextProcess.on('exit', (code) => {
  process.exit(code);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n🛑 Shutting down production server...');
  nextProcess.kill();
  process.exit(0);
});