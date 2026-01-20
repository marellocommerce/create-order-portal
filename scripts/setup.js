#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up Next.js scaffolding...\n');

// Create necessary directories
const dirs = [
  'scripts',
  'overrides',
  'overrides/components',
  'overrides/app',
  'overrides/styles',
  'overrides/public',
  '.build'
];

dirs.forEach(dir => {
  const dirPath = path.join(process.cwd(), dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✓ Created directory: ${dir}`);
  }
});

// Create sample next.config.js if it doesn't exist
const nextConfigPath = path.join(process.cwd(), 'next.config.js');
if (!fs.existsSync(nextConfigPath)) {
  const sampleConfig = `/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Add your custom configuration here
  images: {
    domains: [],
  },
}

module.exports = nextConfig
`;
  fs.writeFileSync(nextConfigPath, sampleConfig);
  console.log('✓ Created sample next.config.js');
}

// Create sample .env if it doesn't exist
const envPath = path.join(process.cwd(), '.env');
if (!fs.existsSync(envPath)) {
  const sampleEnv = `# Your environment variables
NEXT_PUBLIC_API_URL=
`;
  fs.writeFileSync(envPath, sampleEnv);
  console.log('✓ Created sample .env');
}

// Create README for overrides
const overridesReadmePath = path.join(process.cwd(), 'overrides', 'README.md');
if (!fs.existsSync(overridesReadmePath)) {
  const readmeContent = `# Overrides Directory

Place your custom files here to override the base Next.js app.

## Structure

- \`components/\` - Override React components
- \`app/\` - Override app directory files (App Router)
- \`styles/\` - Override styles
- \`public/\` - Override public assets

Files placed here will take precedence over the base app during the build process.
`;
  fs.writeFileSync(overridesReadmePath, readmeContent);
  console.log('✓ Created overrides README');
}

console.log('\n✅ Setup complete!\n');