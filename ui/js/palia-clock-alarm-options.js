// Second line of each alarm on the Palia Clock dashboard: repeat, weekdays, colour, sound, look, Test.
// Plain functions that use the page's alarm list `A` and helpers from palia-clock-control.js.
var DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
var DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function opts(list, current) {
    return list
        .map(function (o) {
            return (
                '<option value="' +
                o[0] +
                '"' +
                (o[0] === current ? ' selected' : '') +
                '>' +
                o[1] +
                '</option>'
            );
        })
        .join('');
}

// the second line of an alarm: repeat, weekdays, colour, sound, look and a Test button
function alarmOptions(a, i) {
    var wd = DAYS.map(function (d, k) {
        var on = (a.weekdays || []).indexOf(k) >= 0;
        return (
            '<label class="wd' +
            (on ? ' on' : '') +
            '" title="' +
            DAY_NAMES[k] +
            '"><input type="checkbox"' +
            (on ? ' checked' : '') +
            ' onchange="setDay(' +
            i +
            ',' +
            k +
            ',this.checked)">' +
            d +
            '</label>'
        );
    }).join('');
    return (
        '<div class="al2"><span class="note">Repeat</span>' +
        '<select onchange="setRepeat(' +
        i +
        ',this.value)">' +
        opts(
            [
                ['daily', 'Every Palia day'],
                ['every', 'Every few Palia days'],
                ['once', 'Once']
            ],
            a.repeat
        ) +
        '</select>' +
        (a.repeat === 'every'
            ? '<span class="note">every</span><input type="number" min="2" max="24" style="width:60px" value="' +
              (a.every || 2) +
              '" oninput="setEvery(' +
              i +
              ',this.value)"><span class="note">Palia days</span>'
            : '') +
        '<span class="note" title="Leave all off for every day">Only on</span>' +
        '<span class="wds">' +
        wd +
        '</span>' +
        '<span class="note">Colour</span><input type="color" value="' +
        (a.color || '#fde68a') +
        '" oninput="touch(' +
        i +
        ');A[' +
        i +
        '].color=this.value">' +
        '<button class="btn-sm" title="Use the normal colour" onclick="A[' +
        i +
        "].color='';drawAlarms();mark()\">default</button>" +
        '<span class="note">Sound</span><select onchange="touch(' +
        i +
        ');A[' +
        i +
        '].sound=this.value">' +
        opts(
            [
                ['', 'Default chime'],
                ['chime', 'Chime'],
                ['bell', 'Bell'],
                ['beep', 'Beeps'],
                ['none', 'Silent']
            ],
            a.sound || ''
        ) +
        '</select>' +
        '<span class="note">Shows</span><select onchange="touch(' +
        i +
        ');A[' +
        i +
        '].popup=this.value">' +
        opts(
            [
                ['banner', 'Banner on the clock'],
                ['big', 'Big pop-up']
            ],
            a.popup || 'banner'
        ) +
        '</select>' +
        '<input type="number" min="0" max="60" style="width:64px" placeholder="secs" title="How long it shows (blank = the default)" value="' +
        (a.bannerSec || '') +
        '" oninput="touch(' +
        i +
        ');A[' +
        i +
        '].bannerSec=Number(this.value)||0"><span class="note">sec</span>' +
        '<label class="stay" title="Lists this alarm on the stream clock, with a countdown, until it rings"><input type="checkbox"' +
        (a.listed ? ' checked' : '') +
        ' onchange="touch(' +
        i +
        ');A[' +
        i +
        '].listed=this.checked"> Show on stream until it rings</label>' +
        '<label class="stay" title="Keeps the alarm on stream until you dismiss it on the dashboard"><input type="checkbox"' +
        (a.sticky ? ' checked' : '') +
        ' onchange="touch(' +
        i +
        ');A[' +
        i +
        '].sticky=this.checked"> Stay on stream until I dismiss</label>' +
        '<button class="btn-sm" onclick="testAlarm(' +
        i +
        ')">🔔 Test</button></div>'
    );
}

function touch(i) {
    A[i].nextAt = 0;
    mark();
}

function setRepeat(i, v) {
    A[i].repeat = v;
    A[i].once = v === 'once';
    if (v === 'every') A[i].anchor = Math.floor((Date.now() + off) / 3600000);
    touch(i);
    drawAlarms();
}

function setEvery(i, v) {
    A[i].every = Math.max(2, Math.min(24, Math.round(Number(v)) || 2));
    A[i].anchor = Math.floor((Date.now() + off) / 3600000);
    touch(i);
}

function setDay(i, k, on) {
    var days = (A[i].weekdays || []).filter(function (d) {
        return d !== k;
    });
    if (on) days.push(k);
    A[i].weekdays = days.sort();
    touch(i);
    drawAlarms();
}

function testAlarm(i) {
    api('/api/paliaclock', { test: A[i] });
}
