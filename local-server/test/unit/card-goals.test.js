'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanGoal, cleanGoals, goalFor, MAX_GOAL } = require('../../src/domain/card-goals');

test('goals are whole numbers from 1 to the maximum', () => {
    assert.equal(cleanGoal(1000), 1000);
    assert.equal(cleanGoal('2500'), 2500);
    assert.equal(cleanGoal(12.9), 12);
    assert.equal(cleanGoal(0), null);
    assert.equal(cleanGoal(-5), null);
    assert.equal(cleanGoal('abc'), null);
    assert.equal(cleanGoal(''), null);
    assert.equal(cleanGoal(MAX_GOAL + 1), null);
});

test('saved goals drop bad ids and bad numbers', () => {
    assert.deepEqual(cleanGoals({ essence: 500, 'bad id!': 3, other: 0, third: 'x' }), {
        essence: 500
    });
    assert.deepEqual(cleanGoals(null), {});
    assert.deepEqual(cleanGoals([1, 2]), {});
});

test('her saved goal wins over the default, and no default means no goal', () => {
    assert.equal(goalFor({ essence: 800 }, 'essence', 1000), 800);
    assert.equal(goalFor({}, 'essence', 1000), 1000);
    assert.equal(goalFor({}, 'essence', undefined), null);
    assert.equal(goalFor(undefined, 'essence', 50), 50);
});
