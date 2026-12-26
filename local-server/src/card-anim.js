'use strict';

const path = require('node:path');
const mConfig = require('./config');
const mStorage = require('./storage');
const mRules = require('./domain/card-anim');

// ---------------------------------------------------------------------------
// CARD ANIMATION (Baby, 2026-12-26) - every animated tracker card (layout "icon-over": the
// floating, glowing picture that pops when the number changes) can have its motion switched
// off on the Tracker Command Center. A display setting kept on this computer in
// data/card-anim.json; no choice = animation on.
//   - GET /api/card-anim            -> { anim: { <card id>: true|false } }
//   - PUT /api/card-anim/<card id>  -> { on: true|false }
// ---------------------------------------------------------------------------
const FILE = () => path.join(mConfig.DATA_DIR, 'card-anim.json');

function definitionsFile() {
    return require('../config/resource-trackers.json');
}

function saved() {
    return mRules.cleanFlags(mStorage.readJson(FILE(), {}));
}

/** Every animated card with its current on/off state. */
function allFlags() {
    const mine = saved();
    const anim = {};
    for (const card of definitionsFile().cards)
        if (card.layout === 'icon-over') anim[card.id] = mRules.flagFor(mine, card.id);
    return anim;
}

/** Save one card's switch. Returns { ok, anim } or { ok: false, status, error }. */
function setFlag(id, value) {
    if (!(id in allFlags()))
        return { ok: false, status: 404, error: 'That card has no animation to switch.' };
    const on = mRules.cleanFlag(value);
    if (on === null) return { ok: false, status: 400, error: 'Send on: true or on: false.' };
    mStorage.writeJson(FILE(), { ...saved(), [id]: on });
    return { ok: true, anim: allFlags() };
}

module.exports = { allFlags, setFlag };
