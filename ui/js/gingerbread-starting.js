'use strict';
// Gingerbread Starting Soon overlay: the cookie timer reads ICB's countdown "gingerbread"
// (or ?id=<other>), controlled from /gingerbread-control.html. Plain ES5, XHR polling (Meld-safe).
(function () {
    var id = (/[?&]id=([^&]+)/.exec(location.search) || [])[1] || 'gingerbread';
    var ART_W = 1672,
        ART_H = 941;
    var C = null,
        off = 0,
        lastShown = '',
        lastSecs = -1;

    function $(x) {
        return document.getElementById(x);
    }

    function now() {
        return (window.ICBClock ? window.ICBClock.now() : Date.now()) + off;
    }

    function pad(n) {
        return n < 10 ? '0' + n : '' + n;
    }

    function fmt(secs) {
        var h = Math.floor(secs / 3600),
            m = Math.floor((secs % 3600) / 60),
            s = secs % 60;
        return (h ? h + ':' + pad(m) : m) + ':' + pad(s);
    }

    /** Size and place the cookie: x/y are percent of the art, scale 100 = the original size. */
    function place(c) {
        var p = $('plaque');
        p.style.left = ((c.x == null ? 50 : c.x) / 100) * ART_W + 'px';
        p.style.top = ((c.y == null ? 92 : c.y) / 100) * ART_H + 'px';
        $('plaqueIn').style.transform =
            'scale(' + (c.scale || 100) / 100 + ') translate(-50%,-50%)';
    }

    function tick() {
        var p = $('plaque'),
            cookie = $('cookie');
        if (!C) {
            p.className = 'layer off';
            return;
        }
        var c = C,
            status = c.status,
            left = 0,
            t = now();
        if (status === 'running') {
            left = c.endsAt - t;
            if (left <= 0) {
                status = 'done';
                left = 0;
            }
        } else if (status === 'paused') left = c.leftMs;
        var done = status === 'done',
            secs = Math.max(0, Math.ceil(left / 1000)),
            op = 1;
        if (status === 'idle') op = c.idleShow === 'hide' ? 0 : c.idleShow === 'dim' ? 0.4 : 1;
        if (done && c.hideAfter) {
            var since = t - (c.doneAt || c.endsAt || t);
            if (since > c.hideAfter * 1000) op = 0;
        }
        p.className = 'layer' + (op === 0 ? ' off' : '');
        p.style.opacity = op;

        var label = done ? c.endSub || '' : c.heading || '',
            text = done ? c.endText || '' : fmt(secs),
            shown = label + '|' + text + '|' + status;
        if (shown !== lastShown) {
            lastShown = shown;
            $('label').textContent = label;
            $('label').style.display = label ? '' : 'none';
            $('time').textContent = text;
        }
        var cls = done ? 'live' : status === 'paused' ? 'paused' : '';
        if (status === 'running' && secs !== lastSecs && secs <= 10 && secs > 0) {
            cookie.className = '';
            void cookie.offsetWidth; // restart the little bump on each of the last ten seconds
            cls = 'tick';
        } else if (status === 'running' && cookie.className === 'tick') cls = 'tick';
        if (cookie.className !== cls) cookie.className = cls;
        lastSecs = secs;
    }

    // A countdown that still has the generic countdown look was never set up by the
    // Gingerbread panel yet, so show the gingerbread cookie words and spot instead.
    function gingerLook(c) {
        if (!c || c.heading !== 'STREAM STARTS IN' || c.endSub !== '' || c.y !== 50) return c;
        var g = {},
            k;
        for (k in c) if (Object.prototype.hasOwnProperty.call(c, k)) g[k] = c[k];
        g.heading = 'STARTING IN';
        g.endText = 'Going live!';
        g.endSub = 'GET COZY';
        g.y = 92;
        g.idleShow = 'zeros';
        return g;
    }

    function poll() {
        var x = new XMLHttpRequest();
        x.open('GET', '/api/countdowns?id=' + encodeURIComponent(id) + '&t=' + Date.now(), true);
        x.timeout = 4000;
        x.onreadystatechange = function () {
            if (x.readyState !== 4) return;
            if (x.status === 200) {
                try {
                    var d = JSON.parse(x.responseText);
                    off = d.now - (window.ICBClock ? window.ICBClock.now() : Date.now());
                    C = gingerLook(d.countdown);
                    place(C);
                    if (window.GBFX) window.GBFX.set(C);
                    tick();
                } catch (e) {}
            } else if (x.status === 404) {
                C = null; // the panel creates the countdown the first time it is opened
                tick();
            }
            setTimeout(poll, 2000);
        };

        x.send();
    }

    setInterval(tick, 250);
    poll();
})();
