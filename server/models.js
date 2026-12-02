const fs = require('fs');
const path = require('path');
const { spawn, execFile, execFileSync } = require('child_process');
const cfg = require('./config');
const { cancelJob, getActiveJob } = require('./jobs');

const START_TIMEOUT = 180;
const STOP_TIMEOUT = 20;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const getJson = async (url) => {
    try {
        const r = await fetch(url, { signal: AbortSignal.timeout(2500) });
        return r.ok ? await r.json() : null;
    } catch {
        return null;
    }
};

const comfyPython = path.join(cfg.COMFY_DIR, 'python_embeded', 'python.exe');

const SERVICES = [
    {
        name: 'Ollama',
        installed: () => fs.existsSync(cfg.OLLAMA_EXE),
        probe: async () => {
            const tags = await getJson(`${cfg.OLLAMA_URL}/api/tags`);
            if (!tags) return { up: false };
            const ok = tags.models?.some((m) => m.name === cfg.OLLAMA_MODEL);
            return { up: true, ready: ok, detail: ok ? cfg.OLLAMA_MODEL : `Run: ollama pull ${cfg.OLLAMA_MODEL}` };
        },
        launch: () => spawn(cfg.OLLAMA_EXE, ['serve'], { detached: true, stdio: 'ignore', windowsHide: true }),
    },
    {
        name: 'ComfyUI',
        installed: () => fs.existsSync(comfyPython),
        probe: async () => {
            if (!(await getJson(`${cfg.COMFY_URL}/system_stats`))) return { up: false };
            const info = await getJson(`${cfg.COMFY_URL}/object_info/CheckpointLoaderSimple`);
            const list = info?.CheckpointLoaderSimple?.input?.required?.ckpt_name?.[0] || [];
            const ok = list.includes(cfg.COMFY_CHECKPOINT);
            return { up: true, ready: ok, detail: ok ? cfg.COMFY_CHECKPOINT : `Missing checkpoint ${cfg.COMFY_CHECKPOINT}` };
        },
        launch: () =>
            spawn(
                comfyPython,
                ['-s', path.join('ComfyUI', 'main.py'), '--windows-standalone-build', '--disable-auto-launch'],
                { cwd: cfg.COMFY_DIR, detached: true, stdio: 'ignore', windowsHide: true },
            ),
    },
];

let phase = null;
const busy = {};

const settle = (status, done) => {
    for (const s of status) if (done(s)) delete busy[s.name];
};

const serviceState = (s) => {
    if (busy[s.name]) return busy[s.name];
    if (!s.installed) return 'missing';
    if (s.ready) return 'running';
    return s.up ? 'error' : 'stopped';
};
let lastError = null;

const probeAll = () =>
    Promise.all(
        SERVICES.map(async (s) => {
            if (!s.installed()) return { name: s.name, installed: false, up: false, ready: false, detail: 'Not installed' };
            const p = await s.probe();
            return { name: s.name, installed: true, up: p.up, ready: Boolean(p.up && p.ready), detail: p.detail || (p.up ? '' : 'Stopped') };
        }),
    );

const getStatus = async () => {
    const services = (await probeAll()).map((s) => ({ ...s, state: serviceState(s) }));
    const installed = services.filter((s) => s.installed);
    const ready = installed.every((s) => s.ready);
    const anyUp = installed.some((s) => s.up);
    let state = phase;
    if (!state) {
        if (!installed.length) state = 'unavailable';
        else if (ready) state = 'running';
        else if (anyUp) state = 'partial';
        else state = lastError ? 'error' : 'stopped';
    }
    return { state, ready: phase === null && ready, services, error: lastError };
};

// Windows process filter for everything the pipeline can spawn
const KILL_PS = (aiDir, ollamaDir) => `
$ProgressPreference = 'SilentlyContinue'
$me = ${process.pid}
$ai = '${aiDir.replace(/'/g, "''")}'.Replace('/', '\\').TrimEnd('\\') + '\\'
$ol = '${ollamaDir.replace(/'/g, "''")}'.TrimEnd('\\') + '\\'
$pat = 'ComfyUI[\\\\/]+main\\.py|scripts[\\\\/]+align\\.py|sdxl_train_network|scripts[\\\\/]+lora[\\\\/]+\\w+\\.mjs|ollama(\\.exe)?"?\\s+serve'
Get-CimInstance Win32_Process | Where-Object {
  $_.ProcessId -ne $me -and (
    ($_.ExecutablePath -and ($_.ExecutablePath.StartsWith($ai, 'OrdinalIgnoreCase') -or $_.ExecutablePath.StartsWith($ol, 'OrdinalIgnoreCase'))) -or
    ($_.CommandLine -and $_.CommandLine -match $pat)
  )
} | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue; $_.Name }
`;

const killArgs = () => {
    const script = KILL_PS(cfg.AI_DIR, path.dirname(cfg.OLLAMA_EXE));
    return ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')];
};

const UNIX_PATTERNS = ['ollama serve', 'ComfyUI/main.py', 'scripts/align.py', 'sdxl_train_network'];

const killAll = () =>
    new Promise((resolve) => {
        if (process.platform !== 'win32') {
            for (const p of UNIX_PATTERNS) {
                try {
                    execFileSync('pkill', ['-f', p], { stdio: 'ignore' });
                } catch {
                    // nothing matched
                }
            }
            return resolve([]);
        }
        execFile('powershell.exe', killArgs(), { windowsHide: true }, (_err, out) =>
            resolve(String(out || '').split(/\r?\n/).filter(Boolean)),
        );
    });

const killAllSync = () => {
    try {
        if (process.platform === 'win32') execFileSync('powershell.exe', killArgs(), { stdio: 'ignore', windowsHide: true, timeout: 15000 });
        else for (const p of UNIX_PATTERNS) execFileSync('pkill', ['-f', p], { stdio: 'ignore' });
    } catch {
        // best effort on exit
    }
};

const start = async () => {
    if (phase) return getStatus();
    phase = 'starting';
    lastError = null;
    (async () => {
        try {
            const first = await probeAll();
            for (const [i, s] of SERVICES.entries()) {
                if (first[i].installed && !first[i].up) {
                    busy[s.name] = 'starting';
                    s.launch().unref();
                }
            }
            let status = first;
            for (let t = 0; t < START_TIMEOUT; t++) {
                status = await probeAll();
                settle(status, (x) => x.up);
                if (status.every((s) => !s.installed || s.up)) break;
                await sleep(1000);
            }
            const down = status.filter((s) => s.installed && !s.up);
            const notReady = status.filter((s) => s.installed && s.up && !s.ready);
            if (down.length) lastError = `${down.map((s) => s.name).join(', ')} did not start in time.`;
            else if (notReady.length) lastError = notReady.map((s) => s.detail).join(' · ');
        } catch (err) {
            lastError = err.message;
        } finally {
            for (const k of Object.keys(busy)) delete busy[k];
            phase = null;
        }
    })();
    return getStatus();
};

const stop = async () => {
    if (phase === 'stopping') return getStatus();
    phase = 'stopping';
    lastError = null;
    (async () => {
        try {
            const job = getActiveJob();
            if (job) cancelJob(job.id);
            for (const x of await probeAll()) if (x.up) busy[x.name] = 'stopping';
            for (let t = 0; t < STOP_TIMEOUT; t++) {
                await killAll();
                const status = await probeAll();
                settle(status, (x) => !x.up);
                if (status.every((s) => !s.up)) break;
                await sleep(1000);
            }
        } catch (err) {
            lastError = err.message;
        } finally {
            for (const k of Object.keys(busy)) delete busy[k];
            phase = null;
        }
    })();
    return getStatus();
};

module.exports = { getStatus, start, stop, killAllSync };
