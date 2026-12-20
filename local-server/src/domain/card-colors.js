'use strict';

// Number colour for tracker cards (Baby, 2026-12-20). Pure rules: no files, no network.

/** A colour is a 6-digit hex like #ffcc00 (any case); it is stored lower case. Anything else is null. */
function cleanColor(value) {
    return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value.trim())
        ? value.trim().toLowerCase()
        : null;
}

/** Saved colours keep only valid hex colours, keyed by card id. */
function cleanColors(raw) {
    const out = {};
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    for (const [id, value] of Object.entries(src)) {
        const color = cleanColor(value);
        if (/^[a-z0-9-]{1,60}$/.test(id) && color !== null) out[id] = color;
    }
    return out;
}

/** Her saved colour, else the card's own default colour, else none (the card's normal look). */
function colorFor(colors, id, defaultColor) {
    if (colors && colors[id] !== undefined) return colors[id];
    return cleanColor(defaultColor);
}

/** True for a dark colour (needs a light glow behind it to stay readable on dark art). */
function isDark(color) {
    const hex = cleanColor(color);
    if (hex === null) return false;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.55;
}

module.exports = { cleanColor, cleanColors, colorFor, isDark };
