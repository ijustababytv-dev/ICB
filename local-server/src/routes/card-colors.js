'use strict';

const mHttpResponse = require('../http/response');
const mHttpBody = require('../http/body');
const mCardColors = require('../card-colors');

/** GET /api/card-colors and PUT /api/card-colors/<card id> { color } (null resets). */
async function handleCardColorsApi(req, res, pathname, method) {
    try {
        if (pathname === '/api/card-colors' && method === 'GET')
            return mHttpResponse.sendJson(res, 200, { ok: true, ...mCardColors.allColors() });
        const match = /^\/api\/card-colors\/([a-z0-9-]{1,60})$/.exec(pathname);
        if (match && method === 'PUT') {
            const body = await mHttpBody.readBody(req);
            const result = mCardColors.setColor(match[1], body.color);
            return mHttpResponse.sendJson(res, result.ok ? 200 : result.status, result);
        }
        return mHttpResponse.sendJson(res, 404, { ok: false, error: 'Unknown colour route.' });
    } catch (error) {
        return mHttpResponse.sendJson(res, 400, {
            ok: false,
            error: error.message || 'Colour request failed.'
        });
    }
}

module.exports = { handleCardColorsApi };
