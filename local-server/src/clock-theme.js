'use strict';

const path = require('node:path');
const mConfig = require('./config');
const mStorage = require('./storage');
const mRules = require('./domain/clock-theme');

// ---------------------------------------------------------------------------
// CLOCK THEME OVERRIDE (Baby, 2026-12-20) - lets the Palia Clock use the Christmas look.
// Stored in data/clock-theme.json.
//   - GET /api/clock-theme   -> { theme: 'xmas' | '' }
//   - PUT /api/clock-theme   -> { theme: 'xmas' | '' }   (POST works too)
// ---------------------------------------------------------------------------
const FILE = () => path.join(mConfig.DATA_DIR, 'clock-theme.json');

function getTheme() {
    return mRules.cleanTheme((mStorage.readJson(FILE(), {}) || {}).theme);
}

function setTheme(value) {
    const theme = mRules.cleanTheme(value);
    mStorage.writeJson(FILE(), { theme });
    return { ok: true, theme };
}

module.exports = { getTheme, setTheme };
