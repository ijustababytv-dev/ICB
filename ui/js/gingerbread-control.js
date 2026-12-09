'use strict';
// Gingerbread Starting Soon panel: drives ICB's countdown "gingerbread" (same API as the
// Countdowns dashboard). Creates it with the original look the first time it is opened.
(function () {
    var ID = 'gingerbread';
    var ORIGINAL = {
        heading: 'STARTING IN',
        endText: 'Going live!',
        endSub: 'GET COZY',
        x: 50,
        y: 92,
        scale: 100,
        idleShow: 'zeros',
        hideAfter: 0,
        lastMinutes: 5
    };
    var C = null,
        off = 0,
        filled = false,
        timers = {};

    function $(x) {
        return document.getElementById(x);
    }

    function all(sel) {
        return [].slice.call(document.querySelectorAll(sel));
    }

    function clock() {
        return (window.ICBClock ? window.ICBClock.now() : Date.now()) + off;
    }

    function api(p, b) {
        return fetch(
            p,
            b === undefined
                ? {}
                : {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(b)
                  }
        ).then(function (r) {
            return r.json();
        });
    }

    /* One write at a time: each needs the revision returned by the one before it. */
    var writes = Promise.resolve(),
        waiting = 0,
        failure = null;
    function write(body) {
        waiting++;
        var result = writes
            .then(function () {
                return api('/api/countdowns', body);
            })
            .catch(function (e) {
                return { ok: false, error: e.message };
            });
        writes = result.then(function (r) {
            waiting--;
            if (r.ok === false) failure = r.error || r.code;
            if (!waiting && failure) {
                alert('Your change did not save: ' + failure + '. Reload and try again.');
                failure = null;
            }
            return load();
        });
        return writes.then(function () {
            return result;
        });
    }

    function save(set) {
        return write({ id: ID, set: set });
    }

    function saveSoon(k, v) {
        clearTimeout(timers[k]);
        timers[k] = setTimeout(function () {
            var o = {};
            o[k] = v;
            save(o);
        }, 250);
    }

    function act(a, extra) {
        var b = { id: ID, action: a };
        for (var k in extra || {}) b[k] = extra[k];
        return write(b);
    }

    /* ---- timer ---- */
    function startMins(m) {
        m = Number(m || $('mins').value) || 0;
        if (m <= 0) return;
        $('mins').value = m;
        act('start', { ms: m * 60000, set: { lastMinutes: m } });
    }

    function parts(t, tz) {
        var o = {};
        new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            hour: 'numeric',
            minute: 'numeric',
            hour12: false
        })
            .formatToParts(new Date(t))
            .forEach(function (p) {
                o[p.type] = Number(p.value);
            });
        return { y: o.year, mo: o.month - 1, d: o.day, h: o.hour % 24, mi: o.minute };
    }

    function zoned(y, mo, d, h, mi, tz) {
        var guess = Date.UTC(y, mo, d, h, mi),
            p = parts(guess, tz),
            asUtc = Date.UTC(p.y, p.mo, p.d, p.h, p.mi);
        return guess - (asUtc - guess);
    }

    function startClock() {
        var v = $('clock').value,
            tz = $('tz').value;
        if (!v) return alert('Pick a time first.');
        var hm = v.split(':'),
            now = clock(),
            p = parts(now, tz),
            t = zoned(p.y, p.mo, p.d, Number(hm[0]), Number(hm[1]), tz);
        if (t <= now) t = zoned(p.y, p.mo, p.d + 1, Number(hm[0]), Number(hm[1]), tz);
        act('start', { endsAt: t, set: { lastTime: v, lastTz: tz } });
    }

    var DO = {
        startMins: function () {
            startMins();
        },

        startClock: startClock,
        pauseResume: function () {
            if (C) act(C.status === 'paused' ? 'resume' : 'pause');
        }
    };
    all('[data-do]').forEach(function (b) {
        b.onclick = DO[b.getAttribute('data-do')];
    });
    all('[data-min]').forEach(function (b) {
        b.onclick = function () {
            startMins(b.getAttribute('data-min'));
        };
    });
    all('[data-add]').forEach(function (b) {
        b.onclick = function () {
            act('addTime', { ms: Number(b.getAttribute('data-add')) });
        };
    });
    all('[data-act]').forEach(function (b) {
        b.onclick = function () {
            act(b.getAttribute('data-act'));
        };
    });

    /* ---- text, show/hide, size & place ---- */
    function showVal(k, v) {
        var s = document.querySelector('[data-v="' + k + '"]');
        if (s) s.textContent = v + (s.getAttribute('data-u') || '');
    }

    all('[data-k]').forEach(function (el) {
        var k = el.getAttribute('data-k');
        if (el.type === 'range')
            el.oninput = function () {
                showVal(k, el.value);
                saveSoon(k, Number(el.value));
            };

        else if (el.tagName === 'SELECT')
            el.onchange = function () {
                var o = {};
                o[k] = el.value;
                save(o);
            };

        else
            el.oninput = function () {
                saveSoon(k, el.value);
            };
    });
    $('textDefault').onclick = function () {
        save({
            heading: ORIGINAL.heading,
            endText: ORIGINAL.endText,
            endSub: ORIGINAL.endSub
        }).then(fill);
    };

    all('[data-spot]').forEach(function (b) {
        b.onclick = function () {
            var v = b.getAttribute('data-spot').split(',');
            save({ x: Number(v[0]), y: Number(v[1]), scale: Number(v[2]) }).then(fill);
        };
    });

    /* ---- effects (saved once the cloud release adds the switches) ---- */
    all('[data-fx]').forEach(function (el) {
        el.onchange = function () {
            var o = {};
            o[el.getAttribute('data-fx')] = el.checked;
            save(o);
        };
    });

    function fill() {
        if (!C) return;
        all('[data-k]').forEach(function (el) {
            var k = el.getAttribute('data-k');
            if (C[k] === undefined) return;
            el.value = C[k];
            if (el.type === 'range') showVal(k, C[k]);
        });
        $('mins').value = C.lastMinutes || 5;
        $('clock').value = C.lastTime || '19:00';
        $('tz').value = C.lastTz || 'America/Chicago';
        filled = true;
    }

    function two(n) {
        return (n < 10 ? '0' : '') + n;
    }

    function showLeft() {
        if (!C) return;
        var c = C,
            now = clock(),
            st = c.status,
            left = st === 'running' ? c.endsAt - now : st === 'paused' ? c.leftMs : 0;
        if (st === 'running' && left <= 0) st = 'done';
        var s = Math.max(0, Math.ceil(left / 1000)),
            h = Math.floor(s / 3600),
            m = Math.floor((s % 3600) / 60);
        $('left').textContent =
            st === 'idle'
                ? '--:--'
                : st === 'done'
                ? c.endText
                : (h ? h + ':' + two(m) : m) + ':' + two(s % 60);
        $('state').textContent =
            st === 'running'
                ? 'running'
                : st === 'paused'
                ? 'paused'
                : st === 'done'
                ? 'going live'
                : 'idle';
        $('state').style.background =
            st === 'running'
                ? '#1f4d33'
                : st === 'paused'
                ? '#4d3d1f'
                : st === 'done'
                ? '#4a1f40'
                : '#2a2a35';
        $('pauseBtn').textContent = c.status === 'paused' ? '▶ Resume' : '⏸ Pause';
    }

    function render() {
        var ready = C.fxSnow !== undefined; // false until the cloud release adds the switches
        $('fxWait').className = 'warn' + (ready ? '' : ' on');
        all('[data-fx]').forEach(function (el) {
            el.disabled = !ready;
            el.checked = C[el.getAttribute('data-fx')] !== false;
            el.parentNode.parentNode.className = 'fx' + (ready ? '' : ' disabled');
        });
        var sel = document.activeElement;
        all('select[data-k]').forEach(function (el) {
            if (el !== sel && C[el.getAttribute('data-k')] !== undefined)
                el.value = C[el.getAttribute('data-k')];
        });
        if (!filled) fill();
        showLeft();
    }

    function create() {
        // first visit: make the countdown, then give it the original cookie look
        return write({ add: { name: 'Gingerbread' } }).then(function (r) {
            if (r.ok === false) return;
            if (r.id && r.id !== ID) ID = r.id;
            return save(ORIGINAL);
        });
    }

    var creating = false,
        healed = false;
    function isGeneric(c) {
        return !!c && c.heading === 'STREAM STARTS IN' && c.endSub === '' && c.y === 50;
    }

    function load() {
        return api('/api/countdowns?id=' + encodeURIComponent(ID))
            .then(function (d) {
                $('health').textContent = 'ICB connected';
                $('health').className = 'health';
                if (!d.ok) {
                    if (!creating && /no countdown/i.test(d.error || '')) {
                        creating = true;
                        create();
                    }
                    return;
                }
                if (!healed && isGeneric(d.countdown)) {
                    healed = true; // set up but the original look never landed (panel closed too soon)
                    save(ORIGINAL);
                }
                off = d.now - (window.ICBClock ? window.ICBClock.now() : Date.now());
                C = d.countdown;
                render();
            })
            .catch(function () {
                $('health').textContent = 'ICB offline — run restart-icb-clean.bat';
                $('health').className = 'health offline';
            });
    }

    function scalePrev() {
        $('pf').style.transform = 'scale(' + $('prev').clientWidth / 1920 + ')';
    }

    var link = location.origin + '/gingerbread-starting.html';
    $('url').value = link;
    $('pf').src = '/gingerbread-starting.html';
    $('copyBtn').onclick = function () {
        $('url').select();
        try {
            navigator.clipboard.writeText(link);
        } catch (e) {
            document.execCommand('copy');
        }
    };

    window.addEventListener('resize', scalePrev);
    scalePrev();
    setInterval(showLeft, 250);
    load();
    setInterval(load, 3000);
})();
