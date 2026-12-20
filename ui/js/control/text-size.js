/** Number text size for icon-over tracker cards (e.g. Infected Essence): 100% = normal. */
let RTTEXT = {};

async function rtTextLoad() {
    try {
        const r = await fetch('/api/card-text');
        const d = await r.json();
        if (d && d.ok) RTTEXT = d.scales || {};
    } catch (e) {
        /* keep the last sizes */
    }
}

/** Text size row for a card, or nothing when the card has no resizable text. */
function rtTextMarkup(c) {
    const scale = RTTEXT[c.id];
    if (scale === undefined) return '';
    const id = phEsc(c.id);
    return `<div class="correct">
        <span class="muted">Text size ${scale}%</span>
        <button class="secondary" data-rttext="${id}" data-step="-10">−10%</button>
        <button class="secondary" data-rttext="${id}" data-step="10">+10%</button>
        <input id="textInput-${id}" type="number" min="25" max="500" step="5" placeholder="size % (e.g. 200)">
        <button data-rttext="${id}" data-step="set">Set size</button></div>`;
}

/** Save a new text size (typed, or a step from the current one), then redraw the cards. */
async function rtTextApply(id, step) {
    const inp = document.getElementById('textInput-' + id);
    let scale;
    if (step === 'set') {
        scale = inp ? Math.round(Number(inp.value)) : NaN;
        if (!inp || inp.value === '' || !Number.isFinite(scale)) {
            if (inp) inp.focus();
            return;
        }
    } else {
        scale = (RTTEXT[id] || 100) + Number(step);
    }
    scale = Math.min(500, Math.max(25, scale));
    const r = await fetch('/api/card-text/' + encodeURIComponent(id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scale })
    });
    const d = await r.json().catch(() => ({}));
    if (d.ok) {
        RTTEXT = d.scales || RTTEXT;
        rtRender();
    } else if (typeof log === 'function') {
        log('text size: ' + (d.error || 'could not save'));
    }
}

document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && b.dataset.rttext) rtTextApply(b.dataset.rttext, b.dataset.step);
});

document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.key === 'Enter' && t && t.id && t.id.indexOf('textInput-') === 0)
        rtTextApply(t.id.slice('textInput-'.length), 'set');
});

rtTextLoad().then(() => {
    if (typeof rtRender === 'function' && typeof RT !== 'undefined' && RT && RT.cards) rtRender();
});
