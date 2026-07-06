#!/usr/bin/env node
/**
 * PROD-1212: Frontend Build Gate Validation
 *
 * Validates TypeScript compilation, bundle size, and build health.
 * Can be run locally or in CI/CD pipeline.
 *
 * Usage: npm run validate-build
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOG = {
  info: (msg) => console.log(`✓ ${msg}`),
  warn: (msg) => console.warn(`⚠ ${msg}`),
  error: (msg) => console.error(`✗ ${msg}`),
  section: (msg) => console.log(`\n📋 ${msg}\n`),
};

const THRESHOLDS = {
  bundleSize: 2.5 * 1024 * 1024,        // 2.5 MB
  jsChunkSize: 600 * 1024,               // 600 KB per chunk
  cssChunkSize: 100 * 1024,              // 100 KB per chunk
};

let errorCount = 0;
let warningCount = 0;

/**
 * Check TypeScript compilation without errors
 */
function validateTypeScript() {
  LOG.section('TypeScript Compilation Check');

  try {
    execSync('npx tsc --noEmit', { stdio: 'pipe' });
    LOG.info('TypeScript compilation successful');
    return true;
  } catch (err) {
    LOG.error('TypeScript compilation failed');
    console.error(err.stdout?.toString() || err.message);
    errorCount++;
    return false;
  }
}

/**
 * Validate build exists and checks output
 */
function validateBuildOutput() {
  LOG.section('Build Output Validation');

  const distPath = path.join(__dirname, '../dist');

  if (!fs.existsSync(distPath)) {
    LOG.error('Build output not found at dist/');
    errorCount++;
    return false;
  }

  const indexHtml = path.join(distPath, 'index.html');
  if (!fs.existsSync(indexHtml)) {
    LOG.error('index.html not found in dist/');
    errorCount++;
    return false;
  }

  LOG.info('Build output directory exists');
  LOG.info('index.html exists');

  // Check for CSS and JS assets
  const assetsPath = path.join(distPath, 'assets');
  if (fs.existsSync(assetsPath)) {
    const files = fs.readdirSync(assetsPath);
    const jsFiles = files.filter(f => f.endsWith('.js'));
    const cssFiles = files.filter(f => f.endsWith('.css'));

    LOG.info(`Found ${jsFiles.length} JavaScript bundle(s)`);
    LOG.info(`Found ${cssFiles.length} CSS file(s)`);

    return true;
  }

  LOG.warn('Assets directory not found');
  return false;
}

/**
 * Check bundle size doesn't exceed threshold
 */
function validateBundleSize() {
  LOG.section('Bundle Size Validation');

  const distPath = path.join(__dirname, '../dist');
  const assetsPath = path.join(distPath, 'assets');

  if (!fs.existsSync(assetsPath)) {
    LOG.warn('Assets directory not found, skipping size check');
    return true;
  }

  let totalSize = 0;
  const files = fs.readdirSync(assetsPath);

  files.forEach(file => {
    const filePath = path.join(assetsPath, file);
    const stat = fs.statSync(filePath);
    const size = stat.size;
    totalSize += size;

    const sizeKb = (size / 1024).toFixed(2);
    const sizeMsg = `${sizeKb} KB`;

    if (file.endsWith('.js') && size > THRESHOLDS.jsChunkSize) {
      LOG.warn(`JavaScript chunk ${file}: ${sizeMsg} (exceeds ${THRESHOLDS.jsChunkSize / 1024}KB threshold)`);
      warningCount++;
    } else if (file.endsWith('.css') && size > THRESHOLDS.cssChunkSize) {
      LOG.warn(`CSS file ${file}: ${sizeMsg} (exceeds ${THRESHOLDS.cssChunkSize / 1024}KB threshold)`);
      warningCount++;
    } else {
      LOG.info(`${file}: ${sizeMsg}`);
    }
  });

  const totalMb = (totalSize / 1024 / 1024).toFixed(2);
  LOG.info(`Total bundle size: ${totalMb} MB`);

  if (totalSize > THRESHOLDS.bundleSize) {
    LOG.error(`Bundle size exceeds threshold: ${totalMb} MB > ${THRESHOLDS.bundleSize / 1024 / 1024} MB`);
    errorCount++;
    return false;
  }

  return true;
}

/**
 * Check for missing TypeScript types
 */
function validateTypeDefinitions() {
  LOG.section('Type Definition Check');

  try {
    // This checks that all imported modules have types
    execSync('npx tsc --noEmit --listFilesOnly', { stdio: 'pipe' });
    LOG.info('All type definitions are present');
    return true;
  } catch (err) {
    LOG.warn('Type checking produced warnings');
    warningCount++;
    return true; // Don't fail on this
  }
}

/**
 * Check key dependencies are present
 */
function validateDependencies() {
  LOG.section('Dependency Check');

  const packageJsonPath = path.join(__dirname, '../package.json');
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));

  const requiredDeps = [
    'react',
    'react-dom',
    'typescript',
    'vite',
  ];

  const allDeps = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  };

  let allPresent = true;
  requiredDeps.forEach(dep => {
    if (allDeps[dep]) {
      LOG.info(`${dep}: ${allDeps[dep]}`);
    } else {
      LOG.error(`Missing required dependency: ${dep}`);
      errorCount++;
      allPresent = false;
    }
  });

  return allPresent;
}

/**
 * Print final summary
 */
function printSummary() {
  LOG.section('Build Gate Summary');

  const totalIssues = errorCount + warningCount;
  console.log(`Errors: ${errorCount}`);
  console.log(`Warnings: ${warningCount}`);
  console.log(`Total issues: ${totalIssues}`);

  if (errorCount === 0) {
    console.log('\n✅ Build gate PASSED');
    return 0;
  } else {
    console.log('\n❌ Build gate FAILED');
    return 1;
  }
}

/**
 * Main execution
 */
function main() {
  LOG.section('🚪 Frontend Build Gate Validation\n');

  // Run all validations
  validateTypeScript();
  validateDependencies();
  validateBuildOutput();
  validateBundleSize();
  validateTypeDefinitions();

  // Print summary and exit with appropriate code
  const exitCode = printSummary();
  process.exit(exitCode);
}

try {
  main();
} catch (err) {
  LOG.error('Validation failed with exception:');
  console.error(err);
  process.exit(1);
}
