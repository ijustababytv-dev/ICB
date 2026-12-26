'use strict';

const path = require('node:path');
const mConfig = require('./config');
const mStorage = require('./storage');
const mRules = require('./domain/card-text');

// ---------------------------------------------------------------------------
// CARD TEXT SIZE (Baby, 2026-12-20) - the number on an icon-over tracker can be made bigger
// or smaller. It is a display setting, so it lives on this computer in data/card-text.json
// and she changes it on the Tracker Command Center. Cards with `layout: "icon-over"` in
// config/resource-trackers.json get one; `textScaleDefault` is the starting percent.
//   - GET /api/card-text            -> { scales: { <card id>: percent } }
//   - PUT /api/card-text/<card id>  -> { scale: percent }
// ---------------------------------------------------------------------------
const FILE = () => path.join(mConfig.DATA_DIR, 'card-text.json');

function definitionsFile() {
    return require('../config/resource-trackers.json');
}

function saved() {
    return mRules.cleanScales(mStorage.readJson(FILE(), {}));
}

/** The text size percent for one card (100 when nothing is set). */
function scaleFor(id, defaultScale) {
    return mRules.scaleFor(saved(), id, defaultScale);
}

/** Every icon-over card with its current text size percent. */
function allScales() {
    const scales = {};
    for (const card of definitionsFile().cards) {
        if (!card.slots && !card.secondary)
            scales[card.id] = scaleFor(card.id, card.textScaleDefault);
    }
    return scales;
}

/** Save a text size for an icon-over card. Returns { ok, scales } or { ok: false, status, error }. */
function setScale(id, value) {
    if (!(id in allScales()))
        return { ok: false, status: 404, error: 'That card has no resizable text.' };
    const scale = mRules.cleanScale(value);
    if (scale === null)
        return {
            ok: false,
            status: 400,
            error: `The text size must be a percent from ${mRules.MIN_SCALE} to ${mRules.MAX_SCALE}.`
        };
    mStorage.writeJson(FILE(), { ...saved(), [id]: scale });
    return { ok: true, scales: allScales() };
}

module.exports = { scaleFor, allScales, setScale };
