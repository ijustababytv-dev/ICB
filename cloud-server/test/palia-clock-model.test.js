'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const createModel = require('../src/features/models/palia-clock');

/** A tiny fake of the feature context: a movable clock, in-memory storage and captured replies. */
function setup(alarms) {
    const clock = { t: Date.parse('2026-10-31T10:14:00Z') };
    const store = { 'paliaclock.json': alarms ? { alarms } : null };
    const FakeDate = class extends Date {
        static now() {
            return clock.t;
        }
    };
    const exports = {};
    createModel(
        {
            Date: FakeDate,
            Math,
            logger: console,
            config: { DATA_DIR: '/data' },
            storage: {
                readJson: (file, fallback) => store[file.split(/[\\/]/).pop()] || fallback,
                writeJson: (file, value) => {
                    store[file.split(/[\\/]/).pop()] = JSON.parse(JSON.stringify(value));
                }
            },
            events: { broadcast() {} },
            response: { sendJson: (res, code, body) => ((res.out = { code, body }), res.out) },
            body: { readBody: async (req) => req.body },
            runtime: { register() {} },
            now: clock.t
        },
        exports
    );
    const call = async (method, body, query = '') => {
        const res = {};
        await exports.handlePaliaClockApi(
            { url: '/api/paliaclock' + query, body },
            res,
            '/api/paliaclock',
            method
        );
        return res.out.body;
    };
    return { clock, exports, get: (q) => call('GET', undefined, q), post: (b) => call('POST', b) };
}

const alarm = (id, extra) => ({ id, time: '06:00', label: id, icon: '⏰', on: true, ...extra });

test('two alarms at the same time both ring, with their own colour, sound and pop-up', async () => {
    const t = setup([
        alarm('a', { color: '#ff0000', sound: 'bell' }),
        alarm('b', { popup: 'big', bannerSec: 20 })
    ]);
    t.exports.checkAlarms();
    t.clock.t = Date.parse('2026-10-31T10:15:01Z');
    t.exports.checkAlarms();
    const events = (await t.get('?since=0')).events;
    assert.deepEqual(events.map((e) => e.label).sort(), ['a', 'b']);
    const a = events.find((e) => e.label === 'a');
    assert.equal(a.color, '#ff0000');
    assert.equal(a.sound, 'bell');
    assert.equal(events.find((e) => e.label === 'b').popup, 'big');
    t.clock.t += 1000;
    t.exports.checkAlarms();
    assert.equal((await t.get('?since=0')).events.length, 2);
});

test('an alarm limited to other weekdays stays quiet', async () => {
    const t = setup([alarm('mon', { weekdays: [1] })]); // 2026-10-31 is a Saturday
    t.exports.checkAlarms();
    t.clock.t = Date.parse('2026-10-31T10:15:01Z');
    t.exports.checkAlarms();
    assert.equal((await t.get('?since=0')).events.length, 0);
});

test('the clock sends each alarm its next ring time and what is ringing now', async () => {
    const t = setup([alarm('a')]);
    const first = await t.get('?since=0');
    assert.equal(first.alarms[0].nextAt, Date.parse('2026-10-31T10:15:00Z'));
    assert.equal(first.ringing, null);
    t.exports.checkAlarms();
    t.clock.t = Date.parse('2026-10-31T10:15:01Z');
    t.exports.checkAlarms();
    assert.equal((await t.get('?since=0')).ringing.label, 'a');
});

test('snooze rings the same alarm again later and hides the current one', async () => {
    const t = setup([alarm('wake', { color: '#00ff00', popup: 'big' })]);
    t.exports.checkAlarms();
    t.clock.t = Date.parse('2026-10-31T10:15:01Z');
    t.exports.checkAlarms();
    await t.post({ snooze: { minutes: 5 } });
    const state = await t.get('?since=0');
    assert.equal(state.ringing, null);
    assert.ok(state.events.some((e) => e.kind === 'dismiss'));
    const snoozed = state.alarms.find((a) => a.id !== 'wake');
    assert.equal(snoozed.label, 'wake');
    assert.equal(snoozed.repeat, 'once');
    assert.equal(snoozed.color, '#00ff00');
    assert.equal(snoozed.nextAt, t.clock.t + 5 * 60000);
    t.clock.t = snoozed.nextAt + 500;
    t.exports.checkAlarms();
    const rings = (await t.get('?since=0')).events.filter((e) => e.kind === 'ring');
    assert.equal(rings.length, 1);
    assert.equal(rings[0].at, snoozed.nextAt);
    assert.equal(rings[0].popup, 'big');
});

test('dismiss clears the ringing alarm, and a one-time alarm is removed after it rings', async () => {
    const t = setup([alarm('x')]);
    await t.post({ addAlarm: { time: '06:30', label: 'once', repeat: 'once' } });
    t.exports.checkAlarms();
    t.clock.t = Date.parse('2026-10-31T10:15:01Z');
    t.exports.checkAlarms();
    await t.post({ dismiss: true });
    assert.equal((await t.get('?since=0')).ringing, null);
    t.clock.t = Date.parse('2026-10-31T10:30:00Z');
    t.exports.checkAlarms();
    t.clock.t += 20000;
    t.exports.checkAlarms();
    assert.deepEqual(
        (await t.get('?since=0')).alarms.map((a) => a.label),
        ['x']
    );
});

test('hundreds of alarms are accepted, and the streamer timezone is stored', async () => {
    const t = setup([]);
    const many = Array.from({ length: 300 }, (_, i) => alarm('m' + i));
    await t.post({ alarms: many, set: { tz: 'America/Chicago' } });
    const state = await t.get('');
    assert.equal(state.alarms.length, 300);
    assert.equal(state.look.tz, 'America/Chicago');
    await t.post({ set: { tz: 'Mars/Base' } });
    assert.equal((await t.get('')).look.tz, '');
});

test('the Test button sends a ring with the alarm look', async () => {
    const t = setup([]);
    await t.post({ test: { label: 'Try', color: '#123456', popup: 'big', sound: 'beep' } });
    const e = (await t.get('?since=0')).events[0];
    assert.equal(e.label, 'Try');
    assert.equal(e.color, '#123456');
    assert.equal(e.popup, 'big');
    assert.equal(e.sound, 'beep');
});

test('a "stay on stream" alarm is held until it is dismissed or snoozed, even after it would expire', async () => {
    const t = setup([alarm('stay', { sticky: true }), alarm('quick', { time: '06:30' })]);
    t.exports.checkAlarms();
    t.clock.t = Date.parse('2026-10-31T10:15:01Z');
    t.exports.checkAlarms();
    t.clock.t += 60000; // far past the normal banner time
    t.exports.checkAlarms();
    let state = await t.get('?since=0');
    assert.deepEqual(
        state.held.map((e) => e.label),
        ['stay']
    );
    assert.equal(state.ringing, null);
    t.clock.t = Date.parse('2026-10-31T10:30:01Z'); // the 06:30 alarm rings and expires normally
    t.exports.checkAlarms();
    state = await t.get('?since=0');
    assert.equal(state.held.length, 1);
    await t.post({ dismiss: { id: state.held[0].id } });
    assert.equal((await t.get('?since=0')).held.length, 0);
});

test('snoozing a held alarm releases it and rings it again later, still held', async () => {
    const t = setup([alarm('stay', { sticky: true })]);
    t.exports.checkAlarms();
    t.clock.t = Date.parse('2026-10-31T10:15:01Z');
    t.exports.checkAlarms();
    const id = (await t.get('')).held[0].id;
    await t.post({ snooze: { minutes: 5, id } });
    let state = await t.get('');
    assert.equal(state.held.length, 0);
    const again = state.alarms.find((a) => a.id !== 'stay');
    assert.equal(again.sticky, true);
    t.clock.t = again.nextAt + 500;
    t.exports.checkAlarms();
    state = await t.get('');
    assert.equal(state.held.length, 1);
    await t.post({ dismiss: true });
    assert.equal((await t.get('')).held.length, 0);
});

test('the clock tells the stream which alarms are listed, and the list size is kept in range', async () => {
    const t = setup([alarm('daily'), alarm('listed', { listed: true })]);
    await t.post({ inHours: { hours: 1, label: 'Timer' } });
    const state = await t.get('');
    assert.deepEqual(
        state.alarms.filter((a) => a.listed).map((a) => a.label),
        ['listed', 'Timer']
    );
    await t.post({ set: { look: { alarmCount: 99, showAlarms: false } } });
    const look = (await t.get('')).look;
    assert.equal(look.alarmCount, 10);
    assert.equal(look.showAlarms, false);
});
