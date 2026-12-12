'use strict';
var state = { lists: [], active: 1 };
var cur = 1;
var typing = false;
var LOOK_IDS = ['title', 'textSize', 'textColor', 'doneColor', 'panelColor'];

function $(id) {
    return document.getElementById(id);
}

function curList() {
    for (var i = 0; i < state.lists.length; i++)
        if (state.lists[i].id === cur) return state.lists[i];
    cur = state.lists.length ? state.lists[0].id : 1;
    return state.lists[0] || { id: 1, settings: {}, items: [] };
}

function toast(text) {
    var e = $('toast');
    e.textContent = text;
    e.className = 'toast show';
    clearTimeout(e._t);
    e._t = setTimeout(function () {
        e.className = 'toast';
    }, 2200);
}

function post(body, message, refill) {
    return fetch('/api/stream-todo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    })
        .then(function (r) {
            return r.json();
        })
        .then(function (d) {
            if (!d.ok) throw new Error(d.error || 'Could not save.');
            state = d;
            if (message) toast(message);
            drawAll(refill);
        })
        .catch(function (e) {
            toast('⚠️ ' + e.message);
        });
}

function act(body, message) {
    body.list = cur;
    return post(body, message);
}

function drawTabs() {
    var box = $('tabs');
    box.innerHTML = '';
    state.lists.forEach(function (list) {
        var b = document.createElement('button');
        b.className = list.id === cur ? 'on' : '';
        b.textContent = (list.id === state.active ? '★ ' : '') + list.settings.title;
        b.onclick = function () {
            cur = list.id;
            drawAll(true);
        };
        box.appendChild(b);
    });
    if (state.lists.length < 4) {
        var add = document.createElement('button');
        add.textContent = '+ Add a list';
        add.onclick = function () {
            post({ addList: true }, 'List added');
        };
        box.appendChild(add);
    }
}

function drawItems() {
    var list = curList();
    var box = $('items');
    box.innerHTML = '';
    if (!list.items.length) {
        var empty = document.createElement('div');
        empty.className = 'empty';
        empty.textContent = 'Nothing on this list yet.';
        box.appendChild(empty);
        return;
    }
    list.items.forEach(function (item, index) {
        var number = index + 1;
        var row = document.createElement('div');
        row.className = 'item' + (item.done ? ' done' : '');
        var n = document.createElement('span');
        n.className = 'n';
        n.textContent = number + '.';
        var check = document.createElement('input');
        check.type = 'checkbox';
        check.checked = item.done;
        check.onchange = function () {
            act({ action: 'done', number: number, done: check.checked });
        };
        var text = document.createElement('input');
        text.type = 'text';
        text.maxLength = 100;
        text.value = item.text;
        text.onfocus = function () {
            typing = true;
        };
        text.onblur = function () {
            typing = false;
            if (text.value !== item.text) act({ action: 'edit', number: number, text: text.value });
        };
        row.appendChild(n);
        row.appendChild(check);
        row.appendChild(text);
        [
            ['▲', 'up'],
            ['▼', 'down'],
            ['✕', 'remove']
        ].forEach(function (pair) {
            var b = document.createElement('button');
            b.className = 'btn-sm';
            b.textContent = pair[0];
            b.onclick = function () {
                act({ action: pair[1], number: number });
            };
            row.appendChild(b);
        });
        box.appendChild(row);
    });
}

function drawThemes() {
    var box = $('themes');
    var current = curList().settings.theme;
    box.innerHTML = '';
    window.StreamTodoThemes.forEach(function (t) {
        var card = document.createElement('div');
        card.className = 'pv' + (current === t.id ? ' on' : '');
        var mini = document.createElement('div');
        mini.className = 'mini ' + (t.id === 'custom' ? 'custom' : 'tt tt-' + t.id);
        mini.innerHTML =
            '<span class="tbar"></span><div class="ttitle">' +
            (t.left || '') +
            ' TO-DO ' +
            (t.right || '') +
            '</div><div class="l"><s>' +
            (t.done || '') +
            ' Water crops</s></div><div class="l">⬜ Cook pie</div>';
        var name = document.createElement('div');
        name.textContent = t.name;
        card.appendChild(mini);
        card.appendChild(name);
        card.onclick = function () {
            post({ list: cur, settings: { theme: t.id } }, 'Theme: ' + t.name);
        };
        box.appendChild(card);
    });
}

function fillSettings() {
    var s = curList().settings;
    LOOK_IDS.forEach(function (id) {
        $(id).value = s[id];
    });
    $('visible').checked = !!s.visible;
    $('panelOpacity').value = Math.round((s.panelOpacity || 0) * 100);
    $('chatOn').checked = !!state.chatOn;
    $('streamerName').value = state.streamerName || '';
    var sel = $('active');
    sel.innerHTML = '';
    state.lists.forEach(function (list) {
        var o = document.createElement('option');
        o.value = list.id;
        o.textContent = 'List ' + list.id + ' — ' + list.settings.title;
        o.selected = list.id === state.active;
        sel.appendChild(o);
    });
    $('listHeading').textContent = s.title + ' — list ' + cur;
    $('url').textContent = 'http://127.0.0.1:8790/stream-todo.html?list=' + cur;
    $('removeList').style.display = state.lists.length > 1 ? '' : 'none';
}

function drawAll(refill) {
    curList();
    drawTabs();
    drawThemes();
    if (!typing) drawItems();
    if (refill) fillSettings();
}

function saveLook() {
    var settings = {
        visible: $('visible').checked,
        panelOpacity: Number($('panelOpacity').value) / 100
    };
    LOOK_IDS.forEach(function (id) {
        settings[id] = $(id).value;
    });
    post({ list: cur, settings: settings }, 'Saved', true);
}

function saveChat() {
    post(
        {
            global: {
                chatOn: $('chatOn').checked,
                streamerName: $('streamerName').value,
                active: Number($('active').value)
            }
        },
        'Saved'
    );
}

function load(first) {
    fetch('/api/stream-todo')
        .then(function (r) {
            return r.json();
        })
        .then(function (d) {
            state = d;
            drawAll(first);
        })
        .catch(function () {});
}

function addItem() {
    var input = $('newText');
    if (!input.value.trim()) return;
    act({ action: 'add', text: input.value });
    input.value = '';
}

$('addBtn').onclick = addItem;
$('newText').onkeydown = function (e) {
    if (e.key === 'Enter') addItem();
};
$('clearDone').onclick = function () {
    act({ action: 'cleardone' }, 'Finished items cleared');
};
$('clearAll').onclick = function () {
    if (window.confirm('Remove every item from this list?')) act({ action: 'clearall' });
};
$('removeList').onclick = function () {
    if (window.confirm('Delete this whole list?')) post({ removeList: cur }, 'List deleted', true);
};
$('copy').onclick = function () {
    try {
        navigator.clipboard.writeText($('url').textContent);
        toast('Copied');
    } catch (e) {}
};
LOOK_IDS.concat(['visible', 'panelOpacity']).forEach(function (id) {
    $(id).onchange = saveLook;
});
['chatOn', 'streamerName', 'active'].forEach(function (id) {
    $(id).onchange = saveChat;
});
load(true);
setInterval(function () {
    load(false);
}, 3000);
