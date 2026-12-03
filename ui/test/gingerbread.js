'use strict';
const assert = require('node:assert/strict');

/** The Gingerbread panel makes the countdown on first open; the overlay must show and follow it. */
async function verifyGingerbread(page, json) {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const read = () =>
        page.evaluate(`(function () {
            var plaque = document.getElementById('plaque'), base = document.getElementById('base');
            if (!plaque || !base) return { shown: false, label: '', time: '', art: 0 };
            return {
                shown: !plaque.classList.contains('off'),
                label: document.getElementById('label').textContent,
                time: document.getElementById('time').textContent,
                art: base.naturalWidth
            };
        })()`);

    const until = async (done, tries) => {
        let view = await read();
        for (let attempt = 0; attempt < tries && !done(view); attempt++) {
            await wait(200);
            view = await read();
        }
        return view;
    };

    const exists = () =>
        json('/api/countdowns?id=gingerbread').then(
            (r) => !!(r.payload && r.payload.ok),
            () => false
        );

    // read first so the write carries the latest revision
    const post = async (body) => {
        await json('/api/countdowns?id=gingerbread');
        const r = await json('/api/countdowns', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        assert.equal(r.payload.ok, true, 'countdown ' + (body.action || 'write') + ' accepted');
        return r;
    };

    const origin = await page.evaluate('location.origin');
    await page.navigate(origin + '/gingerbread-control.html');
    let made = await exists();
    for (let attempt = 0; attempt < 40 && !made; attempt++) {
        await wait(250);
        made = await exists();
    }
    assert.ok(made, 'the Gingerbread panel creates the gingerbread countdown on first open');
    await page.navigate(origin + '/gingerbread-starting.html');

    let view = await until((v) => v.shown && v.time === '0:00', 40);
    assert.ok(view.art > 0, 'Gingerbread artwork loaded from /assets/gingerbread/');
    assert.deepEqual([view.shown, view.label, view.time], [true, 'STARTING IN', '0:00']);

    await post({ id: 'gingerbread', action: 'start', ms: 3 * 60000 });
    view = await until((v) => /^[23]:\d\d$/.test(v.time), 30);
    assert.match(view.time, /^[23]:\d\d$/, 'cookie follows a started timer');

    await post({ id: 'gingerbread', action: 'finish' });
    view = await until((v) => v.time === 'Going live!', 30);
    assert.deepEqual([view.label, view.time], ['GET COZY', 'Going live!']);
    await post({ id: 'gingerbread', action: 'reset' });
}

module.exports = { verifyGingerbread };
