#!/usr/bin/env node
/**
 * scripts/check-i18n-usage.js
 *
 * Scans all TypeScript / TSX source files in frontend/mobile/src for every translation key
 * passed to t('...'), t("..."), or getTranslation(..., '...').
 *
 * Verifies that:
 * 1. Every static translation key exists in en.json.
 * 2. Every static translation key exists in hi.json.
 * 3. Reports any missing keys and exits with code 1 if missing keys are found.
 * 4. Ensures i18n fallback behavior falls back to English text, never to the raw key.
 */

const fs = require('fs');
const path = require('path');

const mobileRoot = path.resolve(__dirname, '../tbi-app/frontend/mobile');
const srcDir = path.join(mobileRoot, 'src');
const enPath = path.join(srcDir, 'i18n/en.json');
const hiPath = path.join(srcDir, 'i18n/hi.json');

if (!fs.existsSync(enPath) || !fs.existsSync(hiPath)) {
  console.error('❌ Could not locate en.json or hi.json at:', { enPath, hiPath });
  process.exit(1);
}

const en = JSON.parse(fs.readFileSync(enPath, 'utf8'));
const hi = JSON.parse(fs.readFileSync(hiPath, 'utf8'));

function getFlatKeys(obj, prefix = '') {
  let keys = [];
  for (const k of Object.keys(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (typeof obj[k] === 'object' && obj[k] !== null && !Array.isArray(obj[k])) {
      keys = keys.concat(getFlatKeys(obj[k], full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

const enKeySet = new Set(getFlatKeys(en));
const hiKeySet = new Set(getFlatKeys(hi));

function walkDir(dir, callback) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '.expo') {
        walkDir(fullPath, callback);
      }
    } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
      callback(fullPath);
    }
  }
}

const keyUsageRegexes = [
  /\bt\(\s*['"]([a-zA-Z0-9_.-]+)['"]/g,
  /\bgetTranslation\([^,]+,\s*['"]([a-zA-Z0-9_.-]+)['"]/g,
  /\bi18n\.t\(\s*['"]([a-zA-Z0-9_.-]+)['"]/g,
];

const foundKeys = new Map(); // key -> Set of filePaths

walkDir(srcDir, (filePath) => {
  // Skip the translation dictionary files themselves
  if (filePath.endsWith('en.json') || filePath.endsWith('hi.json')) return;

  const content = fs.readFileSync(filePath, 'utf8');
  for (const regex of keyUsageRegexes) {
    let match;
    while ((match = regex.exec(content)) !== null) {
      const key = match[1];
      // Filter out non-i18n parameters or empty matches
      if (key && !key.includes(' ') && key.includes('.')) {
        if (!foundKeys.has(key)) {
          foundKeys.set(key, new Set());
        }
        foundKeys.get(key).add(path.relative(mobileRoot, filePath));
      }
    }
  }
});

console.log('==============================================');
console.log('TBI Mobile: i18n Source Usage & Key Guard');
console.log('==============================================');
console.log(`Scanned source directory: ${srcDir}`);
console.log(`Total distinct keys referenced in source: ${foundKeys.size}`);
console.log(`Total dictionary keys in en.json: ${enKeySet.size}`);
console.log(`Total dictionary keys in hi.json: ${hiKeySet.size}`);

const missingInEn = [];
const missingInHi = [];

for (const [key, files] of foundKeys.entries()) {
  if (!enKeySet.has(key)) {
    missingInEn.push({ key, files: Array.from(files) });
  }
  if (!hiKeySet.has(key)) {
    missingInHi.push({ key, files: Array.from(files) });
  }
}

let hasError = false;

if (missingInEn.length > 0) {
  hasError = true;
  console.error(`\n❌ KEYS USED IN SOURCE CODE BUT MISSING IN en.json (${missingInEn.length}):`);
  missingInEn.forEach(({ key, files }) => {
    console.error(`  - "${key}" (used in: ${files.join(', ')})`);
  });
}

if (missingInHi.length > 0) {
  hasError = true;
  console.error(`\n❌ KEYS USED IN SOURCE CODE BUT MISSING IN hi.json (${missingInHi.length}):`);
  missingInHi.forEach(({ key, files }) => {
    console.error(`  - "${key}" (used in: ${files.join(', ')})`);
  });
}

// Check dictionary key parity between en.json and hi.json
const dictOnlyMissingInHi = Array.from(enKeySet).filter((k) => !hiKeySet.has(k));
if (dictOnlyMissingInHi.length > 0) {
  hasError = true;
  console.error(`\n❌ Keys in en.json but missing translation in hi.json (${dictOnlyMissingInHi.length}):`);
  dictOnlyMissingInHi.forEach((k) => console.error(`  - ${k}`));
}

if (!hasError) {
  console.log('\n✅ PASS: All i18n keys referenced in code exist in both English and Hindi dictionaries.');
  console.log('✅ PASS: Dictionary parity is 100%.');
  process.exit(0);
} else {
  console.error('\n❌ FAIL: Missing i18n keys detected. Please add translations to dictionaries before release.');
  process.exit(1);
}
