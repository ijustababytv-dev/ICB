'use strict';

const path = require('node:path');
const mConfig = require('./config');
const mStorage = require('./storage');
const mHttpResponse = require('./http/response');
const mHttpBody = require('./http/body');
const mRules = require('./domain/stream-todo');

// ---------------------------------------------------------------------------
// STREAM TO-DO (Baby, 2026-12-10) - a list on stream she can type into from the dashboard or
// from chat ("!todo add ...", "!todo 1 done"). Chat commands work for the streamer only.
//   - Overlay:   /stream-todo.html?list=1 (and ?list=2 ...), ES5, polls /api/stream-todo every 2 s)
//   - Dashboard: /stream-todo-control.html
//   - Saved in data/stream-todo.json (local only). Rules in domain/stream-todo.js.
// ---------------------------------------------------------------------------
const FILE = () => path.join(mConfig.DATA_DIR, 'stream-todo.json');

function load() {
    return mRules.migrate(mStorage.readJson(FILE(), mRules.defaults()));
}

function save(state) {
    mStorage.writeJson(FILE(), state);
}

/** Chat hook: never throws, so a to-do slip can never break the other chat features. */
function todoChatRelay(data, text) {
    try {
        const command = mRules.parseCommand(text);
        if (!command) return false;
        const state = load();
        if (!state.chatOn) return false;
        if (!mRules.isStreamer(data.sender, data.senderInfo, state.streamerName)) return false;
        if (command.action === 'help' || command.action === 'unknown') return true;
        if (command.action === 'switch') {
            if (mRules.findList(state, command.list)) {
                state.active = command.list;
                save(state);
            }
            return true;
        }
        const list = mRules.findList(state, command.list || state.active);
        if (list && mRules.applyCommand(list, command).ok) save(state);
        return true;
    } catch (_error) {
        return false;
    }
}

/** Apply one dashboard action to a list. */
function listAction(list, body) {
    const n = Number(body.number);
    if (body.action === 'add') return mRules.addItem(list, body.text);
    if (body.action === 'edit') return mRules.editItem(list, n, body.text);
    if (body.action === 'done') return mRules.setDone(list, n, body.done !== false);
    if (body.action === 'remove') return mRules.removeItem(list, n);
    if (body.action === 'up') return mRules.moveItem(list, n, -1);
    if (body.action === 'down') return mRules.moveItem(list, n, 1);
    if (body.action === 'cleardone') return mRules.clearDone(list);
    if (body.action === 'clearall') {
        list.items = [];
        return { ok: true };
    }
    return { ok: false, error: 'Unknown to-do action.' };
}

/** POST body: { global?, addList?, removeList?, list: id, settings?, action? ... }. */
function dashboardAction(state, body) {
    if (body.global) mRules.cleanGlobal(body.global, state);
    if (body.addList) return mRules.addList(state);
    if (body.removeList) return mRules.removeList(state, body.removeList);
    if (body.list === undefined) return { ok: true };
    const list = mRules.findList(state, body.list);
    if (!list) return { ok: false, error: 'No such list.' };
    if (body.settings) list.settings = mRules.cleanSettings(body.settings, list.settings);
    return body.action ? listAction(list, body) : { ok: true };
}

/** The overlay asks for one list (?list=2) and gets { settings, items } for it. */
function overlayView(state, id) {
    const list = mRules.findList(state, id) || state.lists[0];
    return { id: list.id, settings: list.settings, items: list.items };
}

async function handleStreamTodoApi(req, res, pathname, method, url) {
    try {
        if (pathname === '/api/stream-todo' && method === 'GET') {
            const state = load();
            const id = url && url.searchParams.get('list');
            return mHttpResponse.sendJson(res, 200, id ? overlayView(state, id) : state);
        }
        if (pathname === '/api/stream-todo' && method === 'POST') {
            const body = await mHttpBody.readBody(req);
            const state = load();
            const result = dashboardAction(state, body);
            if (result.ok) save(state);
            return mHttpResponse.sendJson(res, result.ok ? 200 : 400, { ...result, ...state });
        }
        return mHttpResponse.sendJson(res, 404, { ok: false, error: 'Unknown to-do route.' });
    } catch (error) {
        return mHttpResponse.sendJson(res, 400, {
            ok: false,
            error: error.message || 'To-do request failed.'
        });
    }
}

module.exports = { handleStreamTodoApi, todoChatRelay };
