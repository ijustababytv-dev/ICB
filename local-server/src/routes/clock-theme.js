'use strict';

const mHttpResponse = require('../http/response');
const mHttpBody = require('../http/body');
const mClockTheme = require('../clock-theme');

/** GET /api/clock-theme and PUT/POST /api/clock-theme { theme }. */
async function handleClockThemeApi(req, res, pathname, method) {
    try {
        if (method === 'GET')
            return mHttpResponse.sendJson(res, 200, { ok: true, theme: mClockTheme.getTheme() });
        if (method === 'PUT' || method === 'POST') {
            const body = await mHttpBody.readBody(req);
            return mHttpResponse.sendJson(res, 200, mClockTheme.setTheme(body.theme));
        }
        return mHttpResponse.sendJson(res, 404, { ok: false, error: 'Unknown theme route.' });
    } catch (error) {
        return mHttpResponse.sendJson(res, 400, {
            ok: false,
            error: error.message || 'Clock theme request failed.'
        });
    }
}

module.exports = { handleClockThemeApi };
