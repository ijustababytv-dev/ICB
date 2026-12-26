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

/** Any single-number card that counts up can have a goal (Baby, 2026-12-26). */
function canHaveGoal(id) {
    const card = definitionsFile().cards.find((c) => c.id === id);
    return Boolean(card && !card.slots && !card.secondary && card.mode === 'lifetime');
}

/** Every goal card with its current goal (saved number, else its default). */
function allGoals() {
    const goals = {};
    for (const card of definitionsFile().cards) {
        const goal = card.goalDefault === undefined ? null : goalFor(card.id, card.goalDefault);
        if (goal !== null) goals[card.id] = goal;
    }
    for (const [id, goal] of Object.entries(saved())) if (canHaveGoal(id)) goals[id] = goal;
    return goals;
}

/** Save a goal for a goal card. Returns { ok, goals } or { ok: false, status, error }. */
function setGoal(id, value) {
    if (!(id in allGoals()) && !canHaveGoal(id))
        return { ok: false, status: 404, error: 'That card has no goal.' };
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

/** Ids of every card that can take a goal (so the dashboard can offer the box). */
function eligibleIds() {
    return definitionsFile()
        .cards.filter((c) => canHaveGoal(c.id))
        .map((c) => c.id);
}

module.exports = { goalFor, allGoals, setGoal, canHaveGoal, eligibleIds };
