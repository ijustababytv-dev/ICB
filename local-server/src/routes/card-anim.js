'use strict';

const mHttpResponse = require('../http/response');
const mHttpBody = require('../http/body');
const mCardAnim = require('../card-anim');

/** GET /api/card-anim and PUT /api/card-anim/<card id> { on }. */
async function handleCardAnimApi(req, res, pathname, method) {
    try {
        if (pathname === '/api/card-anim' && method === 'GET')
            return mHttpResponse.sendJson(res, 200, {
                ok: true,
                anim: mCardAnim.allFlags()
            });
        const match = /^\/api\/card-anim\/([a-z0-9-]{1,60})$/.exec(pathname);
        if (match && method === 'PUT') {
            const body = await mHttpBody.readBody(req);
            const result = mCardAnim.setFlag(match[1], body.on);
            return mHttpResponse.sendJson(res, result.ok ? 200 : result.status, result);
        }
        return mHttpResponse.sendJson(res, 404, {
            ok: false,
            error: 'Unknown animation route.'
        });
    } catch (error) {
        return mHttpResponse.sendJson(res, 400, {
            ok: false,
            error: error.message || 'Animation request failed.'
        });
    }
}

module.exports = { handleCardAnimApi };
