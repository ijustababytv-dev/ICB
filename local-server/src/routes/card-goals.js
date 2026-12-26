'use strict';

const mHttpResponse = require('../http/response');
const mHttpBody = require('../http/body');
const mCardGoals = require('../card-goals');

/** GET /api/card-goals and PUT /api/card-goals/<card id> { goal }. */
async function handleCardGoalsApi(req, res, pathname, method) {
    try {
        if (pathname === '/api/card-goals' && method === 'GET')
            return mHttpResponse.sendJson(res, 200, {
                ok: true,
                goals: mCardGoals.allGoals(),
                eligible: mCardGoals.eligibleIds()
            });
        const match = /^\/api\/card-goals\/([a-z0-9-]{1,60})$/.exec(pathname);
        if (match && method === 'PUT') {
            const body = await mHttpBody.readBody(req);
            const result = mCardGoals.setGoal(match[1], body.goal);
            return mHttpResponse.sendJson(res, result.ok ? 200 : result.status, result);
        }
        return mHttpResponse.sendJson(res, 404, {
            ok: false,
            error: 'Unknown goal route.'
        });
    } catch (error) {
        return mHttpResponse.sendJson(res, 400, {
            ok: false,
            error: error.message || 'Goal request failed.'
        });
    }
}

module.exports = { handleCardGoalsApi };
