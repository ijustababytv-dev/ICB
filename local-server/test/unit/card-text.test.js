'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanScale, cleanScales, scaleFor } = require('../../src/domain/card-text');

test('text sizes are whole percents from 25 to 500', () => {
    assert.equal(cleanScale(150), 150);
    assert.equal(cleanScale('200'), 200);
    assert.equal(cleanScale(99.6), 100);
    assert.equal(cleanScale(24), null);
    assert.equal(cleanScale(501), null);
    assert.equal(cleanScale('abc'), null);
    assert.equal(cleanScale(''), null);
});

test('saved sizes drop bad ids and bad numbers', () => {
    assert.deepEqual(cleanScales({ essence: 180, 'bad id!': 150, other: 5, third: 'x' }), {
        essence: 180
    });
    assert.deepEqual(cleanScales(null), {});
    assert.deepEqual(cleanScales([1, 2]), {});
});

test('her saved size wins over the default, and no default means 100', () => {
    assert.equal(scaleFor({ essence: 220 }, 'essence', 150), 220);
    assert.equal(scaleFor({}, 'essence', 150), 150);
    assert.equal(scaleFor({}, 'essence', undefined), 100);
    assert.equal(scaleFor(undefined, 'essence', 9999), 100);
});
