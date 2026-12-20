'use strict';

const mHttpResponse = require('../http/response');
const mHttpBody = require('../http/body');
const mCardText = require('../card-text');

/** GET /api/card-text and PUT /api/card-text/<card id> { scale }. */
async function handleCardTextApi(req, res, pathname, method) {
    try {
        if (pathname === '/api/card-text' && method === 'GET')
            return mHttpResponse.sendJson(res, 200, {
                ok: true,
                scales: mCardText.allScales()
            });
        const match = /^\/api\/card-text\/([a-z0-9-]{1,60})$/.exec(pathname);
        if (match && method === 'PUT') {
            const body = await mHttpBody.readBody(req);
            const result = mCardText.setScale(match[1], body.scale);
            return mHttpResponse.sendJson(res, result.ok ? 200 : result.status, result);
        }
        return mHttpResponse.sendJson(res, 404, {
            ok: false,
            error: 'Unknown text size route.'
        });
    } catch (error) {
        return mHttpResponse.sendJson(res, 400, {
            ok: false,
            error: error.message || 'Text size request failed.'
        });
    }
}

module.exports = { handleCardTextApi };
