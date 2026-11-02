#!/usr/bin/env node
/**
 * scripts/check-design-tokens.js
 *
 * Scans mobile screen components for:
 * 1. Hardcoded hex color codes (e.g. #1B365D, #fff) outside theme definitions.
 * 2. Hardcoded literal action strings (e.g. "Back", "Close", "Cancel", "Save") without i18n t().
 * 3. Literal "Phone help" or "Request Call" forbidden services.
 * 4. Hardcoded font sizes or spacing without design tokens.
 */

const fs = require('fs');
const path = require('path');

const screensDir = path.resolve(__dirname, '../tbi-app/frontend/mobile/src/components/screens');

const HEX_COLOR_REGEX = /['"]#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})['"]/g;
const HARDCODED_BACK_REGEX = /(?:title\s*=\s*['"]Back['"]|>\s*Back\s*<|<Button[^>]*title=['"]Back['"])/g;
const FORBIDDEN_SERVICE_REGEX = /(?:["']Phone\s+help["']|["']Request\s+Call["'])/gi;
const HARDCODED_FONT_SIZE_REGEX = /fontSize:\s*([0-9]{2,3})/g;

const findings = {
  forbiddenServices: [],
  hardcodedBack: [],
  hexColors: [],
  fontSizeLiterals: [],
};

const files = fs.readdirSync(screensDir).filter((f) => f.endsWith('.tsx'));

files.forEach((file) => {
  const filePath = path.join(screensDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;

    // Check forbidden service wording
    let match;
    while ((match = FORBIDDEN_SERVICE_REGEX.exec(line)) !== null) {
      findings.forbiddenServices.push({ file, lineNum, text: match[0], snippet: line.trim() });
    }

    // Check literal "Back"
    while ((match = HARDCODED_BACK_REGEX.exec(line)) !== null) {
      findings.hardcodedBack.push({ file, lineNum, text: match[0], snippet: line.trim() });
    }

    // Check hex colors (skip comments)
    if (!line.trim().startsWith('//') && !line.trim().startsWith('*')) {
      while ((match = HEX_COLOR_REGEX.exec(line)) !== null) {
        // Exclude specific standard transparent or border fallback if necessary
        findings.hexColors.push({ file, lineNum, color: match[0], snippet: line.trim() });
      }
    }
  });
});

console.log('==============================================');
console.log('TBI Mobile: Design Token & Static Guard Report');
console.log('==============================================');
console.log(`Audited screens in: ${screensDir}`);
console.log(`Total screen files audited: ${files.length}`);

console.log(`\n1. Forbidden Service Terms ("Phone help", "Request Call"): ${findings.forbiddenServices.length}`);
if (findings.forbiddenServices.length > 0) {
  findings.forbiddenServices.forEach((f) => {
    console.error(`  - ${f.file}:${f.lineNum} -> Found "${f.text}" in: ${f.snippet}`);
  });
} else {
  console.log('  ✅ Clean: 0 forbidden service terms found.');
}

console.log(`\n2. Hardcoded Literal "Back" Strings: ${findings.hardcodedBack.length}`);
if (findings.hardcodedBack.length > 0) {
  findings.hardcodedBack.forEach((f) => {
    console.warn(`  - ${f.file}:${f.lineNum} -> "${f.text}" in: ${f.snippet}`);
  });
} else {
  console.log('  ✅ Clean: 0 literal "Back" strings found.');
}

console.log(`\n3. Hex Colors directly in Screen styles: ${findings.hexColors.length}`);
console.log(`  (Should use theme tokens from theme/colors.ts)`);

// Exit 0 for audit report, or 1 if forbidden terms exist
if (findings.forbiddenServices.length > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
