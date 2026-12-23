'use strict';
const { PGlite, types } = require('@electric-sql/pglite');

/** Match the node-postgres result shape the rest of the backend was written against. */
function shape(result) {
    return {
        rows: result.rows,
        rowCount: result.rows.length || result.affectedRows || 0,
        command: result.command
    };
}

/**
 * ICB's own PC database: PostgreSQL compiled to WebAssembly (PGlite), stored in an ordinary folder.
 * One connection means one exclusive turn at a time; a "client" is that turn until released.
 */
function createLocalDatabase(env = process.env) {
    let opened;
    let turn = Promise.resolve();

    /** Open once, return bigint/numeric values as strings like the AWS driver did. */
    function open() {
        opened ||= (async () => {
            const db = new PGlite(env.ICB_LOCAL_DB_DIR, {
                parsers: { [types.INT8]: (value) => value, [types.NUMERIC]: (value) => value }
            });
            await db.waitReady;
            await db.exec('SET search_path=icb');
            return db;
        })();
        return opened;
    }

    /** Wait for the previous turn, then hold the database until release() is called. */
    async function connect() {
        const db = await open();
        let release;
        const previous = turn;
        turn = new Promise((resolve) => (release = resolve));
        await previous;
        let released = false;
        return {
            async query(text, params) {
                if (params === undefined || !params.length) {
                    const results = await db.exec(text);
                    return shape(results[results.length - 1] || { rows: [] });
                }
                return shape(await db.query(text, params));
            },
            release() {
                if (released) return;
                released = true;
                release();
            }
        };
    }

    /** Run one operation on the held connection; a failure never leaves a transaction open. */
    async function withClient(operation) {
        const client = await connect();
        try {
            return await operation(client);
        } catch (error) {
            await client.query('ROLLBACK').catch(() => {});
            throw error;
        } finally {
            client.release();
        }
    }

    return {
        withClient,
        connect,
        async query(text, params) {
            return withClient((client) => client.query(text, params));
        },
        close: async () => {
            if (opened) await (await opened).close();
        }
    };
}

module.exports = { createLocalDatabase };
