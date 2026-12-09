'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { renderResourceCardPage } = require('../../src/views/resource');

const card = { id: 'gift', name: 'Gift', image: 'GIFT.png', count: 7 };

test('icon-under cards render a plain picture with the number beneath it', () => {
    const html = renderResourceCardPage({ ...card, layout: 'icon-under' }, new URLSearchParams());
    assert.match(html, /<img src="\/resource-art\/GIFT\.png"/);
    assert.match(html, /<div id="num">7<\/div>/);
    assert.doesNotMatch(html, /id="box"/);
});

test('cards without a layout keep the framed art look', () => {
    const html = renderResourceCardPage(card, new URLSearchParams());
    assert.match(html, /id="box"/);
    assert.doesNotMatch(html, /id="num"/);
});
