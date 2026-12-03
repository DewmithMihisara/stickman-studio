const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, execFile, execFileSync } = require('child_process');
const cfg = require('./config');

const LOG_LIMIT = 200;
const jobs = new Map();
let active = null;

const stripAnsi = (s) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');

const publicJob = (job) => {
    const { child, cancelRequested, ...rest } = job;
    return { ...rest, elapsedSeconds: Math.round(((job.finishedAt || Date.now()) - job.startedAt) / 1000) };
};

const setProgress = (job, stage, progress) => {
    job.stage = stage;
    job.progress = Math.max(job.progress, Math.min(100, Math.round(progress)));
};

const handleLine = (job, line) => {
    const isProgress = /^(Rendered|Encoded) \d+\//.test(line);
    const last = job.log[job.log.length - 1] || '';
    if (isProgress && last.split(' ')[0] === line.split(' ')[0]) job.log[job.log.length - 1] = line;
    else job.log.push(line);
    if (job.log.length > LOG_LIMIT) job.log.shift();

    if (/\[prepare\] Aligning/.test(line)) return setProgress(job, 'aligning', 3);
    if (/\[prepare\] (Directing|Using cached AI)/.test(line)) return setProgress(job, 'directing', 4);
    const image = line.match(/\[prepare\] Image (\d+)\/(\d+)/);
    if (image) {
        job.images = { done: Number(image[1]), total: Number(image[2]) };
        return setProgress(job, 'images', 5 + (3 * job.images.done) / job.images.total);
    }
    if (/AI direction failed|skipping AI images/i.test(line)) {
        job.warnings.push('AI step was skipped, so the rule-based director was used for part of this video.');
        return;
    }
    if (/alignment failed/i.test(line)) {
        job.warnings.push('Voiceover alignment failed, so caption timing is estimated.');
        return;
    }
    const timeline = line.match(/\[prepare\] Wrote timeline: .*timing=(.+)$/);
    if (timeline) {
        job.timing = timeline[1];
        const m = job.timing.match(/(\d+)\/(\d+) words matched/);
        if (m && Number(m[1]) / Number(m[2]) < 0.8) {
            job.warnings.push(
                `Only ${m[1]} of ${m[2]} script words were heard in the voiceover. Check the script matches the MP3.`,
            );
        }
        return setProgress(job, 'bundling', 8);
    }
    const bundling = line.match(/Bundl\w*\D*(\d+)%/i);
    if (bundling) return setProgress(job, 'bundling', 8 + Number(bundling[1]) * 0.07);
    const rendered = line.match(/Rendered (\d+)\/(\d+)/);
    if (rendered) {
        job.frames = { done: Number(rendered[1]), total: Number(rendered[2]) };
        return setProgress(job, 'rendering', 15 + (80 * job.frames.done) / job.frames.total);
    }
    const encoded = line.match(/Encoded (\d+)\/(\d+)/);
    if (encoded) setProgress(job, 'encoding', 95 + (5 * Number(encoded[1])) / Number(encoded[2]));
};

const stageInputs = ({ scriptText, audioPath, musicPath }) => {
    fs.mkdirSync(cfg.APP_PUBLIC_DIR, { recursive: true });
    fs.writeFileSync(cfg.SCRIPT_PATH, scriptText, 'utf8');
    fs.copyFileSync(audioPath, path.join(cfg.APP_PUBLIC_DIR, 'voiceover.mp3'));
    const musicTarget = path.join(cfg.APP_PUBLIC_DIR, 'music.mp3');
    if (musicPath) fs.copyFileSync(musicPath, musicTarget);
    else fs.rmSync(musicTarget, { force: true });
};

const writeMeta = (job) => {
    const meta = {
        name: job.output,
        createdAt: new Date(job.finishedAt).toISOString(),
        audioSeconds: job.audioSeconds,
        renderSeconds: Math.round((job.finishedAt - job.startedAt) / 1000),
        timing: job.timing,
        hasMusic: job.hasMusic,
        script: job.scriptText,
    };
    fs.writeFileSync(path.join(cfg.OUT_DIR, job.output.replace(/\.mp4$/, '.json')), JSON.stringify(meta, null, 2));
};

const finish = (job, code) => {
    job.finishedAt = Date.now();
    const outPath = path.join(cfg.OUT_DIR, job.output);
    if (job.cancelRequested) {
        job.status = 'cancelled';
        fs.rmSync(outPath, { force: true });
    } else if (code === 0 && fs.existsSync(outPath)) {
        job.status = 'done';
        setProgress(job, 'done', 100);
        writeMeta(job);
    } else {
        job.status = 'failed';
        job.error = job.log.slice(-8).join('\n') || `Renderer exited with code ${code}`;
    }
    job.stage = job.status;
    if (active === job) active = null;
};

const startJob = ({ scriptText, audioPath, musicPath, audioSeconds, output }) => {
    if (active) throw Object.assign(new Error('A video is already being generated.'), { status: 409 });

    const job = {
        id: crypto.randomUUID(),
        status: 'running',
        stage: 'preparing',
        progress: 1,
        startedAt: Date.now(),
        finishedAt: null,
        output,
        audioSeconds,
        hasMusic: Boolean(musicPath),
        scriptText,
        timing: null,
        frames: null,
        warnings: [],
        log: [],
        error: null,
    };
    if (audioSeconds && (audioSeconds < cfg.MIN_SECONDS || audioSeconds > cfg.MAX_SECONDS)) {
        job.warnings.push(
            `Voiceover is ${Math.round(audioSeconds)}s; Shorts work best between ${cfg.MIN_SECONDS}s and ${cfg.MAX_SECONDS}s.`,
        );
    }

    stageInputs({ scriptText, audioPath, musicPath });
    fs.mkdirSync(cfg.OUT_DIR, { recursive: true });

    const child = spawn(
        process.execPath,
        [cfg.REMOTION_CLI, 'render', 'MainVideo', path.join(cfg.OUT_DIR, output)],
        { cwd: cfg.APP_DIR, env: { ...process.env, FORCE_COLOR: '0' } },
    );
    job.child = child;

    let buffer = '';
    const onData = (chunk) => {
        buffer += stripAnsi(chunk.toString());
        const parts = buffer.split(/\r?\n|\r/);
        buffer = parts.pop();
        parts.map((l) => l.trim()).filter(Boolean).forEach((l) => handleLine(job, l));
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('error', (err) => {
        job.log.push(err.message);
        finish(job, -1);
    });
    child.on('close', (code) => finish(job, code));

    jobs.set(job.id, job);
    active = job;
    return publicJob(job);
};

const cancelJob = (id) => {
    const job = jobs.get(id);
    if (!job || job.status !== 'running') return null;
    job.cancelRequested = true;
    if (process.platform === 'win32') {
        execFile('taskkill', ['/pid', String(job.child.pid), '/T', '/F'], () => {});
    } else {
        job.child.kill('SIGTERM');
    }
    return publicJob(job);
};

const getJob = (id) => (jobs.has(id) ? publicJob(jobs.get(id)) : null);
const getActiveJob = () => (active ? publicJob(active) : null);

// used when the server exits, so it must not be async
const killActiveSync = () => {
    if (!active) return;
    active.cancelRequested = true;
    try {
        if (process.platform === 'win32') execFileSync('taskkill', ['/pid', String(active.child.pid), '/T', '/F'], { stdio: 'ignore' });
        else active.child.kill('SIGKILL');
    } catch {
        // already gone
    }
};

module.exports = { startJob, cancelJob, getJob, getActiveJob, killActiveSync };
