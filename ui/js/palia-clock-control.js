function $(id) {
    return document.getElementById(id);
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

function post(b) {
    return api('/api/paliaclock', b).then(function () {
        load();
    });
}

function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
}

$('url').value = location.origin + '/palia-clock.html';
function copyUrl() {
    $('url').select();
    try {
        navigator.clipboard.writeText($('url').value);
    } catch (e) {
        document.execCommand('copy');
    }
}

function scalePrev() {
    $('pf').style.transform = 'scale(' + $('prev').clientWidth / 1920 + ')';
}

window.addEventListener('resize', scalePrev);
scalePrev();
function paliaHours(ms) {
    var d = new Date(ms),
        m = d.getUTCMinutes() + d.getUTCSeconds() / 60 + d.getUTCMilliseconds() / 60000;
    return (((6 + (m - 15) / 2.5) % 24) + 24) % 24;
}

function two(n) {
    return (n < 10 ? '0' : '') + n;
}

function fmt(h, m) {
    var hh = h % 12 === 0 ? 12 : h % 12;
    return hh + ':' + two(m) + ' ' + (h < 12 ? 'AM' : 'PM');
}

var D = null,
    off = 0,
    A = [],
    dirty = false,
    filled = false,
    timers = {};
function o1(k, v) {
    var o = {};
    o[k] = v;
    return o;
}

function showVal(k, v) {
    var s = document.querySelector('[data-v="' + k + '"]');
    if (s) s.textContent = v + (s.getAttribute('data-u') || '');
}

[].forEach.call(document.querySelectorAll('[data-s]'), function (el) {
    var k = el.getAttribute('data-s');
    if (el.type === 'checkbox')
        el.onchange = function () {
            post({ set: o1(k, el.checked) });
        };
    else if (el.type === 'range')
        el.oninput = function () {
            showVal(k, el.value);
            clearTimeout(timers[k]);
            timers[k] = setTimeout(function () {
                post({ set: o1(k, Number(el.value)) });
            }, 200);
        };
    else
        el.oninput = function () {
            clearTimeout(timers[k]);
            timers[k] = setTimeout(function () {
                post({ set: o1(k, el.value) });
            }, 300);
        };
});
[].forEach.call(document.querySelectorAll('[data-l]'), function (el) {
    var k = el.getAttribute('data-l');
    if (el.type === 'checkbox')
        el.onchange = function () {
            post({ set: { look: o1(k, el.checked) } });
        };
    else if (el.type === 'range')
        el.oninput = function () {
            showVal(k, el.value);
            clearTimeout(timers[k]);
            timers[k] = setTimeout(function () {
                post({ set: { look: o1(k, Number(el.value)) } });
            }, 200);
        };
    else
        el.onchange = function () {
            post({ set: { look: o1(k, el.value) } });
        };
});

// Christmas is a local override (the cloud does not know it yet)
var themeSel = document.querySelector('[data-l="theme"]');
var themeSynced = false;
themeSel.onchange = function () {
    var xmas = themeSel.value === 'xmas';
    api('/api/clock-theme', { theme: xmas ? 'xmas' : '' });
    if (!xmas) post({ set: { look: { theme: themeSel.value } } });
};

// alarms
var HOURS = '';
for (var h = 1; h <= 12; h++) HOURS += '<option>' + h + '</option>';
var MINS = '';
for (var m = 0; m < 60; m++) MINS += '<option>' + two(m) + '</option>';
function split(t) {
    var p = t.split(':'),
        h = Number(p[0]),
        mi = Number(p[1]);
    return { h12: h % 12 === 0 ? 12 : h % 12, m: two(mi), pm: h >= 12 };
}

function join(h12, m, pm) {
    var h = (Number(h12) % 12) + (pm ? 12 : 0);
    return two(h) + ':' + m;
}

function drawAlarms() {
    $('alarms').innerHTML =
        A.map(function (a, i) {
            var s = split(a.time);
            return (
                '<div class="alrow"><div class="al"><label class="sw" title="On/off"><input type="checkbox"' +
                (a.on ? ' checked' : '') +
                ' onchange="A[' +
                i +
                '].on=this.checked;touch(' +
                i +
                ')"><span></span></label>' +
                '<select onchange="setT(' +
                i +
                ',this.value,null,null)">' +
                HOURS.replace('<option>' + s.h12 + '<', '<option selected>' + s.h12 + '<') +
                '</select>:' +
                '<select onchange="setT(' +
                i +
                ',null,this.value,null)">' +
                MINS.replace('<option>' + s.m + '<', '<option selected>' + s.m + '<') +
                '</select>' +
                '<select onchange="setT(' +
                i +
                ",null,null,this.value==='PM')\"><option" +
                (s.pm ? '' : ' selected') +
                '>AM</option><option' +
                (s.pm ? ' selected' : '') +
                '>PM</option></select>' +
                '<input type="text" value="' +
                esc(a.icon) +
                '" style="width:48px" oninput="A[' +
                i +
                '].icon=this.value;touch(' +
                i +
                ')">' +
                '<input type="text" value="' +
                esc(a.label) +
                '" placeholder="Message" style="flex:1;min-width:140px" oninput="A[' +
                i +
                '].label=this.value;touch(' +
                i +
                ')">' +
                '<span class="in" data-i="' +
                i +
                '"></span>' +
                '<button class="btn-sm btn-danger" onclick="A.splice(' +
                i +
                ',1);drawAlarms();mark()">✕</button></div>' +
                alarmOptions(a, i) +
                '</div>'
            );
        }).join('') || '<div class="note">No alarms yet.</div>';
    if (typeof tickNow === 'function') tickNow(); // fill the "next in" text right away
}

function setT(i, h12, m, pm) {
    var s = split(A[i].time);
    A[i].time = join(h12 || s.h12, m || s.m, pm === null ? s.pm : pm);
    touch(i);
}

function mark() {
    dirty = true;
    $('aNote').textContent = 'Not saved yet';
}

function addAlarm(t, label, icon) {
    A.push({
        id: '',
        time: t || '06:00',
        label: label || '',
        icon: icon || '⏰',
        on: true,
        once: false,
        repeat: 'daily',
        every: 2,
        weekdays: [],
        color: '',
        sound: '',
        popup: 'banner',
        sticky: false,
        listed: true,
        bannerSec: 0
    });
    drawAlarms();
    mark();
}

function saveAlarms() {
    api('/api/paliaclock', { alarms: A, set: { tz: myTz() } })
        .then(function (r) {
            if (!r || r.ok === false) {
                $('aNote').textContent =
                    'Could not save: ' + ((r && (r.error || r.code)) || 'unknown error');
                return;
            }
            dirty = false;
            $('aNote').textContent = 'Saved ✓';
            load();
        })
        .catch(function () {
            $('aNote').textContent = 'Could not save - is ICB running?';
        });
}

function myTz() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch (e) {
        return '';
    }
}

function snooze(min, id) {
    post({ snooze: { minutes: min, id: id } });
}

function dismissRing(id) {
    post({ dismiss: id ? { id: id } : true });
}

// every alarm on stream right now (the ones that stay until dismissed, plus the one that just rang)
function showRinging(d) {
    var items = (d.held || []).slice();
    if (d.ringing) items.push(d.ringing);
    $('ringCard').style.display = items.length ? '' : 'none';
    $('ringTxt').innerHTML = items
        .map(function (r) {
            return (
                '<div class="rr"><span class="rl">' +
                esc((r.icon || '🔔') + ' ' + (r.label || 'Alarm')) +
                (r.sticky ? ' <small>(stays until dismissed)</small>' : '') +
                '</span><button class="btn-sm" onclick="snooze(5,' +
                r.id +
                ')">Snooze 5 min</button><button class="btn-sm" onclick="snooze(10,' +
                r.id +
                ')">Snooze 10 min</button><button class="btn-sm btn-accent" onclick="dismissRing(' +
                r.id +
                ')">Dismiss</button></div>'
            );
        })
        .join('');
}

// the Ringing now card needs to show up quickly, so it has its own faster check
function pollRinging() {
    api('/api/paliaclock')
        .then(showRinging)
        .catch(function () {});
}

function quick() {
    var h = Number($('qh').value) || 1;
    post({ inHours: { hours: h, label: $('ql').value } });
    $('qNote').textContent = 'Rings in ' + h * 2.5 + ' real minutes.';
    $('ql').value = '';
}

// The cloud sends each alarm's next ring time and list switch. Until it has the newest release it
// does not, so work them out here (same Palia time rule, one-time alarms use `until`).
function fillAlarmDefaults(alarms, nowMs) {
    alarms.forEach(function (a) {
        if (a.listed === undefined) a.listed = !!a.once;
        if (a.nextAt !== undefined) return;
        if (a.once && a.until) {
            a.nextAt = a.until > nowMs ? a.until : 0;
            return;
        }
        var p = a.time.split(':'),
            dh = (Number(p[0]) + Number(p[1]) / 60 - paliaHours(nowMs) + 24) % 24;
        if (dh < 1 / 240) dh += 24;
        a.nextAt = nowMs + dh * 150000;
    });
}

function tickNow() {
    var now = Date.now() + off,
        ph = paliaHours(now),
        h = Math.floor(ph),
        m = Math.floor((ph % 1) * 60);
    $('now').textContent = fmt(h, m);
    $('nowSub').textContent =
        (ph >= 6 && ph < 18 ? '☀️ Daytime' : '🌙 Night') +
        ' · real time ' +
        new Date(now).toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
            second: '2-digit'
        });
    [].forEach.call(document.querySelectorAll('.in'), function (el) {
        var a = A[Number(el.getAttribute('data-i'))];
        if (!a) return;
        if (!a.nextAt) {
            el.textContent = dirty ? 'save to see the next ring' : 'no more rings';
            return;
        }
        var secs = Math.max(0, Math.ceil((a.nextAt - now) / 1000)),
            at = new Date(a.nextAt);
        el.textContent =
            'next in ' +
            Math.floor(secs / 60) +
            ':' +
            two(secs % 60) +
            ' (' +
            at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) +
            ' real)';
    });
}

setInterval(tickNow, 500);
function load() {
    return api('/api/paliaclock')
        .then(function (d) {
            D = d;
            off = d.now - Date.now();
            fillAlarmDefaults(d.alarms, d.now);
            $('health').textContent = 'ICB connected';
            $('health').className = 'health';
            [].forEach.call(document.querySelectorAll('[data-s]'), function (el) {
                var k = el.getAttribute('data-s');
                if (el === document.activeElement) return;
                if (el.type === 'checkbox') el.checked = !!d[k];
                else if (!filled) {
                    el.value = d[k];
                    if (el.type === 'range') showVal(k, d[k]);
                }
            });
            [].forEach.call(document.querySelectorAll('[data-l]'), function (el) {
                var k = el.getAttribute('data-l');
                if (el === document.activeElement) return;
                if (el.type === 'checkbox') el.checked = !!d.look[k];
                else if (!filled) {
                    el.value = d.look[k];
                    if (el.type === 'range') showVal(k, d.look[k]);
                }
            });
            filled = true;
            if (!themeSynced) {
                themeSynced = true;
                fetch('/api/clock-theme')
                    .then(function (r) {
                        return r.json();
                    })
                    .then(function (t) {
                        if (t.theme) themeSel.value = t.theme;
                    })
                    .catch(function () {});
            }
            showRinging(d);
            if (d.look && d.look.tz !== myTz() && myTz()) post({ set: { tz: myTz() } });
            if (!dirty) {
                A = JSON.parse(JSON.stringify(d.alarms));
                drawAlarms();
            }
        })
        .catch(function () {
            $('health').textContent = 'ICB offline — run restart-icb-clean.bat';
            $('health').className = 'health offline';
        });
}

load();
setInterval(load, 4000);
setInterval(pollRinging, 1500);
