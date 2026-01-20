#!/usr/bin/env node
const fs = require('fs-extra');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = process.cwd();
const BUILD_DIR = path.join(ROOT, '.build');
const OVERRIDES_DIR = path.join(ROOT, 'overrides');
const BASE_APP_DIR = path.join(ROOT, 'node_modules', '@marello/marello-order-portal');

async function build() {
  console.log('🔨 Starting build process...\n');

  try {
    // Step 1: Clean build directory
    console.log('1️⃣  Cleaning build directory...');
    await fs.emptyDir(BUILD_DIR);
    console.log('   ✓ Build directory cleaned\n');

    // Step 2: Copy base app to build directory
    console.log('2️⃣  Copying base Next.js app...');
    if (fs.existsSync(BASE_APP_DIR)) {
      await fs.copy(BASE_APP_DIR, BUILD_DIR, {
        filter: (src) => {
          // Don't copy node_modules, .next, or .git
          return !src.includes('.next') && 
                 !src.includes('.git');
        }
      });
      console.log('   ✓ Base app copied\n');
    } else {
      console.log('   ⚠️  Base app not found in node_modules');
      console.log('   Creating empty Next.js structure...\n');
      
      // Create basic Next.js structure
      await fs.ensureDir(path.join(BUILD_DIR, 'app'));
      await fs.ensureDir(path.join(BUILD_DIR, 'public'));
      await fs.ensureDir(path.join(BUILD_DIR, 'components'));
    }

    // Step 3: Copy overrides
    console.log('3️⃣  Applying overrides...');
    if (fs.existsSync(OVERRIDES_DIR)) {
      await fs.copy(OVERRIDES_DIR, BUILD_DIR, {
        overwrite: true,
        filter: (src) => {
          // Don't copy README.md from overrides
          return !src.endsWith('README.md');
        }
      });
      console.log('   ✓ Overrides applied\n');
    }

    // Step 4: Copy config files (only if they exist, preserving base app configs)
    console.log('4️⃣  Copying configuration files...');
    
    // Copy next.config.js only if you provide one
    const nextConfigSrc = path.join(ROOT, 'next.config.js');
    const nextConfigDest = path.join(BUILD_DIR, 'next.config.js');
    if (fs.existsSync(nextConfigSrc)) {
      // Check if it's not the default one we created
      const srcContent = fs.readFileSync(nextConfigSrc, 'utf8');
      if (!srcContent.includes('// Add your custom configuration here')) {
        await fs.copy(nextConfigSrc, nextConfigDest);
        console.log('   ✓ next.config.js copied (using your custom config)');
      } else {
        console.log('   ℹ️  Using base app\'s next.config.js (no custom config provided)');
      }
    } else {
      console.log('   ℹ️  Using base app\'s next.config.js');
    }

    // Don't copy tsconfig.json - use the base app's version
    const tsconfigDest = path.join(BUILD_DIR, 'tsconfig.json');
    if (fs.existsSync(tsconfigDest)) {
      console.log('   ℹ️  Using base app\'s tsconfig.json');
    }

    // Copy .env files (these should always override)
    const envFiles = ['.env', '.env.local', '.env.production', '.env.development'];
    let envCopied = false;
    for (const envFile of envFiles) {
      const envSrc = path.join(ROOT, envFile);
      const envDest = path.join(BUILD_DIR, envFile);
      if (fs.existsSync(envSrc)) {
        await fs.copy(envSrc, envDest);
        console.log(`   ✓ ${envFile} copied`);
        envCopied = true;
      }
    }
    if (!envCopied) {
      console.log('   ℹ️  No .env files to copy');
    }
    console.log();

    // Step 5: Install dependencies in build directory
    console.log('5️⃣  Installing dependencies...');
    process.chdir(BUILD_DIR);
    execSync('npm install', { stdio: 'inherit' });
    console.log('   ✓ Dependencies installed\n');

    // Step 6: Run Next.js build
    console.log('6️⃣  Building Next.js app...');
    execSync('npm run build', { stdio: 'inherit' });
    console.log('   ✓ Next.js build complete\n');

    process.chdir(ROOT);
    console.log('✅ Build completed successfully!\n');
    console.log(`📂 Build output available in: ${BUILD_DIR}`);
    console.log('🚀 Run "npm start" to start the production server\n');

  } catch (error) {
    console.error('\n❌ Build failed:', error.message);
    process.chdir(ROOT);
    process.exit(1);
  }
}

build();
