'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const palia = require('../src/domain/palia-time');

const DAY = 3600000;
const alarm = (extra) => palia.pcCleanAlarm({ time: '06:00', id: 'x', ...extra }, 0);

test('old alarms keep working and new options get safe defaults', () => {
    const old = alarm({ once: true, label: ' Hi ', color: 'nope', sound: 'siren', every: 99 });
    assert.equal(old.repeat, 'once');
    assert.equal(old.once, true);
    assert.equal(old.label, 'Hi');
    assert.equal(old.color, '');
    assert.equal(old.sound, '');
    assert.equal(old.every, 24);
    assert.equal(old.popup, 'banner');
    assert.equal(old.bannerSec, 0);
    assert.deepEqual(old.weekdays, []);
    const daily = alarm({});
    assert.equal(daily.repeat, 'daily');
    assert.equal(daily.once, false);
});

test('colour, sound, pop-up, banner length and weekdays are kept when valid', () => {
    const a = alarm({
        color: '#FFAA00',
        sound: 'bell',
        popup: 'big',
        bannerSec: 500,
        weekdays: [3, 1, 1, 9, 'x']
    });
    assert.equal(a.color, '#ffaa00');
    assert.equal(a.sound, 'bell');
    assert.equal(a.popup, 'big');
    assert.equal(a.bannerSec, 60);
    assert.deepEqual(a.weekdays, [1, 3]);
});

test('a daily alarm rings every Palia day (every real hour)', () => {
    const from = Date.parse('2026-10-31T10:14:59Z');
    const first = palia.pcNextAt(alarm({}), from, '');
    assert.equal(first, Date.parse('2026-10-31T10:15:00Z'));
    assert.equal(palia.pcNextAt(alarm({}), first, ''), first + DAY);
});

test('"every N Palia days" skips days and follows its anchor', () => {
    const from = Date.parse('2026-10-31T10:14:59Z');
    const anchor = Math.floor(Date.parse('2026-10-31T10:00:00Z') / DAY);
    const a = alarm({ repeat: 'every', every: 3, anchor });
    const first = palia.pcNextAt(a, from, '');
    assert.equal(first, Date.parse('2026-10-31T10:15:00Z'));
    assert.equal(palia.pcNextAt(a, first, ''), Date.parse('2026-10-31T13:15:00Z'));
    assert.equal(palia.pcOccurs(a, Date.parse('2026-10-31T11:15:00Z'), ''), false);
});

test('weekday limits use the streamer timezone', () => {
    // 2026-11-01 02:15 UTC is still Saturday 20:15 in Chicago (Sunday = 0, Saturday = 6)
    const ms = Date.parse('2026-11-01T02:15:00Z');
    assert.equal(palia.pcOccurs(alarm({ weekdays: [6] }), ms, 'America/Chicago'), true);
    assert.equal(palia.pcOccurs(alarm({ weekdays: [0] }), ms, 'America/Chicago'), false);
    assert.equal(palia.pcOccurs(alarm({ weekdays: [0] }), ms, ''), true);
});

test('a weekday alarm looks ahead to the right day, and a one-time alarm uses its moment', () => {
    const from = Date.parse('2026-10-31T10:14:59Z'); // Saturday
    const next = palia.pcNextAt(alarm({ weekdays: [1] }), from, '');
    assert.equal(new Date(next).getUTCDay(), 1);
    const at = from + 600000;
    assert.equal(palia.pcNextAt(alarm({ repeat: 'once', until: at }), from, ''), at);
    assert.equal(palia.pcNextAt(alarm({ repeat: 'once', until: from - 1 }), from, ''), 0);
});

test('the Palia clock reading is formatted for a real moment', () => {
    assert.equal(palia.pcTimeAt(Date.parse('2026-10-31T10:15:00Z')), '06:00');
    assert.equal(palia.pcTimeAt(Date.parse('2026-10-31T10:00:00Z')), '00:00');
});

test('timezone names are checked', () => {
    assert.equal(palia.pcCleanTz('America/Chicago'), 'America/Chicago');
    assert.equal(palia.pcCleanTz('Mars/Base'), '');
    assert.equal(palia.pcCleanTz(5), '');
});

test('one-time alarms are listed on stream by default; repeating ones only when asked', () => {
    assert.equal(alarm({ repeat: 'once' }).listed, true);
    assert.equal(alarm({}).listed, false);
    assert.equal(alarm({ listed: true }).listed, true);
    assert.equal(alarm({ repeat: 'once', listed: false }).listed, false);
});
