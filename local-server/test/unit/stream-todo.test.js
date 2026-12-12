'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const todo = require('../../src/domain/stream-todo');

function run(state, text) {
    return todo.applyCommand(state, todo.parseCommand(text));
}

test('add, complete, undo and remove by number', () => {
    const s = todo.newList(1, 'A');
    assert.ok(run(s, '!todo add Water crops').ok);
    assert.ok(run(s, '!todo add Cook pie').ok);
    assert.ok(run(s, '!todo 1 done').ok);
    assert.equal(s.items[0].done, true);
    assert.ok(run(s, '!todo 1 undo').ok);
    assert.equal(s.items[0].done, false);
    assert.ok(run(s, '!todo done 1 2').ok);
    assert.deepEqual(
        s.items.map((i) => i.done),
        [true, true]
    );
    assert.ok(run(s, '!todo 1 remove').ok);
    assert.equal(s.items.length, 1);
    assert.equal(s.items[0].text, 'Cook pie');
});

test('bad numbers and empty text are rejected without changing the list', () => {
    const s = todo.newList(1, 'A');
    todo.addItem(s, 'One');
    assert.equal(run(s, '!todo 5 done').ok, false);
    assert.equal(run(s, '!todo add   ').ok, false);
    assert.equal(run(s, '!todo 0 done').ok, false);
    assert.equal(s.items.length, 1);
    assert.equal(s.items[0].done, false);
});

test('edit, clear done, clear all and removing several numbers', () => {
    const s = todo.newList(1, 'A');
    ['a', 'b', 'c', 'd'].forEach((t) => todo.addItem(s, t));
    assert.ok(run(s, '!todo edit 2 bee').ok);
    assert.equal(s.items[1].text, 'bee');
    run(s, '!todo 1 done');
    run(s, '!todo clear done');
    assert.equal(s.items.length, 3);
    assert.ok(run(s, '!todo remove 1 3').ok);
    assert.deepEqual(
        s.items.map((i) => i.text),
        ['c']
    );
    run(s, '!todo clear all');
    assert.equal(s.items.length, 0);
});

test('parseCommand ignores other chat and understands help/unknown', () => {
    assert.equal(todo.parseCommand('hello !todo 1 done'), null);
    assert.equal(todo.parseCommand('!todolist'), null);
    assert.equal(todo.parseCommand('!todo').action, 'help');
    assert.equal(todo.parseCommand('!todo banana').action, 'unknown');
    assert.equal(todo.parseCommand('!TODO 2 Done').action, 'done');
});

test('list is capped and text is trimmed', () => {
    const s = todo.newList(1, 'A');
    for (let i = 0; i < todo.MAX_ITEMS; i += 1) todo.addItem(s, 'x' + i);
    assert.equal(todo.addItem(s, 'one more').ok, false);
    const t = todo.newList(1, 'A');
    todo.addItem(t, 'y'.repeat(300));
    assert.equal(t.items[0].text.length, 100);
});

test('only the streamer is accepted', () => {
    assert.equal(todo.isStreamer('IJustABabyTV', {}, 'ijustababytv'), true);
    assert.equal(todo.isStreamer('viewer', { badges: ['broadcaster'] }, 'x'), true);
    assert.equal(todo.isStreamer('viewer', { badges: [{ id: 'moderator' }] }, 'x'), false);
    assert.equal(todo.isStreamer('viewer', {}, ''), false);
});

test('move and settings clamp', () => {
    const s = todo.newList(1, 'A');
    todo.addItem(s, 'a');
    todo.addItem(s, 'b');
    assert.ok(todo.moveItem(s, 2, -1).ok);
    assert.equal(s.items[0].text, 'b');
    assert.equal(todo.moveItem(s, 1, -1).ok, false);
    const c = todo.cleanSettings({ textSize: 500, panelOpacity: 9, textColor: 'red' }, s.settings);
    assert.equal(c.textSize, 72);
    assert.equal(c.panelOpacity, 1);
    assert.equal(c.textColor, '#ffffff');
});

test('theme must be a known theme, otherwise the current one is kept', () => {
    const base = todo.newList(1, 'A').settings;
    assert.equal(base.theme, 'custom');
    assert.equal(todo.cleanSettings({ theme: 'candy-cane' }, base).theme, 'candy-cane');
    assert.equal(todo.cleanSettings({ theme: 'nope' }, base).theme, 'custom');
    const kept = todo.cleanSettings({ theme: 'nope' }, { ...base, theme: 'neon' });
    assert.equal(kept.theme, 'neon');
    assert.equal(todo.cleanSettings({ title: 'x' }, { ...base, theme: 'bad' }).theme, 'custom');
    assert.equal(todo.THEMES.length, 10);
});

test('!todo2 targets list 2, !todo list 2 switches, bad list is ignored', () => {
    assert.equal(todo.parseCommand('!todo2 add x').list, 2);
    assert.equal(todo.parseCommand('!todo add x').list, undefined);
    assert.deepEqual(todo.parseCommand('!todo list 2'), { action: 'switch', list: 2 });
    const state = todo.defaults();
    assert.equal(state.lists.length, 2);
    assert.equal(todo.findList(state, 2).id, 2);
    assert.equal(todo.findList(state, 9), null);
});

test('lists are independent, can be added up to the limit and removed down to one', () => {
    const state = todo.defaults();
    todo.addItem(todo.findList(state, 1), 'one');
    assert.equal(todo.findList(state, 2).items.length, 0);
    assert.ok(todo.addList(state).ok);
    assert.ok(todo.addList(state).ok);
    assert.equal(todo.addList(state).ok, false);
    assert.equal(state.lists.length, todo.MAX_LISTS);
    state.active = 4;
    assert.ok(todo.removeList(state, 4).ok);
    assert.equal(state.active, 1);
    while (state.lists.length > 1) todo.removeList(state, state.lists[0].id);
    assert.equal(todo.removeList(state, state.lists[0].id).ok, false);
});

test('an older single-list save moves into list 1 with its items and chat settings', () => {
    const old = {
        settings: { title: 'OLD', theme: 'neon', chatOn: false, streamerName: 'Baby' },
        items: [{ id: 3, text: 'keep me', done: true }],
        nextId: 4
    };
    const state = todo.migrate(old);
    assert.equal(state.lists[0].settings.title, 'OLD');
    assert.equal(state.lists[0].settings.theme, 'neon');
    assert.equal(state.lists[0].items[0].text, 'keep me');
    assert.equal(state.lists[0].nextId, 4);
    assert.equal(state.chatOn, false);
    assert.equal(state.streamerName, 'baby');
    assert.equal(todo.migrate(null).lists.length, 2);
    assert.equal(todo.migrate({ lists: [], active: 7 }).active, 1);
});

test('global settings change chat and the active list only', () => {
    const state = todo.defaults();
    todo.cleanGlobal({ chatOn: false, streamerName: 'Me Too!', active: 2 }, state);
    assert.equal(state.chatOn, false);
    assert.equal(state.streamerName, 'metoo');
    assert.equal(state.active, 2);
    todo.cleanGlobal({ active: 99 }, state);
    assert.equal(state.active, 2);
});
