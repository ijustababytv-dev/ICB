/** Goal controls for tracker cards that have a goal (e.g. Infected Essence: 237 / 1,000). */
let RTGOALS = {};
let RTGOALELIGIBLE = [];

async function rtGoalsLoad() {
    try {
        const r = await fetch('/api/card-goals');
        const d = await r.json();
        if (d && d.ok) {
            RTGOALS = d.goals || {};
            RTGOALELIGIBLE = d.eligible || [];
        }
    } catch (e) {
        /* keep the last goals */
    }
}

/** Goal box and "collected so far" box for a card, or nothing when the card has no goal. */
function rtGoalMarkup(c) {
    const goal = RTGOALS[c.id];
    if (goal === undefined && !RTGOALELIGIBLE.includes(c.id)) return '';
    const id = phEsc(c.id);
    const counting = c.mode === 'lifetime'; // a countdown card holds "left", not "collected"
    const reached = goal !== undefined && (c.count || 0) >= goal;
    const status =
        goal === undefined
            ? 'not set'
            : reached
            ? `${goal.toLocaleString()} — reached!`
            : `${goal.toLocaleString()} · ${Math.max(
                  0,
                  goal - (c.count || 0)
              ).toLocaleString()} to go`;
    return `<div class="correct">
        <span class="muted">Goal ${status}</span>
        <input id="goalInput-${id}" type="number" min="1" step="1" placeholder="new goal (e.g. 2000)">
        <button data-rtgoal="${id}">Set goal</button></div>${
        counting
            ? `
      <div class="correct">
        <input id="manualInput-${id}" type="number" min="0" step="1" placeholder="collected so far (e.g. 350)">
        <button class="secondary" data-rtmanual="${id}" data-mode="set">Set collected</button></div>`
            : ''
    }`;
}

/** Save the typed goal, then redraw the cards. */
async function rtGoalApply(id) {
    const inp = document.getElementById('goalInput-' + id);
    const goal = inp ? Math.trunc(Number(inp.value)) : NaN;
    if (!inp || inp.value === '' || !Number.isFinite(goal) || goal < 1) {
        if (inp) inp.focus();
        return;
    }
    const r = await fetch('/api/card-goals/' + encodeURIComponent(id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal })
    });
    const d = await r.json().catch(() => ({}));
    if (d.ok) {
        RTGOALS = d.goals || RTGOALS;
        rtRender();
    } else if (typeof log === 'function') {
        log('goal: ' + (d.error || 'could not save'));
    }
}

document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && b.dataset.rtgoal) rtGoalApply(b.dataset.rtgoal);
});

document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.key === 'Enter' && t && t.id && t.id.indexOf('goalInput-') === 0)
        rtGoalApply(t.id.slice('goalInput-'.length));
});

rtGoalsLoad().then(() => {
    if (typeof rtRender === 'function' && typeof RT !== 'undefined' && RT && RT.cards) rtRender();
});
