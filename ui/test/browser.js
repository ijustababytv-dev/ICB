'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { operatorPages, verifyNavigation } = require('./navigation');
const { launchBrowser } = require('../../local-server/test/helpers/headless-browser');
const {
    verifySpriteTvPage,
    verifySignupPage
} = require('../../local-server/test/helpers/feature-browser');
const {
    port,
    temp,
    startServer,
    stopServer,
    waitForHealth,
    json
} = require('../../local-server/test/helpers/e2e-harness');

/** Validate moved scripts in a headless browser using temporary ICB state only. */
async function main() {
    let browser;
    try {
        startServer();
        await waitForHealth();
        browser = await launchBrowser();
        await require('../../local-server/test/helpers/feature-concurrency-browser').verifyConcurrentForms(
            browser,
            port
        );
        await require('../../local-server/test/helpers/feature-countdown-browser').verifyCountdownStart(
            browser,
            port
        );
        await require('./workspace').verifyWorkspace(browser, port, json);
        await require('./giveaway-upstream').verifyGiveawayUpstream(browser, port, json);
        const pages = [
            'cloud',
            'hub',
            'control',
            'fish-tacos',
            'giveaway-control',
            'giveaway-entrants',
            'unicorn-jar',
            'sprite-jar',
            'sprite-tv-control',
            'sprite-tv',
            'sashimi-signin-control',
            'sashimi-signin',
            'party-control',
            'beanburger-signup-control',
            'flowtree-signup-control',
            'aniimo-control',
            'Aniimo Tracker',
            'giveaway-report',
            'hunt-control',
            'sprites-control',
            'tradeup-board',
            'walkers',
            'ocean-fish-control',
            'gingerbread-control',
            'gingerbread-starting',
            'ocean-fish',
            'stream-frame-control',
            'stream-frame',
            'neon-chat-control',
            'neon-chat',
            'turn-line-control',
            'turn-line'
        ];
        const allPages = [...new Set([...pages, ...operatorPages()])];
        for (const name of allPages) {
            const page = await browser.newPage();
            await page.navigate(`http://127.0.0.1:${port}/${encodeURIComponent(name)}.html`);
            await page.evaluate('new Promise(function(resolve) { setTimeout(resolve, 1800); })');
            assert.deepEqual(page.errors, [], `${name}: JavaScript errors`);
            const codeFailures = page.failures.filter((url) => /\/(js|css|images)\//.test(url));
            assert.deepEqual(
                codeFailures,
                [],
                `${name}: missing code, styles, or extracted images`
            );
            await verifyNavigation(page, name);
            if (name === 'fish-tacos') {
                const card = await page.evaluate(`({
                    width:document.querySelector('#wrap img').naturalWidth,
                    height:document.querySelector('#wrap img').naturalHeight,
                    value:document.getElementById('n').textContent,
                    image:document.querySelector('#wrap img').getBoundingClientRect().toJSON(),
                    box:document.getElementById('box').getBoundingClientRect().toJSON()
                })`);
                assert.ok(card.width > 0 && card.height > 0, 'Fish Tacos artwork loaded');
                assert.equal(card.value, '100', 'Fish Tacos initial cloud count');
                assert.ok(card.box.x >= card.image.x && card.box.y >= card.image.y);
                assert.ok(
                    card.box.right <= card.image.right && card.box.bottom <= card.image.bottom
                );
                if (process.env.ICB_TEST_SCREENSHOTS)
                    await page.screenshot(
                        path.join(process.env.ICB_TEST_SCREENSHOTS, 'fish-tacos.png')
                    );
                const staticPage = await browser.newPage({ javascript: false });
                try {
                    await staticPage.navigate(`http://127.0.0.1:${port}/fish-tacos.html`);
                    await new Promise((resolve) => setTimeout(resolve, 500));
                    assert.equal(
                        await staticPage.evaluate(
                            'document.querySelector("#wrap img").naturalWidth > 0'
                        ),
                        true,
                        'Fish Tacos artwork renders with page JavaScript disabled'
                    );
                    if (process.env.ICB_TEST_SCREENSHOTS)
                        await staticPage.screenshot(
                            path.join(process.env.ICB_TEST_SCREENSHOTS, 'fish-tacos-nojs.png')
                        );
                } finally {
                    await staticPage.close();
                }
            }
            if (name === 'gingerbread-starting')
                await require('./gingerbread').verifyGingerbread(page, json);
            if (name === 'unicorn-jar') {
                const state = await page.evaluate(
                    '({ engine: !!window.ICBJar.engine, width: window.ICBJar.canvas.width, imageLoaded: window.ICBJar.UNI.complete && window.ICBJar.UNI.naturalWidth > 0 })'
                );
                assert.equal(state.engine, true);
                assert.equal(state.width, 1280);
                assert.equal(state.imageLoaded, true);
                const options = { method: 'POST', headers: { 'Content-Type': 'application/json' } };
                await json('/api/giveaway/event', {
                    ...options,
                    body: JSON.stringify({ type: 'chat', username: 'BrowserTestGuest' })
                });
                await json('/api/giveaway/state');
                await json('/api/giveaway/manual', {
                    ...options,
                    body: JSON.stringify({ username: 'BrowserTestGuest', amount: 5 })
                });
                await require('./giveaway-upstream').until(
                    () => page.evaluate('window.__jar.state().total === 5'),
                    'batched first-chat check-in reaches the jar'
                );
                assert.equal(await page.evaluate('window.__jar.state().total'), 5);
                // Batched chat may advance the revision after the earlier manual award.
                await json('/api/giveaway/state');
                const drawing = await json('/api/giveaway/draw-test', { ...options, body: '{}' });
                assert.equal(drawing.response.status, 200);
                await require('./giveaway-upstream').until(
                    () => page.evaluate('window.__jar.state().isTest === true'),
                    'confirmed drawing reaches the overlay'
                );
                assert.equal(await page.evaluate('window.__jar.state().isTest'), true);
                assert.deepEqual(
                    page.errors,
                    [],
                    'unicorn-jar: count updates and drawing animation'
                );
            }
            if (name === 'aniimo-control') {
                const editor = await page.evaluate(`(function () {
                    var entry = S.roster[0];
                    editA(entry.id);
                    var name = $('mName').value;
                    closeM();
                    openForm(entry.id, entry.variants[0]);
                    var visible = $('fmodal').className;
                    closeForm();
                    return { name: name, expected: entry.name, visible: visible };
                })()`);
                assert.equal(editor.name, editor.expected);
                assert.equal(editor.visible, 'modal on');
            }
            if (name === 'walkers') {
                const result = await json('/api/walkers/test', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: 'BrowserWalker', text: 'Test animation' })
                });
                assert.equal(result.response.status, 200);
                await page.evaluate(
                    'new Promise(function(resolve) { setTimeout(resolve, 1800); })'
                );
                assert.ok(
                    await page.evaluate(
                        "document.getElementById('stage').textContent.includes('BrowserWalker')"
                    )
                );
            }
            assert.deepEqual(page.errors, [], `${name}: interaction and animation errors`);
            if (name === 'sprite-tv' || name === 'sprite-tv-control')
                await verifySpriteTvPage(page, json, name === 'sprite-tv');
            if (name === 'sashimi-signin' || name === 'sashimi-signin-control')
                await verifySignupPage(page, json, name === 'sashimi-signin');
            assert.deepEqual(page.errors, [], `${name}: migrated feature interactions`);
            if (
                process.env.ICB_TEST_SCREENSHOTS &&
                [
                    'hub',
                    'cloud',
                    'control',
                    'giveaway-control',
                    'unicorn-jar',
                    'sprite-tv-control',
                    'sprite-tv',
                    'sashimi-signin-control'
                ].includes(name)
            ) {
                fs.mkdirSync(process.env.ICB_TEST_SCREENSHOTS, { recursive: true });
                await page.screenshot(path.join(process.env.ICB_TEST_SCREENSHOTS, name + '.png'));
            }
            await page.close();
        }
        console.log(
            `Headless browser checks passed: ${allPages.length} dashboards/overlays; no user desktop or browser session used.`
        );
    } finally {
        if (browser) await browser.close();
        await stopServer();
        fs.rmSync(temp, { recursive: true, force: true });
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
