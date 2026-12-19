'use strict';

const path = require('node:path');
const mConfig = require('./config');
const mStorage = require('./storage');
const mRules = require('./domain/card-goals');

// ---------------------------------------------------------------------------
// CARD GOALS (Baby, 2026-12-19) - a goal number shown next to a tracker's count ("237 / 1,000").
// The count stays in the cloud; the goal is a display setting, so it lives on this computer
// in data/card-goals.json and she changes it on the Tracker Command Center. Only cards that
// carry `goalDefault` in config/resource-trackers.json have a goal.
//   - GET /api/card-goals            -> { goals: { <card id>: number } } (every goal card)
//   - PUT /api/card-goals/<card id>  -> { goal: number }
// ---------------------------------------------------------------------------
const FILE = () => path.join(mConfig.DATA_DIR, 'card-goals.json');

function definitionsFile() {
    return require('../config/resource-trackers.json');
}

function saved() {
    return mRules.cleanGoals(mStorage.readJson(FILE(), {}));
}

/** The goal for one card, or null when the card has no goal. */
function goalFor(id, defaultGoal) {
    return mRules.goalFor(saved(), id, defaultGoal);
}

/** Every goal card with its current goal (saved number, else its default). */
function allGoals() {
    const goals = {};
    for (const card of definitionsFile().cards) {
        const goal = card.goalDefault === undefined ? null : goalFor(card.id, card.goalDefault);
        if (goal !== null) goals[card.id] = goal;
    }
    return goals;
}

/** Save a goal for a goal card. Returns { ok, goals } or { ok: false, status, error }. */
function setGoal(id, value) {
    if (!(id in allGoals())) return { ok: false, status: 404, error: 'That card has no goal.' };
    const goal = mRules.cleanGoal(value);
    if (goal === null)
        return {
            ok: false,
            status: 400,
            error: `The goal must be a whole number from 1 to ${mRules.MAX_GOAL}.`
        };
    mStorage.writeJson(FILE(), { ...saved(), [id]: goal });
    return { ok: true, goals: allGoals() };
}

module.exports = { goalFor, allGoals, setGoal };
