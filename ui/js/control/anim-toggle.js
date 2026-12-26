/** Animation on/off for the animated (icon-over) tracker cards. */
let RTANIM = {};

async function rtAnimLoad() {
    try {
        const r = await fetch('/api/card-anim');
        const d = await r.json();
        if (d && d.ok) RTANIM = d.anim || {};
    } catch (e) {
        /* keep the last switches */
    }
}

/** Animation row for a card, or nothing when the card does not move. */
function rtAnimMarkup(c) {
    const on = RTANIM[c.id];
    if (on === undefined) return '';
    const id = phEsc(c.id);
    return `<div class="correct">
        <span class="muted">Animation is ${on ? 'ON' : 'OFF'}</span>
        <button class="secondary" data-rtanim="${id}" data-on="${
        on ? 'off' : 'on'
    }">Turn animation ${on ? 'off' : 'on'}</button></div>`;
}

/** Save the switch, then redraw the cards. */
async function rtAnimApply(id, state) {
    const r = await fetch('/api/card-anim/' + encodeURIComponent(id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ on: state === 'on' })
    });
    const d = await r.json().catch(() => ({}));
    if (d.ok) {
        RTANIM = d.anim || RTANIM;
        rtRender();
    } else if (typeof log === 'function') {
        log('animation: ' + (d.error || 'could not save'));
    }
}

document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && b.dataset.rtanim) rtAnimApply(b.dataset.rtanim, b.dataset.on);
});

rtAnimLoad().then(() => {
    if (typeof rtRender === 'function' && typeof RT !== 'undefined' && RT && RT.cards) rtRender();
});
