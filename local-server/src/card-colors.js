'use strict';

const path = require('node:path');
const mConfig = require('./config');
const mStorage = require('./storage');
const mRules = require('./domain/card-colors');

// ---------------------------------------------------------------------------
// CARD NUMBER COLOUR (Baby, 2026-12-20) - every tracker card can have its number (and goal)
// in a colour she picks on the Tracker Command Center. A display setting, so it lives on this
// computer in data/card-colors.json; no choice = the card's own look.
//   - GET    /api/card-colors            -> { colors: { <id>: hex }, defaults: { <id>: hex } }
//   - PUT    /api/card-colors/<card id>  -> { color: "#rrggbb" }, or { color: null } to reset
// `colors` is what is shown now (her pick, else the card's valueColor, else white);
// `defaults` is what Reset goes back to.
// ---------------------------------------------------------------------------
const FILE = () => path.join(mConfig.DATA_DIR, 'card-colors.json');

function definitionsFile() {
    return require('../config/resource-trackers.json');
}

function saved() {
    return mRules.cleanColors(mStorage.readJson(FILE(), {}));
}

/** The colour to paint for one card, or null to keep the card's normal look. */
function colorFor(id, defaultColor) {
    return mRules.colorFor(saved(), id, defaultColor);
}

/** What the dashboard and the overlays show: current and default colour for every card. */
function allColors() {
    const colors = {};
    const defaults = {};
    const mine = saved();
    for (const card of definitionsFile().cards) {
        const base = mRules.cleanColor(card.valueColor) || '#ffffff';
        defaults[card.id] = base;
        colors[card.id] = mine[card.id] || base;
    }
    return { colors, defaults };
}

/** Save (or clear, with null) a card's colour. Returns { ok, ...allColors } or { ok: false, status, error }. */
function setColor(id, value) {
    if (!(id in allColors().defaults))
        return { ok: false, status: 404, error: 'That card does not exist.' };
    const next = saved();
    if (value === null || value === undefined || value === '') delete next[id];
    else {
        const color = mRules.cleanColor(value);
        if (color === null) return { ok: false, status: 400, error: 'Pick a colour like #ffcc00.' };
        next[id] = color;
    }
    mStorage.writeJson(FILE(), next);
    return { ok: true, ...allColors() };
}

module.exports = { colorFor, allColors, setColor };
