'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { createLocalDatabase } = require('../src/activity/local-db');
const { migrate } = require('./migrate');
const { provisionAccount } = require('./account');
const ROOT = path.resolve(__dirname, '../..');
const DB_DIR = path.join(ROOT, 'data/icb-db');
const LOCAL_ENV = path.join(ROOT, 'local-server/.env');
const BACKEND_PORT = 8795;

/** Read one answer from the console; hidden answers are never echoed. */
function ask(question, hidden) {
    return new Promise((resolve) => {
        process.stdout.write(question);
        const input = process.stdin;
        let answer = '';
        if (!hidden || !input.isTTY) {
            input.setEncoding('utf8');
            input.once('data', (chunk) => resolve(String(chunk).split(/\r?\n/)[0]));
            return;
        }
        input.setRawMode(true);
        input.resume();
        input.setEncoding('utf8');
        input.on('data', function onData(key) {
            for (const char of key) {
                if (char === '\r' || char === '\n') {
                    input.setRawMode(false);
                    input.pause();
                    input.removeListener('data', onData);
                    process.stdout.write('\n');
                    return resolve(answer);
                }
                if (char === '\u0003') process.exit(1);
                if (char === '\u0008' || char === '\u007f') answer = answer.slice(0, -1);
                else answer += char;
            }
        });
    });
}

/** Build or upgrade the tables inside the PC database folder; safe to run again. */
async function ensureSchema(db) {
    await db.query(
        `DO $$ BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='icb_migrator') THEN CREATE ROLE icb_migrator; END IF;
            IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='icb_service') THEN CREATE ROLE icb_service; END IF;
        END $$`
    );
    await migrate(db);
}

/** Point the local ICB server at this PC's backend, keeping the retired AWS address for reference. */
function pointLocalServer() {
    const url = 'ICB_CLOUD_API_URL=http://127.0.0.1:' + BACKEND_PORT;
    if (fs.existsSync(LOCAL_ENV) && !fs.readFileSync(LOCAL_ENV, 'utf8').includes(url))
        fs.copyFileSync(LOCAL_ENV, LOCAL_ENV + '.aws-retired');
    fs.writeFileSync(LOCAL_ENV, url + '\n');
}

/** First-run setup: the database folder, the backend address, and the sign-in account. */
async function main() {
    const db = createLocalDatabase({ ICB_LOCAL_DB_DIR: process.env.ICB_LOCAL_DB_DIR || DB_DIR });
    try {
        await ensureSchema(db);
        pointLocalServer();
        const username =
            process.env.ICB_ACCOUNT_USERNAME ||
            (await ask('ICB sign-in name [ijustababytv]: ', false)) ||
            'ijustababytv';
        const login = username.trim().toLowerCase();
        const exists = await db.query('SELECT 1 FROM accounts WHERE login_name=$1', [login]);
        if (exists.rowCount && !process.argv.includes('--rotate'))
            console.info('That account already exists; its password was not changed.');
        else {
            const password =
                process.env.ICB_ACCOUNT_PASSWORD || (await ask('Choose an ICB password: ', true));
            if (String(password).length < 8) throw new Error('Use at least 8 characters.');
            await provisionAccount(db, login, password, 'America/Chicago', true);
            console.info('Sign-in account ready.');
        }
    } finally {
        await db.close();
    }
    console.info('ICB is ready.');
}

if (require.main === module)
    main().catch((error) => {
        console.error('Setup failed: ' + (error.message || 'unknown error'));
        process.exitCode = 1;
    });
