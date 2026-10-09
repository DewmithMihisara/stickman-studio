const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cfg = require('./config');
const { probeDuration, outputName } = require('./media');
const { getHealth } = require('./health');
const { startJob, cancelJob, getJob, getActiveJob } = require('./jobs');
const { listVideos, deleteVideo } = require('./videos');

for (const dir of [cfg.WORKSPACE_DIR, cfg.UPLOAD_DIR, cfg.OUT_DIR, cfg.APP_PUBLIC_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
}

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({
    storage: multer.diskStorage({
        destination: (_req, _file, cb) => cb(null, cfg.UPLOAD_DIR),
        filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname) || '.mp3'}`),
    }),
    limits: { fileSize: 100 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        const ok = /audio\//.test(file.mimetype) || /\.(mp3|wav|m4a)$/i.test(file.originalname);
        cb(ok ? null : Object.assign(new Error('Only audio files are allowed.'), { status: 400 }), ok);
    },
});

const removeUploads = (files) => {
    for (const list of Object.values(files || {})) {
        for (const f of list) fs.rmSync(f.path, { force: true });
    }
};

app.get('/api/health', async (req, res) => {
    res.json(await getHealth(req.query.force === '1'));
});

app.post(
    '/api/jobs',
    upload.fields([
        { name: 'audio', maxCount: 1 },
        { name: 'music', maxCount: 1 },
    ]),
    async (req, res) => {
        const scriptText = (req.body.script || '').replace(/^\uFEFF/, '').trim();
        const audio = req.files?.audio?.[0];
        const music = req.files?.music?.[0];
        try {
            if (!scriptText) return res.status(400).json({ error: 'Script text is required.' });
            if (!audio) return res.status(400).json({ error: 'Voiceover MP3 is required.' });

            const audioSeconds = await probeDuration(audio.path);
            if (!audioSeconds) return res.status(400).json({ error: 'Could not read the voiceover file.' });

            const job = startJob({
                scriptText,
                audioPath: audio.path,
                musicPath: music?.path,
                audioSeconds,
                output: outputName(scriptText),
            });
            res.status(202).json(job);
        } catch (err) {
            res.status(err.status || 500).json({ error: err.message });
        } finally {
            removeUploads(req.files);
        }
    },
);

app.get('/api/jobs/active', (_req, res) => {
    res.json(getActiveJob());
});

app.get('/api/jobs/:id', (req, res) => {
    const job = getJob(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    res.json(job);
});

app.post('/api/jobs/:id/cancel', (req, res) => {
    const job = cancelJob(req.params.id);
    if (!job) return res.status(404).json({ error: 'No running job with that id.' });
    res.json(job);
});

app.get('/api/videos', (_req, res) => {
    res.json(listVideos());
});

app.delete('/api/videos/:name', (req, res) => {
    if (!deleteVideo(req.params.name)) return res.status(404).json({ error: 'Video not found.' });
    res.json({ deleted: req.params.name });
});

app.use('/videos', express.static(cfg.OUT_DIR));
app.use(express.static(cfg.PUBLIC_DIR));

app.use((err, _req, res, _next) => {
    res.status(err.status || (err instanceof multer.MulterError ? 400 : 500)).json({ error: err.message });
});

app.listen(cfg.PORT, (err) => {
    if (err) {
        console.error(`Cannot start on port ${cfg.PORT}: ${err.message}`);
        process.exit(1);
    }
    console.log(`Stickman Studio running at http://localhost:${cfg.PORT}`);
});
