'use strict';

// Stream To-do list rules (Baby, 2026-12-10). Pure functions: no files, no network, no clock.
const MAX_ITEMS = 30;
const MAX_TEXT = 100;
const MAX_LISTS = 4;
const THEMES = [
    'custom',
    'candy-cane',
    'winterlights',
    'cabin',
    'gingerbread',
    'frosted',
    'neon',
    'mistletoe',
    'valentine',
    'halloween'
];
const DONE_WORDS = ['done', 'complete', 'completed', 'finished', 'check', 'x'];
const UNDO_WORDS = ['undo', 'undone', 'reopen', 'open', 'uncheck'];
const REMOVE_WORDS = ['remove', 'delete', 'del', 'rm'];

function newList(id, title) {
    return {
        id,
        settings: {
            theme: 'custom',
            title,
            visible: true,
            textSize: 28,
            textColor: '#ffffff',
            doneColor: '#9be7a8',
            panelColor: '#140f1c',
            panelOpacity: 0
        },
        items: [],
        nextId: 1
    };
}

/** Whole saved state: global chat settings plus up to MAX_LISTS lists (one per game). */
function defaults() {
    return {
        chatOn: true,
        streamerName: 'ijustababytv',
        active: 1,
        lists: [newList(1, 'GAME 1'), newList(2, 'GAME 2')],
        nextListId: 3
    };
}

/** Bring older single-list saves (settings + items at the top) into the lists format. */
function migrate(raw) {
    const base = defaults();
    const src = raw && typeof raw === 'object' ? raw : {};
    const state = {
        chatOn: src.chatOn === undefined ? base.chatOn : Boolean(src.chatOn),
        streamerName: cleanName(
            src.streamerName === undefined ? base.streamerName : src.streamerName
        ),
        active: Number(src.active) || 1,
        lists: [],
        nextListId: 1
    };
    let lists = Array.isArray(src.lists) ? src.lists : [];
    if (!lists.length && (src.items || src.settings)) {
        const old = src.settings || {};
        lists = [{ id: 1, settings: old, items: src.items, nextId: src.nextId }];
        state.chatOn = old.chatOn === undefined ? state.chatOn : Boolean(old.chatOn);
        if (old.streamerName) state.streamerName = cleanName(old.streamerName);
    }
    lists.slice(0, MAX_LISTS).forEach((raw, index) => {
        const list = newList(Number(raw && raw.id) || index + 1, `GAME ${index + 1}`);
        list.settings = cleanSettings((raw && raw.settings) || {}, list.settings);
        const items = raw && Array.isArray(raw.items) ? raw.items : [];
        list.items = items
            .filter((item) => item && typeof item.text === 'string')
            .slice(0, MAX_ITEMS)
            .map((item, i) => ({
                id: Number(item.id) || i + 1,
                text: cleanText(item.text),
                done: Boolean(item.done)
            }));
        list.nextId = Math.max(Number(raw && raw.nextId) || 1, ...list.items.map((i) => i.id + 1));
        state.lists.push(list);
        state.nextListId = Math.max(state.nextListId, list.id + 1);
    });
    if (!state.lists.length) return base;
    if (!state.lists.some((list) => list.id === state.active)) state.active = state.lists[0].id;
    return state;
}

function findList(state, id) {
    return state.lists.find((list) => list.id === Number(id)) || null;
}

function addList(state) {
    if (state.lists.length >= MAX_LISTS) return { ok: false, error: 'That is the most lists.' };
    state.lists.push(newList(state.nextListId, `GAME ${state.lists.length + 1}`));
    state.nextListId += 1;
    return { ok: true };
}

function removeList(state, id) {
    if (state.lists.length <= 1) return { ok: false, error: 'Keep at least one list.' };
    const list = findList(state, id);
    if (!list) return { ok: false, error: 'No such list.' };
    state.lists = state.lists.filter((item) => item !== list);
    if (!findList(state, state.active)) state.active = state.lists[0].id;
    return { ok: true };
}

/** Trim, collapse spaces and cap the length of an item. */
function cleanText(value) {
    return String(value || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, MAX_TEXT);
}

/** Add an item to the end. Returns { ok, error? }. */
function addItem(state, text) {
    const clean = cleanText(text);
    if (!clean) return { ok: false, error: 'Type what to add.' };
    if (state.items.length >= MAX_ITEMS) return { ok: false, error: 'The list is full.' };
    state.items.push({ id: state.nextId, text: clean, done: false });
    state.nextId += 1;
    return { ok: true, number: state.items.length };
}

/** Find an item by its 1-based list number. */
function itemAt(state, number) {
    const index = Number(number) - 1;
    return Number.isInteger(index) && index >= 0 && index < state.items.length ? index : -1;
}

function setDone(state, number, done) {
    const index = itemAt(state, number);
    if (index < 0) return { ok: false, error: `There is no item ${number}.` };
    state.items[index].done = Boolean(done);
    return { ok: true };
}

function editItem(state, number, text) {
    const index = itemAt(state, number);
    const clean = cleanText(text);
    if (index < 0) return { ok: false, error: `There is no item ${number}.` };
    if (!clean) return { ok: false, error: 'Type the new text.' };
    state.items[index].text = clean;
    return { ok: true };
}

function removeItem(state, number) {
    const index = itemAt(state, number);
    if (index < 0) return { ok: false, error: `There is no item ${number}.` };
    state.items.splice(index, 1);
    return { ok: true };
}

/** Move an item up (-1) or down (+1). */
function moveItem(state, number, step) {
    const index = itemAt(state, number);
    const target = index + (step < 0 ? -1 : 1);
    if (index < 0 || target < 0 || target >= state.items.length) return { ok: false };
    const item = state.items[index];
    state.items[index] = state.items[target];
    state.items[target] = item;
    return { ok: true };
}

function clearDone(state) {
    state.items = state.items.filter((item) => !item.done);
    return { ok: true };
}

/** True when the sender is the streamer: matching name, or a broadcaster badge. */
function isStreamer(sender, info, streamerName) {
    const name = String(sender || '').toLowerCase();
    if (name && name === String(streamerName || '').toLowerCase()) return true;
    const badges = info && Array.isArray(info.badges) ? info.badges : [];
    return badges.some((badge) => {
        const label = typeof badge === 'string' ? badge : (badge && (badge.id || badge.name)) || '';
        return String(label).toLowerCase() === 'broadcaster';
    });
}

/** Pull every list number out of words like "1", "2,", "3". Returns null if any word is not one. */
function numbers(words) {
    const out = [];
    for (const word of words) {
        const clean = word.replace(/[,#]/g, '');
        if (!clean) continue;
        if (!/^\d{1,3}$/.test(clean)) return null;
        out.push(Number(clean));
    }
    return out.length ? out : null;
}

/**
 * Parse chat text. Returns null when it is not a !todo command, otherwise
 * { action, numbers?, text? }. Forms: "!todo add X", "!todo 1 done", "!todo done 1 2",
 * "!todo 2 undo", "!todo 3 remove", "!todo edit 2 new text", "!todo clear done".
 */
function parseCommand(text) {
    const words = String(text || '')
        .trim()
        .split(/\s+/);
    const head = /^!(?:todo|to-do)(\d)?$/i.exec(words[0] || '');
    if (!head) return null;
    const command = parseRest(words.slice(1));
    if (head[1]) command.list = Number(head[1]);
    return command;
}

/** The part after the command word: add, edit, clear, list, or numbers plus a verb. */
function parseRest(rest) {
    if (!rest.length) return { action: 'help' };
    const first = rest[0].toLowerCase();
    if (first === 'list' || first === 'game') return { action: 'switch', list: Number(rest[1]) };
    if (first === 'add' || first === 'new') return { action: 'add', text: rest.slice(1).join(' ') };
    if (first === 'edit') {
        const number = Number(rest[1]);
        return { action: 'edit', numbers: [number], text: rest.slice(2).join(' ') };
    }
    if (first === 'clear') {
        return { action: /^all$/i.test(rest[1] || '') ? 'clearall' : 'cleardone' };
    }
    const verbs = [
        ['done', DONE_WORDS],
        ['undo', UNDO_WORDS],
        ['remove', REMOVE_WORDS]
    ];
    for (const [action, list] of verbs) {
        const last = rest[rest.length - 1].toLowerCase();
        const nums = list.includes(first)
            ? numbers(rest.slice(1))
            : list.includes(last)
            ? numbers(rest.slice(0, -1))
            : null;
        if (nums) return { action, numbers: nums };
    }
    return { action: 'unknown' };
}

/** Apply a parsed command. Returns { ok, error? }. */
function applyCommand(state, command) {
    const nums = command.numbers || [];
    if (command.action === 'add') return addItem(state, command.text);
    if (command.action === 'edit') return editItem(state, nums[0], command.text);
    if (command.action === 'cleardone') return clearDone(state);
    if (command.action === 'clearall') {
        state.items = [];
        return { ok: true };
    }
    const apply = {
        done: (n) => setDone(state, n, true),
        undo: (n) => setDone(state, n, false)
    }[command.action];
    if (command.action === 'remove') {
        // Remove from the highest number down so earlier numbers keep their meaning.
        const sorted = nums.slice().sort((a, b) => b - a);
        for (const n of sorted) {
            const result = removeItem(state, n);
            if (!result.ok) return result;
        }
        return { ok: true };
    }
    if (!apply) return { ok: false, error: 'Unknown to-do command.' };
    for (const n of nums) {
        const result = apply(n);
        if (!result.ok) return result;
    }
    return { ok: true };
}

function cleanName(value) {
    return String(value || '')
        .replace(/[^\w]/g, '')
        .slice(0, 40)
        .toLowerCase();
}

/** Keep one list's look settings inside safe ranges. */
function cleanSettings(input, current) {
    const base = Object.assign({}, current);
    const src = input && typeof input === 'object' ? input : {};
    const color = (v, old) => (/^#[0-9a-f]{6}$/i.test(String(v)) ? String(v) : old);
    if (THEMES.includes(src.theme)) base.theme = src.theme;
    if (!THEMES.includes(base.theme)) base.theme = 'custom';
    if ('title' in src) base.title = cleanText(src.title).slice(0, 30) || 'TO-DO';
    if ('visible' in src) base.visible = Boolean(src.visible);
    if ('textSize' in src) base.textSize = Math.min(72, Math.max(12, Number(src.textSize) || 28));
    if ('panelOpacity' in src)
        base.panelOpacity = Math.min(1, Math.max(0, Number(src.panelOpacity) || 0));
    base.textColor = color(src.textColor, base.textColor);
    base.doneColor = color(src.doneColor, base.doneColor);
    base.panelColor = color(src.panelColor, base.panelColor);
    return base;
}

/** Chat settings shared by every list. */
function cleanGlobal(input, state) {
    const src = input && typeof input === 'object' ? input : {};
    if ('chatOn' in src) state.chatOn = Boolean(src.chatOn);
    if ('streamerName' in src) state.streamerName = cleanName(src.streamerName);
    if (findList(state, src.active)) state.active = Number(src.active);
}

module.exports = {
    MAX_ITEMS,
    MAX_LISTS,
    newList,
    migrate,
    findList,
    addList,
    removeList,
    cleanGlobal,
    THEMES,
    defaults,
    addItem,
    setDone,
    editItem,
    removeItem,
    moveItem,
    clearDone,
    isStreamer,
    parseCommand,
    applyCommand,
    cleanSettings
};
