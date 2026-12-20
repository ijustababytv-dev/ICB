'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { renderResourceCardPage } = require('../../src/views/resource');

const card = { id: 'gift', name: 'Gift', image: 'GIFT.png', count: 7 };

test('icon-under cards render a plain picture with the number beneath it', () => {
    const html = renderResourceCardPage({ ...card, layout: 'icon-under' }, new URLSearchParams());
    assert.match(html, /<img src="\/resource-art\/GIFT\.png"/);
    assert.match(html, /<div id="num" class="cc">7<\/div>/);
    assert.doesNotMatch(html, /id="box"/);
});

test('cards without a layout keep the framed art look', () => {
    const html = renderResourceCardPage(card, new URLSearchParams());
    assert.match(html, /id="box"/);
    assert.doesNotMatch(html, /id="num"/);
});

test('icon-over cards put the number on the picture and animate', () => {
    const html = renderResourceCardPage(
        { ...card, layout: 'icon-over', valueBox: { left: 20, top: 50, width: 60, height: 25 } },
        new URLSearchParams()
    );
    assert.match(html, /id="box"/);
    assert.match(html, /<span id="num">7<\/span>/);
    assert.match(html, /@keyframes float/);
});

test('icon-over motion can be switched off with anim=0', () => {
    const html = renderResourceCardPage(
        { ...card, layout: 'icon-over' },
        new URLSearchParams('anim=0')
    );
    assert.doesNotMatch(html, /animation:float/);
});

test('every look carries the colour class so a picked font colour reaches the stream', () => {
    for (const layout of [undefined, 'icon-under', 'icon-over']) {
        const html = renderResourceCardPage({ ...card, layout }, new URLSearchParams());
        assert.match(html, /class="cc"/);
        assert.match(html, /\/api\/card-colors/);
    }
});
