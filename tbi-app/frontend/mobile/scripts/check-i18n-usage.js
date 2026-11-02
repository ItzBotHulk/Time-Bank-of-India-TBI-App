#!/usr/bin/env node
const path = require('path');
// Delegate directly to root scripts/check-i18n-usage.js
require(path.resolve(__dirname, '../../../../scripts/check-i18n-usage.js'));
