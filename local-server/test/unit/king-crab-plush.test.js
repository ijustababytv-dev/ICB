'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const definitions = require('../../config/resource-trackers.json');
const { gameFact } = require('../../src/domain/game-facts');
const { applyResourceEvent } = require('../../../cloud-server/src/domain/resource-rules');

// King Crab Plush counts every plush gained into the inventory, nothing else.
test('configured King Crab Plush counts inventory gains and ignores losses, lockbox and resyncs', () => {
    const definition = definitions.cards.find((card) => card.id === 'king-crab-plush');
    assert.equal(definition.layout, 'icon-under');
    assert.equal(definition.image, 'KING_CRAB_PLUSH_ICON.png');
    const card = { ...definition, count: 0 };
    const state = { cards: [card] };
    applyResourceEvent(state, gameFact('Inventory gained: itemtype_decor_plush_crab01_king x2'));
    assert.equal(card.count, 2);
    for (const line of [
        'Inventory lost: itemtype_decor_plush_crab01_king x1',
        'Primary gained: itemtype_decor_plush_crab01_king x9',
        'Lockbox gained: itemtype_decor_plush_crab01_king x5',
        'Inventory gained: itemtype_decor_plush_crab01_blue x4'
    ]) {
        applyResourceEvent(state, gameFact(line));
        assert.equal(card.count, 2, line);
    }
});
