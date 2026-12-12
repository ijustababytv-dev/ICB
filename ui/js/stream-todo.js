'use strict';
// Stream To-do overlay. Plain ES5, XHR polling every 2 s (Meld friendly).
(function () {
    var panel = document.getElementById('panel');
    var titleEl = document.getElementById('title');
    var listEl = document.getElementById('list');
    var last = '';
    var match = /[?&]list=(\d+)/.exec(window.location.search);
    var listId = match ? match[1] : '1';

    function hexToRgba(hex, alpha) {
        var n = parseInt(String(hex).replace('#', ''), 16);
        return (
            'rgba(' +
            ((n >> 16) & 255) +
            ',' +
            ((n >> 8) & 255) +
            ',' +
            (n & 255) +
            ',' +
            alpha +
            ')'
        );
    }

    function render(state) {
        var s = state.settings;
        var key = JSON.stringify(state);
        if (key === last) return;
        last = key;
        var theme = window.StreamTodoThemes.find(s.theme);
        var custom = theme.id === 'custom';
        panel.className = (s.visible ? '' : 'hidden ') + (custom ? '' : 'tt tt-' + theme.id);
        panel.style.fontSize = s.textSize + 'px';
        panel.style.color = custom ? s.textColor : '';
        panel.style.background = custom ? hexToRgba(s.panelColor, s.panelOpacity) : '';
        titleEl.textContent =
            (theme.left ? theme.left + ' ' : '') + s.title + (theme.right ? ' ' + theme.right : '');
        titleEl.style.color = '';
        listEl.innerHTML = '';
        for (var i = 0; i < state.items.length; i++) {
            var item = state.items[i];
            var li = document.createElement('li');
            li.className = item.done ? 'done' : '';
            var num = document.createElement('span');
            num.className = 'num';
            num.textContent = i + 1 + '.';
            var box = document.createElement('span');
            box.className = 'box';
            box.textContent = item.done ? '✅' : '⬜';
            var txt = document.createElement('span');
            txt.className = 'txt';
            txt.textContent = item.text;
            if (item.done && custom) txt.style.color = s.doneColor;
            li.appendChild(num);
            li.appendChild(box);
            li.appendChild(txt);
            listEl.appendChild(li);
        }
    }

    function poll() {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', '/api/stream-todo?list=' + listId, true);
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            if (xhr.status === 200) {
                try {
                    render(JSON.parse(xhr.responseText));
                } catch (e) {
                    /* keep the last good picture */
                }
            }
            setTimeout(poll, 2000);
        };
        xhr.send();
    }
    poll();
})();
