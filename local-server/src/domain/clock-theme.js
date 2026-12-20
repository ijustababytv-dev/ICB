'use strict';

// Palia Clock Christmas theme (Baby, 2026-12-20). Pure rules: no files.
// The cloud only knows the original themes, so Xmas is a local override kept on this computer.
const LOCAL_THEMES = ['xmas'];

/** 'xmas' when that is picked, otherwise '' (no override: the cloud theme is used). */
function cleanTheme(value) {
    const text = String(value == null ? '' : value)
        .trim()
        .toLowerCase();
    return LOCAL_THEMES.includes(text) ? text : '';
}

module.exports = { LOCAL_THEMES, cleanTheme };
