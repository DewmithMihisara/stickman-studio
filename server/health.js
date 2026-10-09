const fs = require('fs');
const { execFile } = require('child_process');
const { REMOTION_CLI } = require('./config');

const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

const run = (cmd, args) =>
    new Promise((resolve) => {
        execFile(cmd, args, { timeout: 30000 }, (err, stdout, stderr) => {
            resolve({ ok: !err, out: `${stdout}${stderr}`.trim() });
        });
    });

const firstLine = (s) => s.split(/\r?\n/)[0].slice(0, 80);

const checks = [
    {
        name: 'Remotion',
        test: async () => {
            const ok = fs.existsSync(REMOTION_CLI);
            return { ok, detail: ok ? 'installed' : 'run npm install in remotion-app' };
        },
    },
    {
        name: 'ffmpeg',
        test: async () => {
            const r = await run('ffmpeg', ['-version']);
            return { ok: r.ok, detail: r.ok ? firstLine(r.out) : 'not found on PATH' };
        },
    },
    {
        name: 'ffprobe',
        test: async () => {
            const r = await run('ffprobe', ['-version']);
            return { ok: r.ok, detail: r.ok ? firstLine(r.out) : 'not found on PATH' };
        },
    },
    {
        name: 'Python',
        test: async () => {
            const r = await run(PYTHON, ['--version']);
            return { ok: r.ok, detail: r.ok ? firstLine(r.out) : `${PYTHON} not found` };
        },
    },
    {
        name: 'faster-whisper',
        test: async () => {
            const r = await run(PYTHON, ['-c', 'import faster_whisper as f; print(f.__version__)']);
            return { ok: r.ok, detail: r.ok ? `v${firstLine(r.out)}` : 'pip install faster-whisper' };
        },
    },
];

let cache = null;
let cachedAt = 0;

const getHealth = async (force = false) => {
    if (!force && cache && Date.now() - cachedAt < 60000) return cache;
    const results = await Promise.all(
        checks.map(async (c) => ({ name: c.name, ...(await c.test()) })),
    );
    cache = { ok: results.every((r) => r.ok), checks: results };
    cachedAt = Date.now();
    return cache;
};

module.exports = { getHealth };
