#!/usr/bin/env node
const fs = require('fs-extra');
const path = require('path');
const { spawn } = require('child_process');
const chokidar = require('chokidar');

const ROOT = process.cwd();
const BUILD_DIR = path.join(ROOT, '.build');
const OVERRIDES_DIR = path.join(ROOT, 'overrides');
// Update this to match your npm package name, e.g., '@marello/marello-order-portal'
const BASE_APP_DIR = path.join(ROOT, 'node_modules', '@marello/marello-order-portal');

let nextProcess = null;
let isRebuilding = false;

async function setupBuildDir() {
  console.log('🔧 Setting up development environment...\n');

  // Clean and create build directory
  await fs.emptyDir(BUILD_DIR);

  // Copy base app
  console.log('📦 Copying base app...');
  if (fs.existsSync(BASE_APP_DIR)) {
    await fs.copy(BASE_APP_DIR, BUILD_DIR, {
      filter: (src) => {
        const relativePath = path.relative(BASE_APP_DIR, src);
        // Don't copy the base app's node_modules (we'll install fresh),
        // .next (build output), or .git
        return !relativePath.startsWith('node_modules') && 
               !relativePath.startsWith('.next') && 
               !relativePath.startsWith('.git');
      }
    });
  } else {
    // Create basic structure if base app doesn't exist
    await fs.ensureDir(path.join(BUILD_DIR, 'public'));
    await fs.ensureDir(path.join(BUILD_DIR, 'components'));
  }

  // Copy overrides
  console.log('🎨 Applying overrides...');
  if (fs.existsSync(OVERRIDES_DIR)) {
    await fs.copy(OVERRIDES_DIR, BUILD_DIR, {
      overwrite: true,
      filter: (src) => !src.endsWith('README.md')
    });
  }

  // Copy config files (only override if custom ones exist)
  console.log('⚙️  Copying configuration...');
  
  // Only copy next.config.js if you have a custom one
  const nextConfigSrc = path.join(ROOT, 'next.config.js');
  const nextConfigDest = path.join(BUILD_DIR, 'next.config.js');
  if (fs.existsSync(nextConfigSrc)) {
    const srcContent = fs.readFileSync(nextConfigSrc, 'utf8');
    if (!srcContent.includes('// Add your custom configuration here')) {
      await fs.copy(nextConfigSrc, nextConfigDest);
      console.log('   ✓ Using your custom next.config.js');
    } else {
      console.log('   ✓ Using base app\'s next.config.js');
    }
  }

  // Don't override tsconfig.json - use base app's
  
  // Copy .env files
  const envFiles = ['.env', '.env.local', '.env.development'];
  for (const envFile of envFiles) {
    const envSrc = path.join(ROOT, envFile);
    const envDest = path.join(BUILD_DIR, envFile);
    if (fs.existsSync(envSrc)) {
      await fs.copy(envSrc, envDest);
    }
  }

  console.log('✅ Development environment ready!\n');
}

async function startNextDev() {
  if (nextProcess) {
    console.log('🔄 Restarting Next.js dev server...');
    nextProcess.kill();
  }

  return new Promise((resolve) => {
    nextProcess = spawn('npm', ['run', 'dev'], {
      cwd: BUILD_DIR,
      stdio: 'inherit',
      shell: true
    });

    nextProcess.on('error', (error) => {
      console.error('Failed to start Next.js:', error);
    });

    // Give it a moment to start
    setTimeout(resolve, 2000);
  });
}

async function handleFileChange(filePath) {
  if (isRebuilding) return;
  
  isRebuilding = true;
  const relativePath = path.relative(ROOT, filePath);
  
  console.log(`\n📝 File changed: ${relativePath}`);
  console.log('🔄 Updating build directory...\n');

  try {
    // Determine if it's a config file or override
    if (relativePath === 'next.config.js' || relativePath.startsWith('.env')) {
      // Copy config file
      const destPath = path.join(BUILD_DIR, relativePath);
      if (fs.existsSync(filePath)) {
        await fs.copy(filePath, destPath);
        console.log(`✓ Updated ${relativePath}`);
      } else {
        await fs.remove(destPath);
        console.log(`✓ Removed ${relativePath}`);
      }
      
      // Restart Next.js for config changes
      await startNextDev();
    } else if (relativePath.startsWith('overrides/')) {
      // Handle override file
      const overrideRelPath = path.relative(OVERRIDES_DIR, filePath);
      const destPath = path.join(BUILD_DIR, overrideRelPath);
      
      if (fs.existsSync(filePath)) {
        await fs.ensureDir(path.dirname(destPath));
        await fs.copy(filePath, destPath);
        console.log(`✓ Updated override: ${overrideRelPath}`);
      } else {
        await fs.remove(destPath);
        console.log(`✓ Removed override: ${overrideRelPath}`);
      }
      
      // Next.js will hot reload automatically
      console.log('🔥 Hot reload triggered\n');
    }
  } catch (error) {
    console.error('Error handling file change:', error);
  }

  isRebuilding = false;
}

async function startDev() {
  try {
    // Initial setup
    await setupBuildDir();

    // Install dependencies if needed
    const buildNodeModules = path.join(BUILD_DIR, 'node_modules');
    if (!fs.existsSync(buildNodeModules)) {
      console.log('📥 Installing dependencies...\n');
      const { execSync } = require('child_process');
      execSync('npm install', { cwd: BUILD_DIR, stdio: 'inherit' });
      console.log();
    }

    // Start Next.js dev server
    console.log('🚀 Starting Next.js development server...\n');
    await startNextDev();

    // Watch for changes
    console.log('👀 Watching for changes...\n');
    console.log('Files being watched:');
    console.log('  - ./overrides/**/*');
    console.log('  - ./next.config.js (optional)');
    console.log('  - ./.env*\n');

    const watcher = chokidar.watch([
      path.join(OVERRIDES_DIR, '**/*'),
      path.join(ROOT, 'next.config.js'),
      path.join(ROOT, '.env*')
    ], {
      ignored: /(^|[\/\\])\../, // ignore dotfiles except .env
      persistent: true,
      ignoreInitial: true
    });

    watcher
      .on('add', handleFileChange)
      .on('change', handleFileChange)
      .on('unlink', handleFileChange);

    // Handle process termination
    process.on('SIGINT', () => {
      console.log('\n\n🛑 Shutting down...');
      if (nextProcess) nextProcess.kill();
      watcher.close();
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ Development server failed:', error);
    process.exit(1);
  }
}

startDev();