'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createContext } = require('../src/features/context');
const { executeRequest } = require('../src/features/executor');

/** Send one countdowns request the way the panel does. */
function send(context, values) {
    return executeRequest(context, 'countdowns', {
        path: '/api/countdowns',
        method: 'POST',
        values
    });
}

test('gingerbread countdown starts with every scenery effect on and saves the switches', async () => {
    const context = createContext({}).initialize();
    const added = await send(context, { add: { name: 'Gingerbread' } });
    assert.equal(added.payload.id, 'gingerbread');
    const read = await executeRequest(context, 'countdowns', {
        path: '/api/countdowns?id=gingerbread'
    });
    const fresh = read.payload.countdown;
    for (const k of ['fxSnow', 'fxLights', 'fxFire', 'fxShine', 'fxSparkles', 'fxUnicorns'])
        assert.equal(fresh[k], true, k + ' defaults to on');

    const saved = await send(context, {
        id: 'gingerbread',
        set: {
            fxSnow: false,
            fxFire: false,
            fxLights: 'no',
            scale: 140,
            y: 88,
            heading: 'STARTING IN'
        }
    });
    const c = saved.payload.countdown;
    assert.equal(c.fxSnow, false);
    assert.equal(c.fxFire, false);
    assert.equal(c.fxLights, true, 'non-boolean values are ignored');
    assert.equal(c.fxShine, true, 'untouched switches stay on');
    assert.deepEqual([c.scale, c.y, c.heading], [140, 88, 'STARTING IN']);
});

test('timer actions keep working on the gingerbread countdown', async () => {
    const context = createContext({}).initialize();
    await send(context, { add: { name: 'Gingerbread' } });
    const started = await send(context, { id: 'gingerbread', action: 'start', ms: 5 * 60000 });
    assert.equal(started.payload.countdown.status, 'running');
    const paused = await send(context, { id: 'gingerbread', action: 'pause' });
    assert.equal(paused.payload.countdown.status, 'paused');
    assert.ok(paused.payload.countdown.leftMs > 4 * 60000);
    const finished = await send(context, { id: 'gingerbread', action: 'finish' });
    assert.equal(finished.payload.countdown.status, 'done');
    const reset = await send(context, { id: 'gingerbread', action: 'reset' });
    assert.equal(reset.payload.countdown.status, 'idle');
});
