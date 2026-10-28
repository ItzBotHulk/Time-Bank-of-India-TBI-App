/**
 * Dev-only check script for i18n key completeness.
 * Verifies that all string keys in en.json exist in hi.json (and vice-versa).
 * Run: node scripts/check-i18n.js
 */

const fs = require('fs');
const path = require('path');

const enPath = path.join(__dirname, '../src/i18n/en.json');
const hiPath = path.join(__dirname, '../src/i18n/hi.json');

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

const enKeys = getFlatKeys(en);
const hiKeys = getFlatKeys(hi);
const hiSet = new Set(hiKeys);
const enSet = new Set(enKeys);

const missingInHi = enKeys.filter((k) => !hiSet.has(k));
const missingInEn = hiKeys.filter((k) => !enSet.has(k));

console.log('--- TBI i18n Key Verification ---');
console.log(`en.json keys count: ${enKeys.length}`);
console.log(`hi.json keys count: ${hiKeys.length}`);

let hasErrors = false;

if (missingInHi.length > 0) {
  hasErrors = true;
  console.error(`\n❌ Keys present in en.json but MISSING in hi.json (${missingInHi.length}):`);
  missingInHi.forEach((k) => console.error(`  - ${k}`));
}

if (missingInEn.length > 0) {
  hasErrors = true;
  console.warn(`\n⚠️ Keys present in hi.json but missing in en.json (${missingInEn.length}):`);
  missingInEn.forEach((k) => console.warn(`  - ${k}`));
}

if (!hasErrors) {
  console.log('\n✅ 100% i18n key parity! All keys in en.json are translated in hi.json.');
  process.exit(0);
} else {
  process.exit(1);
}
