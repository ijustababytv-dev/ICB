'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { SkillTracker } = require('../../bridge/skill-events');
const { formatEventLine } = require('../../bridge/bridge-core');

const line = (skill, level) =>
    `[2026.12.13-02.51.51:260][178]LogAccomplishmentsManager: Updated value of stat SkillLevelReached_${skill} to ${level} for E85B439D-E10E-4A37-B779-CCF731C636F9`;

test('each spellcrafting level-up becomes one inventory gain', () => {
    const tracker = new SkillTracker();
    const first = tracker.feed(line('Combat', 6));
    assert.equal(first.token, 'itemtype_skill_spellcrafting');
    assert.equal(first.amount, 1);
    assert.equal(tracker.feed(line('Combat', 7)).amount, 1);
    assert.match(formatEventLine(first), /Inventory gained: itemtype_skill_spellcrafting x1$/);
});

test('repeats, lower values and other skills are ignored', () => {
    const tracker = new SkillTracker();
    tracker.feed(line('Combat', 6));
    assert.equal(tracker.feed(line('Combat', 6)), null);
    assert.equal(tracker.feed(line('Combat', 5)), null);
    assert.equal(tracker.feed(line('Cooking', 1568)), null);
    assert.equal(
        tracker.feed('[2026.12.13-02.51.51:260][178]LogOther: SkillLevelReached_Combat to 9'),
        null
    );
});

test('a jump of several levels counts every level', () => {
    const tracker = new SkillTracker();
    tracker.feed(line('Combat', 3));
    assert.equal(tracker.feed(line('Combat', 5)).amount, 2);
});
