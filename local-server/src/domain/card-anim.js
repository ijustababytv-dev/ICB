'use strict';

// Animation on/off for animated tracker cards (Baby, 2026-12-26). Pure rules: no files.

/** Saved switches keep only valid card ids with a true/false value. */
function cleanFlags(raw) {
    const out = {};
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    for (const [id, value] of Object.entries(src))
        if (/^[a-z0-9-]{1,60}$/.test(id) && typeof value === 'boolean') out[id] = value;
    return out;
}

/** Animation is on unless she switched that card off. */
function flagFor(flags, id) {
    return !flags || flags[id] !== false;
}

/** Accept true/false (or the words on/off) from the dashboard; anything else is rejected (null). */
function cleanFlag(value) {
    if (value === true || value === 'on') return true;
    if (value === false || value === 'off') return false;
    return null;
}

module.exports = { cleanFlags, flagFor, cleanFlag };
