'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanFlags, flagFor, cleanFlag } = require('../../src/domain/card-anim');

test('animation switches accept true/false and on/off only', () => {
    assert.equal(cleanFlag(true), true);
    assert.equal(cleanFlag('off'), false);
    assert.equal(cleanFlag('yes'), null);
    assert.equal(cleanFlag(undefined), null);
});

test('saved switches drop bad ids and non-boolean values', () => {
    assert.deepEqual(cleanFlags({ essence: false, 'bad id!': true, other: 'x' }), {
        essence: false
    });
    assert.deepEqual(cleanFlags(null), {});
});

test('animation is on unless that card was switched off', () => {
    assert.equal(flagFor({}, 'essence'), true);
    assert.equal(flagFor({ essence: false }, 'essence'), false);
    assert.equal(flagFor({ essence: true }, 'essence'), true);
});
