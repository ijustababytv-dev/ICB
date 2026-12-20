'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanColor, cleanColors, colorFor, isDark } = require('../../src/domain/card-colors');

test('colours are 6-digit hex and stored lower case', () => {
    assert.equal(cleanColor('#FFCC00'), '#ffcc00');
    assert.equal(cleanColor(' #aabbcc '), '#aabbcc');
    assert.equal(cleanColor('#fc0'), null);
    assert.equal(cleanColor('red'), null);
    assert.equal(cleanColor(''), null);
    assert.equal(cleanColor(null), null);
    assert.equal(cleanColor('#ggg000'), null);
});

test('saved colours drop bad ids and bad values', () => {
    assert.deepEqual(cleanColors({ essence: '#FF0000', 'bad id!': '#000000', other: 'blue' }), {
        essence: '#ff0000'
    });
    assert.deepEqual(cleanColors(null), {});
    assert.deepEqual(cleanColors(['#ffffff']), {});
});

test('her saved colour wins over the card default, and no default means no colour', () => {
    assert.equal(colorFor({ essence: '#ff0000' }, 'essence', '#ffffff'), '#ff0000');
    assert.equal(colorFor({}, 'essence', '#4A1466'), '#4a1466');
    assert.equal(colorFor({}, 'essence', undefined), null);
});

test('dark colours are told apart from light ones', () => {
    assert.equal(isDark('#4a1466'), true);
    assert.equal(isDark('#000000'), true);
    assert.equal(isDark('#ffffff'), false);
    assert.equal(isDark('#ffcc00'), false);
    assert.equal(isDark('nonsense'), false);
});
