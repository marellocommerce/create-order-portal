#!/usr/bin/env node
const fs = require('fs-extra');
const path = require('path');

const BUILD_DIR = path.join(process.cwd(), '.build');

async function clean() {
  console.log('🧹 Cleaning build directory...\n');

  try {
    if (fs.existsSync(BUILD_DIR)) {
      await fs.remove(BUILD_DIR);
      console.log('✅ Build directory cleaned successfully!\n');
    } else {
      console.log('ℹ️  Build directory does not exist. Nothing to clean.\n');
    }
  } catch (error) {
    console.error('❌ Error cleaning build directory:', error);
    process.exit(1);
  }
}

clean();