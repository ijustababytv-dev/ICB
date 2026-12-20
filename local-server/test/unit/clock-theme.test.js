'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanTheme } = require('../../src/domain/clock-theme');

test('only the Christmas theme is a local override', () => {
    assert.equal(cleanTheme('xmas'), 'xmas');
    assert.equal(cleanTheme(' XMAS '), 'xmas');
    assert.equal(cleanTheme('night'), '');
    assert.equal(cleanTheme(''), '');
    assert.equal(cleanTheme(null), '');
});
