/** Number colour for every tracker card: a row of swatches, a hex box, and Reset. */
let RTCOLORS = { colors: {}, defaults: {} };
const RT_SWATCHES = [
    '#ffffff',
    '#000000',
    '#ffd54a',
    '#ff8c1a',
    '#ff4d4d',
    '#ff7ac8',
    '#b46bff',
    '#4a1466',
    '#4da6ff',
    '#2ee6c8',
    '#5be35b',
    '#8a5a2b'
];

async function rtColorLoad() {
    try {
        const r = await fetch('/api/card-colors');
        const d = await r.json();
        if (d && d.ok) RTCOLORS = { colors: d.colors || {}, defaults: d.defaults || {} };
    } catch (e) {
        /* keep the last colours */
    }
}

/** Font colour row for a card, or nothing when the card is not one of ours. */
function rtColorMarkup(c) {
    const color = RTCOLORS.colors[c.id];
    if (color === undefined) return '';
    const id = phEsc(c.id);
    const swatches = RT_SWATCHES.map(
        (s) =>
            `<button type="button" title="${s}" data-rtcolor="${id}" data-color="${s}" style="width:22px;height:22px;padding:0;border-radius:50%;border:2px solid ${
                s === color ? '#fff' : '#555'
            };background:${s}"></button>`
    ).join(' ');
    return `<div class="correct">
        <span class="muted">Font colour <span style="display:inline-block;width:12px;height:12px;border-radius:50%;vertical-align:middle;border:1px solid #888;background:${color}"></span> ${color}</span>
        ${swatches}
        <input id="colorInput-${id}" type="text" maxlength="7" size="8" placeholder="#ffcc00">
        <button data-rtcolor="${id}" data-color="typed">Set colour</button>
        <button class="secondary" data-rtcolor="${id}" data-color="reset">Reset</button></div>`;
}

/** Save a colour (a swatch, the typed hex, or null to reset), then redraw the cards. */
async function rtColorApply(id, which) {
    let color = which;
    if (which === 'reset') color = null;
    else if (which === 'typed') {
        const inp = document.getElementById('colorInput-' + id);
        let v = inp ? inp.value.trim() : '';
        if (v && v.charAt(0) !== '#') v = '#' + v;
        if (!/^#[0-9a-fA-F]{6}$/.test(v)) {
            if (inp) inp.focus();
            return;
        }
        color = v;
    }
    const r = await fetch('/api/card-colors/' + encodeURIComponent(id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ color })
    });
    const d = await r.json().catch(() => ({}));
    if (d.ok) {
        RTCOLORS = { colors: d.colors || {}, defaults: d.defaults || {} };
        rtRender();
    } else if (typeof log === 'function') {
        log('font colour: ' + (d.error || 'could not save'));
    }
}

document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && b.dataset.rtcolor) rtColorApply(b.dataset.rtcolor, b.dataset.color);
});

document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.key === 'Enter' && t && t.id && t.id.indexOf('colorInput-') === 0)
        rtColorApply(t.id.slice('colorInput-'.length), 'typed');
});

rtColorLoad().then(() => {
    if (typeof rtRender === 'function' && typeof RT !== 'undefined' && RT && RT.cards) rtRender();
});
