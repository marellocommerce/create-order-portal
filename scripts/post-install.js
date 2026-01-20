#!/usr/bin/env node
const fs = require('fs-extra');
const path = require('path');

console.log('\n📦 Post-install: Setting up base Next.js app...\n');

const baseAppPath = path.join(process.cwd(), 'node_modules', '@marello/marello-order-portal');
const buildPath = path.join(process.cwd(), '.build');

async function setupBaseApp() {
  try {
    // Check if base app exists in node_modules
    // If you published your Vercel Commerce fork to npm, replace @marello/marello-order-portal
    // For now, we'll create a structure that works with any base app
    
    // Copy package.json from base if it exists
    const basePackageJson = path.join(baseAppPath, 'package.json');
    if (fs.existsSync(basePackageJson)) {
      const buildPackageJson = path.join(buildPath, 'package.json');
      await fs.copy(basePackageJson, buildPackageJson);
      console.log('✓ Copied base package.json');
    }

    console.log('\n✅ Post-install complete!');
    console.log('\nNext steps:');
    console.log('1. Add your base Next.js app as a dependency in package.json');
    console.log('2. Place your overrides in the ./overrides directory');
    console.log('3. Run "npm run dev" to start development');
    console.log('4. Run "npm run build" to build for production\n');
  } catch (error) {
    console.error('Error during post-install:', error);
  }
}

setupBaseApp();