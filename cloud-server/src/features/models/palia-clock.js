'use strict';

/** Construct a transaction-scoped feature model with injected state and side effects. */
module.exports = function createModel(context, exports) {
    const Date = context.Date;
    const Math = context.Math;
    const console = context.logger;
    const path = require('node:path');
    const { URL } = require('node:url');
    const mConfig = context.config;
    const mStorage = context.storage;
    const mEvents = context.events;
    const mHttpResponse = context.response;
    const mHttpBody = context.body;
    const mDomainValidation = require('../../domain/validation');
    const mDomainPaliaTime = require('../../domain/palia-time');

    // ---------------------------------------------------------------------------
    // PALIA CLOCK (Baby, 2026-10-19). In-game Palia clock + alarms for stream, like
    // https://ghervis.github.io/palia-time-notifier/ . Palia time comes straight from the real clock:
    // one Palia day = one real hour, one Palia hour = 2.5 real minutes, and it is 6:00 AM in Palia at
    // :15 past every real hour (UTC). Same formula as that site (STEADY_DAILY_MINUTE 15, start hour 6).
    //   - Overlay /palia-clock.html, dashboard /palia-clock-control.html, data/paliaclock.json.
    //   - Alarms fire every Palia day (= every real hour) unless set to "once" or "every N Palia days";
    //     an alarm can also be limited to real weekdays, and has its own colour, sound, banner length
    //     and pop-up style (2026-12-20). A ringing alarm can be snoozed or dismissed from the dashboard.
    // ---------------------------------------------------------------------------
    const PC_FILE = path.join(mConfig.DATA_DIR, 'paliaclock.json');

    /** Create independent initial palia clock settings for first-run or missing saved fields. */
    function pcDefaults() {
        return {
            visible: true,
            title: 'Palia Time',
            bannerSec: 8,
            sound: true,
            volume: 60,
            alarms: [
                {
                    id: 'a1',
                    time: '06:00',
                    label: 'A new day in Palia!',
                    icon: '🌅',
                    on: true,
                    once: false
                },
                {
                    id: 'a2',
                    time: '18:00',
                    label: 'Evening in Palia',
                    icon: '🌇',
                    on: false,
                    once: false
                },
                { id: 'a3', time: '00:00', label: 'Midnight', icon: '🌙', on: false, once: false }
            ],
            look: {
                theme: 'night',
                tz: '',
                scale: 100,
                x: 88,
                y: 8,
                show24h: false,
                showReal: true,
                showNext: true,
                showAlarms: true,
                alarmCount: 5,
                showDayBar: true
            },
            seq: 1
        };
    }

    /** Restore palia clock state from disk and supply defaults for missing fields. */
    function pcLoad() {
        const raw = mStorage.readJson(PC_FILE, null) || {},
            d = pcDefaults();
        return {
            ...d,
            ...raw,
            look: { ...d.look, ...(raw.look || {}) },
            alarms: (Array.isArray(raw.alarms) ? raw.alarms : d.alarms).map(
                mDomainPaliaTime.pcCleanAlarm
            )
        };
    }

    let pc = pcLoad(),
        pcEvents = [],
        lastRing = null,
        held = [],
        lastAlarmCheck = 0;
    /** Persist operator changes to the palia clock state file. */
    function pcSave() {
        mStorage.writeJson(PC_FILE, pc);
        mEvents.broadcast('paliaclock', { ok: true });
    }

    /** The stream event for an alarm that is ringing (shared by real alarms and the Test button). */
    function ringEvent(fields, at) {
        const event = {
            id: pc.seq++,
            kind: 'ring',
            label: fields.label,
            icon: fields.icon,
            time: fields.time || '',
            color: fields.color || '',
            sound: fields.sound || '',
            popup: fields.popup || 'banner',
            bannerSec: fields.bannerSec || 0,
            sticky: !!fields.sticky,
            at,
            expires_at: at + 15000
        };
        if (fields.occurrence_id) event.occurrence_id = fields.occurrence_id;
        lastRing = event;
        // a "stays on" alarm is held on stream until she dismisses (or snoozes) it
        if (event.sticky) held = [...held, event].slice(-10);
        return event;
    }

    /** Hide one ringing alarm on stream (by event id), or every ringing alarm when no id is given. */
    function dismissRing(id) {
        const hit = (event) => !id || event.id === id;
        if (lastRing && hit(lastRing)) lastRing.dismissed = true;
        held = held.filter((event) => !hit(event));
        const at = Date.now();
        pcEvents.push({
            id: pc.seq++,
            kind: 'dismiss',
            target: id || 0,
            at,
            expires_at: at + 15000
        });
    }

    /** A one-time alarm that rings at a real moment (quick timers and snoozes). */
    function addOnceAlarm(at, fields) {
        pc.alarms.push(
            mDomainPaliaTime.pcCleanAlarm(
                {
                    ...fields,
                    time: mDomainPaliaTime.pcTimeAt(at),
                    repeat: 'once',
                    until: at,
                    id: ''
                },
                pc.alarms.length
            )
        );
    }

    /** Ring due alarms and retire one-time alarms after their occurrence and display grace period. */
    function checkAlarms() {
        // one-time alarms go away once they have rung
        const now = Date.now();
        if (!lastAlarmCheck) lastAlarmCheck = now;
        const windowStart = lastAlarmCheck;
        for (const alarm of pc.alarms) {
            if (!alarm.on) continue;
            const occurrence =
                alarm.repeat === 'once' && alarm.until
                    ? alarm.until
                    : Math.round(mDomainPaliaTime.pcUntil(alarm.time, now) - 3600000);
            if (occurrence > windowStart && occurrence <= now && occurrence > now - 15000) {
                if (!mDomainPaliaTime.pcOccurs(alarm, occurrence, pc.look.tz)) continue;
                const occurrenceId = alarm.id + ':' + occurrence;
                if (pcEvents.some((event) => event.occurrence_id === occurrenceId)) continue;
                pcEvents.push(ringEvent({ ...alarm, occurrence_id: occurrenceId }, occurrence));
                lastAlarmCheck = Math.max(lastAlarmCheck, occurrence);
                pcSave();
            }
        }
        pcEvents = pcEvents
            .filter((event) => (event.expires_at || event.at + 15000) > now)
            .slice(-30);
        held = held.filter((event) => event.at > now - 12 * 3600000); // forgotten ones clear
        const before = pc.alarms.length;
        pc.alarms = pc.alarms.filter(
            (a) => !(a.repeat === 'once' && a.until && a.until + 15000 < now)
        );
        if (pc.alarms.length !== before) pcSave();
    }

    /** Validate and dispatch palia clock API requests, returning client errors for invalid input. */
    async function handlePaliaClockApi(req, res, pathname, method) {
        try {
            if (pathname === '/api/paliaclock' && method === 'GET') {
                const since = Number(new URL(req.url, 'http://x').searchParams.get('since')) || 0;
                const now = Date.now();
                const ringing =
                    lastRing &&
                    !lastRing.dismissed &&
                    !lastRing.sticky &&
                    now < lastRing.at + (lastRing.bannerSec || pc.bannerSec) * 1000
                        ? lastRing
                        : null;
                return mHttpResponse.sendJson(res, 200, {
                    ok: true,
                    ...pc,
                    alarms: pc.alarms.map((a) => ({
                        ...a,
                        nextAt: mDomainPaliaTime.pcNextAt(a, now, pc.look.tz)
                    })),
                    ringing,
                    held,
                    events: pcEvents.filter((e) => e.id > since),
                    last: pc.seq - 1,
                    now: Date.now()
                });
            }
            if (pathname === '/api/paliaclock' && method === 'POST') {
                const b = await mHttpBody.readBody(req),
                    s = b.set || {};
                if (typeof s.title === 'string')
                    pc.title = mDomainValidation.cleanString(s.title).slice(0, 40);
                for (const k of ['visible', 'sound']) if (typeof s[k] === 'boolean') pc[k] = s[k];
                if (s.tz !== undefined) pc.look.tz = mDomainPaliaTime.pcCleanTz(s.tz);
                if (s.bannerSec !== undefined)
                    pc.bannerSec = Math.max(2, Math.min(60, Number(s.bannerSec) || 8));
                if (s.volume !== undefined)
                    pc.volume = Math.max(0, Math.min(100, Number(s.volume) || 0));
                if (s.look) {
                    const L = pc.look,
                        l = s.look;
                    for (const k of ['show24h', 'showReal', 'showNext', 'showAlarms', 'showDayBar'])
                        if (typeof l[k] === 'boolean') L[k] = l[k];
                    for (const [k, lo, hi] of [
                        ['scale', 20, 400],
                        ['alarmCount', 1, 10],
                        ['x', 0, 100],
                        ['y', 0, 100]
                    ])
                        if (l[k] !== undefined && Number.isFinite(Number(l[k])))
                            L[k] = Math.max(lo, Math.min(hi, Number(l[k])));
                    if (['night', 'palia', 'pink', 'glass', 'xmas'].includes(l.theme))
                        L.theme = l.theme;
                }
                if (Array.isArray(b.alarms))
                    pc.alarms = b.alarms
                        .slice(0, mDomainPaliaTime.MAX_ALARMS)
                        .map(mDomainPaliaTime.pcCleanAlarm)
                        .map((a) =>
                            a.repeat === 'once' && !a.until
                                ? { ...a, until: mDomainPaliaTime.pcUntil(a.time, Date.now()) }
                                : a
                        );
                if (b.addAlarm) {
                    const a = mDomainPaliaTime.pcCleanAlarm(
                        { ...b.addAlarm, id: '' },
                        pc.alarms.length
                    );
                    if (a.repeat === 'once') a.until = mDomainPaliaTime.pcUntil(a.time, Date.now());
                    if (pc.alarms.length < mDomainPaliaTime.MAX_ALARMS) pc.alarms.push(a);
                }
                if (b.inHours) {
                    // quick timer: N Palia hours from now
                    const n = Math.max(0.25, Math.min(24, Number(b.inHours.hours) || 1));
                    addOnceAlarm(Date.now() + n * 2.5 * 60000, {
                        label:
                            mDomainValidation.cleanString(b.inHours.label) ||
                            `${n} Palia hour${n === 1 ? '' : 's'} are up!`,
                        icon: '⏰'
                    });
                }
                const snoozed = b.snooze
                    ? b.snooze.id
                        ? [...held, lastRing].find((e) => e && e.id === Number(b.snooze.id))
                        : lastRing
                    : null;
                if (snoozed) {
                    // ring the same alarm again in a few real minutes
                    const minutes = Math.max(1, Math.min(120, Number(b.snooze.minutes) || 5));
                    addOnceAlarm(Date.now() + minutes * 60000, snoozed);
                    dismissRing(snoozed.id);
                }
                if (b.dismiss) dismissRing(Number(b.dismiss.id) || 0);
                if (b.removeAlarm)
                    pc.alarms = pc.alarms.filter((a) => a.id !== String(b.removeAlarm));
                if (b.test) {
                    const t = mDomainPaliaTime.pcCleanAlarm(b.test, 0);
                    pcEvents.push(
                        ringEvent(
                            {
                                ...t,
                                label: t.label || 'Test alarm!',
                                icon: t.icon || '🔔',
                                time: ''
                            },
                            context.now
                        )
                    );
                    if (pcEvents.length > 30) pcEvents = pcEvents.slice(-30);
                }
                pcSave();
                return mHttpResponse.sendJson(res, 200, { ok: true });
            }
            return mHttpResponse.sendJson(res, 404, {
                ok: false,
                error: 'Unknown palia clock route.'
            });
        } catch (error) {
            return mHttpResponse.sendJson(res, 400, {
                ok: false,
                error: error.message || 'Palia clock request failed.'
            });
        }
    }

    Object.assign(exports, { handlePaliaClockApi });

    exports.checkAlarms = checkAlarms;
    context.runtime.register(
        'paliaclock',
        () => ({ pcEvents, lastAlarmCheck, lastRing, held }),
        (value) => {
            pcEvents = value.pcEvents || [];
            lastAlarmCheck = value.lastAlarmCheck || 0;
            lastRing = value.lastRing || null;
            held = value.held || [];
        }
    );
};
