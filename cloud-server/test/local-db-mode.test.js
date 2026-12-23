'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createLocalDatabase } = require('../src/activity/local-db');
const client = require('../../local-server/src/cloud/client');

/** Open a throwaway PC database folder. */
function temporary() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'icb-pglite-'));
    return { dir, db: createLocalDatabase({ ICB_LOCAL_DB_DIR: dir }) };
}

test('PC database returns node-postgres shaped results', async () => {
    const { dir, db } = temporary();
    try {
        await db.query('CREATE SCHEMA icb');
        await db.query('CREATE TABLE icb.t(id int primary key, big bigint, at timestamptz)');
        const inserted = await db.query(
            'INSERT INTO t(id,big,at) VALUES($1,$2,now()) RETURNING id',
            [1, '9007199254740993']
        );
        assert.equal(inserted.rowCount, 1);
        const updated = await db.query('UPDATE t SET id=id WHERE id=$1', [1]);
        assert.equal(updated.rowCount, 1);
        const read = await db.query('SELECT big, at FROM t WHERE id=ANY($1::int[])', [[1]]);
        assert.equal(read.rows[0].big, '9007199254740993');
        assert.ok(read.rows[0].at instanceof Date);
        assert.equal((await db.query('SELECT 1 FROM t WHERE id=2')).rowCount, 0);
    } finally {
        await db.close();
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('PC database gives one exclusive turn at a time and rolls back failures', async () => {
    const { dir, db } = temporary();
    try {
        await db.query('CREATE SCHEMA icb');
        await db.query('CREATE TABLE icb.t(n int)');
        const turn = (value, fail) =>
            db.withClient(async (c) => {
                await c.query('BEGIN');
                await c.query('INSERT INTO t(n) VALUES($1)', [value]);
                await new Promise((resolve) => setTimeout(resolve, 20));
                if (fail) throw new Error('stop');
                await c.query('COMMIT');
            });
        const results = await Promise.allSettled([turn(1), turn(2, true), turn(3)]);
        assert.equal(results[1].status, 'rejected');
        const saved = await db.query('SELECT n FROM t ORDER BY n');
        assert.deepEqual(
            saved.rows.map((row) => row.n),
            [1, 3]
        );
    } finally {
        await db.close();
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('the local ICB server only talks plain http to loopback', async () => {
    await assert.rejects(client.request('http://example.com', '/v1/me'), /invalid_cloud_url/);
    await assert.rejects(client.request('http://10.0.0.5:8795', '/v1/me'), /invalid_cloud_url/);
    await assert.rejects(
        client.request('http://127.0.0.1:1', '/v1/me'),
        /cloud_connection_failed|cloud_timeout/
    );
});
