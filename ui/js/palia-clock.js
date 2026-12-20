(function () {
    var D = null,
        off = 0,
        last = null,
        prevH = null,
        ringUntil = 0,
        ringBig = false,
        heldId = 0,
        heldCount = 0,
        started = false;
    function $(x) {
        return document.getElementById(x);
    }

    function paliaHours(ms) {
        var d = new Date(ms),
            m = d.getUTCMinutes() + d.getUTCSeconds() / 60 + d.getUTCMilliseconds() / 60000;
        return (((6 + (m - 15) / 2.5) % 24) + 24) % 24;
    }

    function two(n) {
        return (n < 10 ? '0' : '') + n;
    }

    function fmt(h, m, t24) {
        if (t24) return two(h) + ':' + two(m);
        var hh = h % 12 === 0 ? 12 : h % 12;
        return hh + ':' + two(m) + ' ' + (h < 12 ? 'AM' : 'PM');
    }

    function tval(t) {
        var p = t.split(':');
        return Number(p[0]) + Number(p[1]) / 60;
    }

    function fit() {
        if (!D) return;
        var W = window.innerWidth,
            H = window.innerHeight;
        if (!W || !H) return;
        var L = D.look,
            w = $('wrap');
        $('card').style.fontSize = (((16 * H) / 1080) * L.scale) / 100 + 'px';
        var cw = w.offsetWidth,
            ch = w.offsetHeight;
        var x = (W * L.x) / 100 - cw / 2,
            y = (H * L.y) / 100 - ch / 2;
        x = Math.max(8, Math.min(W - cw - 8, x));
        y = Math.max(8, Math.min(H - ch - 8, y));
        w.style.left = x + 'px';
        w.style.top = y + 'px';
    }

    window.onresize = fit;
    var actx = null;
    // Each sound is a list of [frequency, start seconds, length seconds] notes plus a wave shape.
    var SOUNDS = {
        chime: {
            type: 'sine',
            notes: [
                [784, 0, 0.9],
                [988, 0.16, 0.9],
                [1175, 0.32, 0.9],
                [1568, 0.48, 0.9]
            ]
        },
        bell: {
            type: 'triangle',
            notes: [
                [880, 0, 1.6],
                [1318, 0, 1.6],
                [880, 0.7, 1.6],
                [1318, 0.7, 1.6]
            ]
        },
        beep: {
            type: 'square',
            notes: [
                [880, 0, 0.15],
                [880, 0.25, 0.15],
                [880, 0.5, 0.15]
            ]
        }
    };
    function chime(which) {
        // the "Chime sound" switch on the dashboard is the master mute for every alarm
        if (!D || !D.sound || which === 'none') return;
        var set = SOUNDS[which] || SOUNDS.chime;
        try {
            actx = actx || new (window.AudioContext || window.webkitAudioContext)();
            var v = ((D.volume || 60) / 100) * (which === 'beep' ? 0.12 : 0.25);
            for (var i = 0; i < set.notes.length; i++)
                (function (n) {
                    var o = actx.createOscillator(),
                        g = actx.createGain(),
                        t = n[1],
                        end = t + n[2];
                    o.type = set.type;
                    o.frequency.value = n[0];
                    g.gain.setValueAtTime(0, actx.currentTime + t);
                    g.gain.linearRampToValueAtTime(v, actx.currentTime + t + 0.02);
                    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + end);
                    o.connect(g);
                    g.connect(actx.destination);
                    o.start(actx.currentTime + t);
                    o.stop(actx.currentTime + end + 0.05);
                })(set.notes[i]);
        } catch (e) {}
    }

    function ring(ev, silent) {
        // a "stays on" alarm keeps the screen; a normal alarm that rings meanwhile only makes its sound
        if (!ev.sticky && heldCount > 0) {
            if (!silent) chime(ev.sound);
            return;
        }
        var color = ev.color || '';
        $('ringT').innerHTML =
            '<span class="bell">' +
            (ev.icon || '🔔') +
            '</span> ' +
            (ev.time ? ev.time + ' — ' : '');
        $('ringT').appendChild(document.createTextNode(ev.label || ''));
        $('ringS').textContent = 'Palia time alarm';
        if (ev.sticky) heldId = ev.id;
        $('ringT').style.color = color;
        $('ring').style.borderColor = color;
        $('ring').style.background = color ? 'rgba(0,0,0,.35)' : '';
        $('bigI').textContent = ev.icon || '🔔';
        $('bigT').textContent = ev.label || '';
        $('bigS').textContent = ev.time ? 'Palia time ' + ev.time : 'Palia time alarm';
        $('bigT').style.color = color;
        $('bigBox').style.borderColor = color;
        ringBig = ev.popup === 'big';
        ringUntil = Date.now() + (ev.bannerSec || D.bannerSec || 8) * 1000;
        if (!silent) chime(ev.sound);
    }

    // alarms set to "stay on stream until I turn it off": shown for as long as the server holds them
    function syncHeld(held) {
        var top = held.length ? held[held.length - 1] : null;
        heldCount = held.length;
        if (!top) {
            if (heldId) {
                heldId = 0;
                ringUntil = 0;
            }
            return;
        }
        if (heldId !== top.id) ring(top, true);
        heldId = top.id;
        var more = held.length > 1 ? ' · +' + (held.length - 1) + ' more' : '';
        $('ringS').textContent = 'Palia time alarm' + more;
        $('bigS').textContent = (top.time ? 'Palia time ' + top.time : 'Palia time alarm') + more;
    }

    function untilText(ms) {
        var s = Math.max(0, Math.ceil(ms / 1000));
        if (s >= 86400) return Math.floor(s / 86400) + 'd ' + Math.floor((s % 86400) / 3600) + 'h';
        if (s >= 3600) return Math.floor(s / 3600) + 'h ' + two(Math.floor((s % 3600) / 60)) + 'm';
        return Math.floor(s / 60) + ':' + two(s % 60);
    }

    function drawList(rows, now, t24) {
        var box = $('list');
        box.style.display = rows.length ? 'block' : 'none';
        while (box.children.length > rows.length) box.removeChild(box.lastChild);
        while (box.children.length < rows.length) {
            var el = document.createElement('span');
            el.className = 'li';
            el.innerHTML =
                '<span class="ic"></span> <span class="tx"></span> <span class="lt"></span>';
            box.appendChild(el);
        }
        for (var i = 0; i < rows.length; i++) {
            var tp = rows[i].time.split(':'),
                li = box.children[i];
            li.children[0].textContent = rows[i].icon || '⏰';
            li.children[1].textContent = rows[i].label || 'Alarm';
            li.children[2].textContent =
                '· ' +
                fmt(Number(tp[0]), Number(tp[1]), t24) +
                ' · in ' +
                untilText(rows[i].nextAt - now);
        }
    }

    // The cloud sends each alarm's next ring time and list switch. Until the cloud has the newest
    // release it does not, so work them out here (same Palia time rule, one-time alarms use `until`).
    function fillAlarmDefaults(alarms, nowMs) {
        for (var i = 0; i < alarms.length; i++) {
            var a = alarms[i];
            if (a.listed === undefined) a.listed = !!a.once;
            if (a.nextAt !== undefined) continue;
            if (a.once && a.until) {
                a.nextAt = a.until > nowMs ? a.until : 0;
                continue;
            }
            var p = a.time.split(':'),
                dh = (Number(p[0]) + Number(p[1]) / 60 - paliaHours(nowMs) + 24) % 24;
            if (dh < 1 / 240) dh += 24;
            a.nextAt = nowMs + dh * 150000;
        }
    }

    function tick() {
        if (!D) return;
        var L = D.look,
            now = Date.now() + off,
            ph = paliaHours(now),
            h = Math.floor(ph),
            m = Math.floor((ph % 1) * 60);
        $('wrap').style.opacity = D.visible ? 1 : 0;
        var theme = localTheme || L.theme;
        $('card').className = theme === 'night' ? '' : theme;
        $('big').className = theme === 'xmas' ? 'xmas' : '';
        $('title').textContent = D.title || 'Palia Time';
        var t = fmt(h, m, L.show24h),
            sp = t.indexOf(' ');
        $('time').innerHTML =
            sp > 0 ? t.slice(0, sp) + '<small>' + t.slice(sp + 1) + '</small>' : t;
        var rd = new Date(now);
        $('real').textContent =
            'Real time ' +
            rd.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) +
            ' · new Palia day in ' +
            Math.ceil(((24 - ph + 6) % 24 || 24) * 2.5) +
            ' min';
        $('real').style.display = L.showReal ? '' : 'none';
        var day = ph >= 6 && ph < 18;
        $('orbI').textContent = day ? '☀️' : '🌙';
        $('sky').style.background = day
            ? ph < 8 || ph >= 16
                ? 'linear-gradient(180deg,#fb923c,#fde68a)'
                : 'linear-gradient(180deg,#38bdf8,#bae6fd)'
            : 'linear-gradient(180deg,#0f172a,#4338ca)';
        $('pin').style.left = (ph / 24) * 100 + '%';
        $('bar').style.display = $('pin').style.display = L.showDayBar ? '' : 'none';
        document.querySelector('.ticks').style.display = L.showDayBar ? '' : 'none';
        // next alarm: the server works out when each one rings next (repeat rules, weekdays)
        var best = null,
            bestAt = 0;
        for (var i = 0; i < D.alarms.length; i++) {
            var a = D.alarms[i];
            if (!a.on || !a.nextAt) continue;
            if (!best || a.nextAt < bestAt) {
                bestAt = a.nextAt;
                best = a;
            }
        }
        // the alarm list: every set alarm marked "show until it rings", soonest first
        var rows = [];
        if (L.showAlarms !== false)
            for (var k = 0; k < D.alarms.length; k++) {
                var al = D.alarms[k];
                if (al.on && al.listed && al.nextAt > now) rows.push(al);
            }
        rows.sort(function (x, y) {
            return x.nextAt - y.nextAt;
        });
        rows = rows.slice(0, L.alarmCount || 5);
        drawList(rows, now, L.show24h);
        if (best && L.showNext && !rows.length) {
            var secs = Math.max(0, Math.ceil((bestAt - now) / 1000)),
                tp = best.time.split(':');
            $('next').innerHTML =
                (best.icon || '⏰') +
                ' <span></span> · <b>' +
                fmt(Number(tp[0]), Number(tp[1]), L.show24h) +
                '</b> · in ' +
                Math.floor(secs / 60) +
                ':' +
                two(secs % 60);
            $('next').children[0].textContent = best.label || 'Alarm';
            $('next').style.display = '';
        } else $('next').style.display = 'none';
        var showing = heldCount > 0 || Date.now() < ringUntil;
        $('ring').style.display = showing && !ringBig ? 'block' : 'none';
        $('big').style.display = showing && ringBig ? 'block' : 'none';
        fit();
    }

    var localTheme = '';
    function pollTheme() {
        var t = new XMLHttpRequest();
        t.open('GET', '/api/clock-theme?t=' + Date.now(), true);
        t.timeout = 3000;
        t.onreadystatechange = function () {
            if (t.readyState !== 4 || t.status !== 200) return;
            try {
                localTheme = JSON.parse(t.responseText).theme || '';
            } catch (e) {}
        };
        t.send();
    }

    function poll() {
        pollTheme();
        var x = new XMLHttpRequest();
        x.open(
            'GET',
            '/api/paliaclock?since=' + (started ? last : 999999999) + '&t=' + Date.now(),
            true
        );
        x.timeout = 4000;
        x.onreadystatechange = function () {
            if (x.readyState !== 4) return;
            if (x.status === 200) {
                try {
                    var d = JSON.parse(x.responseText);
                    D = d;
                    fillAlarmDefaults(d.alarms || [], d.now || Date.now());
                    off = window.ICBClock ? window.ICBClock.now() - Date.now() : d.now - Date.now();
                    if (!started) {
                        last = d.last;
                        started = true;
                    } else {
                        for (var i = 0; i < d.events.length; i++)
                            if (d.events[i].id > last) {
                                last = d.events[i].id;
                                if (d.events[i].kind === 'dismiss') ringUntil = 0;
                                else ring(d.events[i]);
                            }
                        if (d.last < last) last = d.last;
                    }
                    syncHeld(d.held || []);
                    tick();
                } catch (e) {}
            }
            setTimeout(poll, 1500);
        };

        x.send();
    }

    setInterval(tick, 250);
    poll();
})();
