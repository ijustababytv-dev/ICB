'use strict';

// Number text size for icon-over tracker cards (Baby, 2026-12-20). Pure rules: no files.
const MIN_SCALE = 25;
const MAX_SCALE = 500;
const DEFAULT_SCALE = 100;

/** A text size is a whole percent from 25 to 500; anything else is rejected (null). */
function cleanScale(value) {
    const number = Math.round(Number(value));
    return Number.isFinite(number) && number >= MIN_SCALE && number <= MAX_SCALE ? number : null;
}

/** Saved sizes keep only valid whole percents, keyed by card id. */
function cleanScales(raw) {
    const out = {};
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    for (const [id, value] of Object.entries(src)) {
        const scale = cleanScale(value);
        if (/^[a-z0-9-]{1,60}$/.test(id) && scale !== null) out[id] = scale;
    }
    return out;
}

/** The size for a card: her saved percent, else the card's default, else 100. */
function scaleFor(scales, id, defaultScale) {
    if (scales && scales[id] !== undefined) return scales[id];
    const fallback = cleanScale(defaultScale);
    return fallback === null ? DEFAULT_SCALE : fallback;
}

module.exports = { MIN_SCALE, MAX_SCALE, DEFAULT_SCALE, cleanScale, cleanScales, scaleFor };
