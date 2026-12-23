'use strict';
const { createDatabase } = require('./db');
const { createApp } = require('./app');
const db = createDatabase();
// ICB's own PC backend (ICB_LOCAL_DB=pglite) listens on loopback only; AWS keeps the container address.
const host = process.env.ICB_LOCAL_DB === 'pglite' ? '127.0.0.1' : '0.0.0.0';
const server = createApp(db).listen(Number(process.env.PORT || 8080), host);

/** Release the HTTP listener and pooled database sockets on a normal shutdown. */
async function shutdown() {
    server.close();
    await db.close();
    if (process.env.ICB_LOCAL_DB === 'pglite') process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
