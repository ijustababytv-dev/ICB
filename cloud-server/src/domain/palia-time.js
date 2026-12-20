'use strict';

const mDomainValidation = require('./validation');
const mDomainTimezone = require('./timezone');

const MAX_ALARMS = 500;
const HOUR_MS = 3600000;
const REPEATS = ['daily', 'once', 'every'];
const SOUNDS = ['', 'chime', 'bell', 'beep', 'none'];
const POPUPS = ['banner', 'big'];

/** Map real UTC minutes to the 24-hour Palia day, which repeats every real hour. */
function paliaHours(ms) {
    // 0..24 decimal Palia hour for a real time
    const d = new Date(ms);
    const m = d.getUTCMinutes() + d.getUTCSeconds() / 60 + d.getUTCMilliseconds() / 60000;
    return (((6 + (m - 15) / 2.5) % 24) + 24) % 24;
}

/** Whole number inside [lo, hi]; the fallback for anything that is not a number. */
function clampInt(value, lo, hi, fallback) {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

/** Real weekdays (0 = Sunday .. 6 = Saturday) an alarm is limited to; empty means every day. */
function cleanWeekdays(raw) {
    const days = Array.isArray(raw) ? raw.map(Number) : [];
    return [...new Set(days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
}

/** Normalize one alarm: clamp the clock, trim the text, and keep every option inside its range. */
function pcCleanAlarm(a, i) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(a.time || ''));
    const h = m ? Math.min(23, Number(m[1])) : 6,
        mi = m ? Math.min(59, Number(m[2])) : 0;
    const repeat = REPEATS.includes(a.repeat) ? a.repeat : a.once ? 'once' : 'daily';
    const color = String(a.color || '').trim();
    return {
        id: mDomainValidation.cleanString(a.id).slice(0, 20) || `a${Date.now().toString(36)}${i}`,
        time: `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`,
        label: mDomainValidation.cleanString(a.label).slice(0, 80),
        icon: mDomainValidation.cleanString(a.icon).slice(0, 8),
        on: a.on !== false,
        repeat,
        once: repeat === 'once',
        every: clampInt(a.every, 2, 24, 2),
        anchor: Math.floor(Number(a.anchor)) || 0,
        weekdays: cleanWeekdays(a.weekdays),
        color: /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : '',
        sound: SOUNDS.includes(a.sound) ? a.sound : '',
        bannerSec: a.bannerSec ? clampInt(a.bannerSec, 2, 60, 0) : 0,
        popup: POPUPS.includes(a.popup) ? a.popup : 'banner',
        sticky: !!a.sticky,
        // shown in the on-stream alarm list until it rings (one-time alarms and timers by default)
        listed: a.listed === undefined ? repeat === 'once' : !!a.listed,
        until: Number(a.until) || 0
    };
}

/** Only real timezone names are kept (the dashboard sends the streamer's own). */
function pcCleanTz(tz) {
    return typeof tz === 'string' && mDomainTimezone.etValidTz(tz) ? tz : '';
}

/** Schedule the next Palia clock occurrence; an exact match waits until the following day. */
function pcUntil(time, from) {
    // real ms epoch of the next time the Palia clock shows HH:MM
    const [h, m] = time.split(':').map(Number),
        now = paliaHours(from);
    let dh = (h + m / 60 - now + 24) % 24;
    if (dh < 1 / 240) dh += 24;
    return from + dh * 2.5 * 60000;
}

/** The Palia clock reading ("HH:MM") at a real moment. */
function pcTimeAt(ms) {
    const ph = paliaHours(ms);
    return `${String(Math.floor(ph)).padStart(2, '0')}:${String(Math.floor((ph % 1) * 60)).padStart(
        2,
        '0'
    )}`;
}

/**
 * Does the alarm ring at this occurrence? Every Palia day starts at :00 real time, so a Palia
 * day number is the whole real hour; weekdays are the streamer's own (timezone tz).
 */
function pcOccurs(alarm, ms, tz) {
    if (Array.isArray(alarm.weekdays) && alarm.weekdays.length) {
        const offset = tz && mDomainTimezone.etValidTz(tz) ? mDomainTimezone.etOffset(ms, tz) : 0;
        if (!alarm.weekdays.includes(new Date(ms + offset).getUTCDay())) return false;
    }
    if (alarm.repeat === 'every') {
        const n = clampInt(alarm.every, 2, 24, 2);
        const days = Math.floor(ms / HOUR_MS) - (Number(alarm.anchor) || 0);
        if (((days % n) + n) % n !== 0) return false;
    }
    return true;
}

/** The next real moment the alarm rings after `from`, or 0 when it never will. */
function pcNextAt(alarm, from, tz) {
    if (alarm.repeat === 'once' && alarm.until) return alarm.until > from ? alarm.until : 0;
    let at = pcUntil(alarm.time, from);
    for (let i = 0; i < 1500; i++, at += HOUR_MS) if (pcOccurs(alarm, at, tz)) return at;
    return 0;
}

Object.assign(exports, {
    MAX_ALARMS,
    pcCleanAlarm,
    pcCleanTz,
    pcUntil,
    pcTimeAt,
    pcOccurs,
    pcNextAt,
    paliaHours
});
