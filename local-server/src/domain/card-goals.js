'use strict';

// Goal numbers for tracker cards (Baby, 2026-12-19). Pure rules: no files, no network.
const MAX_GOAL = 99999999;

/** A goal is a whole number from 1 up; anything else is rejected (null). */
function cleanGoal(value) {
    const number = Math.trunc(Number(value));
    return Number.isFinite(number) && number >= 1 && number <= MAX_GOAL ? number : null;
}

/** Saved goals keep only valid whole numbers, keyed by card id. */
function cleanGoals(raw) {
    const out = {};
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    for (const [id, value] of Object.entries(src)) {
        const goal = cleanGoal(value);
        if (/^[a-z0-9-]{1,60}$/.test(id) && goal !== null) out[id] = goal;
    }
    return out;
}

/** The goal for a card: her saved number, else the card's default, else none. */
function goalFor(goals, id, defaultGoal) {
    if (goals && goals[id] !== undefined) return goals[id];
    const fallback = cleanGoal(defaultGoal);
    return fallback === null ? null : fallback;
}

module.exports = { MAX_GOAL, cleanGoal, cleanGoals, goalFor };
