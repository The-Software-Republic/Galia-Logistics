# Frontend Build Gate

PROD-1212: Automated validation for frontend build health.

## Overview

The build gate validates TypeScript compilation, bundle size, and output integrity before deployment. It can run locally or in CI/CD pipelines.

## Running the Build Gate

### Local Development

```bash
cd frontend
npm run validate-build
```

Or use the shorter alias:

```bash
npm run check
```

### Pre-commit Hook

To automatically run the build gate before committing:

```bash
# From project root
ln -s ../../frontend/scripts/pre-commit.sh .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

### CI/CD Pipeline

The validation script can be integrated into GitHub Actions, GitLab CI, or other systems:

```yaml
# GitHub Actions example
- name: Validate Frontend Build
  run: cd frontend && npm run validate-build
```

## Validation Checks

### 1. TypeScript Compilation
- Ensures all TypeScript files compile without errors
- Catches type errors before runtime
- Command: `tsc --noEmit`

### 2. Build Output
- Verifies dist/ directory exists
- Checks index.html is present
- Validates asset structure

### 3. Bundle Size
- Total bundle: < 2.5 MB
- JavaScript chunks: < 600 KB each
- CSS files: < 100 KB each

Thresholds can be adjusted in `scripts/validate-build.js`

### 4. Type Definitions
- Ensures all dependencies have type definitions
- Verifies type safety across dependencies

### 5. Dependencies
- Checks required packages are installed
- Validates React, TypeScript, Vite versions

## Output Example

```
📋 Frontend Build Gate Validation

✓ TypeScript Compilation Check
✓ TypeScript compilation successful

✓ Dependency Check
✓ react: ^19.0.0
✓ react-dom: ^19.0.0
✓ typescript: ^5.7.0
✓ vite: ^6.0.0

✓ Build Output Validation
✓ Build output directory exists
✓ index.html exists
✓ Found 1 JavaScript bundle(s)
✓ Found 1 CSS file(s)

✓ Bundle Size Validation
✓ index-CiE9A3zE.js: 2258.74 KB
✓ index-CBskU_vJ.css: 56.58 KB
✓ Total bundle size: 2.28 MB

✓ Type Definition Check
✓ All type definitions are present

📋 Build Gate Summary

Errors: 0
Warnings: 0
Total issues: 0

✅ Build gate PASSED
```

## Exit Codes

- `0`: All validations passed
- `1`: One or more validations failed

## Troubleshooting

### Build output not found
```bash
# Rebuild the frontend
npm run build
npm run validate-build
```

### TypeScript errors
```bash
# Check for compilation issues
npx tsc --noEmit
```

### Bundle size exceeded
The build gate warns about oversized chunks but doesn't fail. Consider:
- Code splitting with dynamic imports
- Tree shaking unused dependencies
- Lazy loading routes

```typescript
// Example: lazy loading route
const BookingDetailPage = lazy(() => import('./pages/BookingDetailPage'));
```

### Missing dependencies
```bash
npm install
npm run validate-build
```

## CI/CD Integration

### GitHub Actions

Add to `.github/workflows/build.yml`:

```yaml
name: Frontend Build Gate

on: [push, pull_request]

jobs:
  build-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
          cache-dependency-path: 'frontend/package-lock.json'
      
      - name: Install dependencies
        working-directory: frontend
        run: npm ci
      
      - name: Build frontend
        working-directory: frontend
        run: npm run build
      
      - name: Validate build gate
        working-directory: frontend
        run: npm run validate-build
```

### GitLab CI

Add to `.gitlab-ci.yml`:

```yaml
frontend-build-gate:
  stage: build
  image: node:18
  script:
    - cd frontend
    - npm ci
    - npm run build
    - npm run validate-build
  only:
    - merge_requests
    - main
```

## Customization

### Adjust Size Thresholds

Edit `frontend/scripts/validate-build.js`:

```javascript
const THRESHOLDS = {
  bundleSize: 3 * 1024 * 1024,        // 3 MB
  jsChunkSize: 700 * 1024,             // 700 KB
  cssChunkSize: 150 * 1024,            // 150 KB
};
```

### Add Custom Checks

```javascript
function validateCustomRule() {
  LOG.section('Custom Rule Check');
  // Your validation logic
  LOG.info('Custom check passed');
  return true;
}

// In main():
validateCustomRule();
```

## Related Tasks

- PROD-1211: API smoke tests
- PROD-1212: Frontend build gate (this task)
- PROD-1213: Manual QA checklist
- PROD-1214: Demo data seed
- PROD-1215: End-to-end acceptance checklist
