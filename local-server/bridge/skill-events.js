// bridge/skill-events.js
// Turns Palia's own skill-level stat lines into the same "Inventory gained" events the
// trackers already count (Baby, 2026-12-13). Palia writes one line per level-up, e.g.
//   [2026.12.13-02.51.51:260][178]LogAccomplishmentsManager: Updated value of stat
//   SkillLevelReached_Combat to 6 for <account id>
// "Combat" is the internal name of the Spellcrafting skill. The stat is one lower than the
// level shown in game (the first level-up, to level 2, logs 1), so the card is started at the
// on-screen level on the dashboard and then counts each level-up.
'use strict';

const SKILL_PATTERN =
    /^\[(\d{4}\.\d{2}\.\d{2}-\d{2}\.\d{2}\.\d{2}:\d{3})\]\[\s*\d+\]LogAccomplishmentsManager:\s*Updated value of stat SkillLevelReached_([A-Za-z]+) to (\d+)\b/;

// Only skills with a tracker are turned into events (Cooking and others level on every medal batch).
const SKILL_TOKENS = { Combat: 'itemtype_skill_spellcrafting' };

class SkillTracker {
    constructor() {
        this.last = new Map(); // skill -> highest level seen this session
    }

    /** Returns { token, amount, date } for a level-up of a tracked skill, otherwise null. */
    feed(line) {
        const m = SKILL_PATTERN.exec(line);
        if (!m) return null;
        const token = SKILL_TOKENS[m[2]];
        if (!token) return null;
        const level = parseInt(m[3], 10);
        const previous = this.last.get(m[2]);
        if (previous !== undefined && level <= previous) return null; // repeat, never a new level
        this.last.set(m[2], level);
        const amount = previous === undefined ? 1 : Math.min(level - previous, 10);
        return { token, amount, date: new Date() };
    }
}

module.exports = { SKILL_PATTERN, SKILL_TOKENS, SkillTracker };
