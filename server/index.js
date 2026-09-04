const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const app = express();
const PORT = 4000;

const ROOT_DIR = path.resolve(__dirname, '..');
const WORKSPACE_DIR = path.join(ROOT_DIR, 'workspace');
const OUT_DIR = path.join(ROOT_DIR, 'out');
const REMOTION_PUBLIC_DIR = path.join(ROOT_DIR, 'remotion-app', 'public');

fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(REMOTION_PUBLIC_DIR, { recursive: true });

const ACTIVE_SCRIPT_PATH = path.join(WORKSPACE_DIR, 'script.txt');
const ACTIVE_AUDIO_PATH = path.join(WORKSPACE_DIR, 'voiceover.mp3');

app.use(cors());
app.use(express.json());

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, WORKSPACE_DIR),
    filename: (_req, _file, cb) => cb(null, 'voiceover.mp3'),
});
const upload = multer({ storage });

// Save script text and uploaded MP3, then render video into ../out/final.mp4
app.post('/api/create', upload.single('audio'), (req, res) => {
    const scriptText = (req.body.script || '').trim();

    if (!scriptText) {
        return res.status(400).json({ error: 'Script text is required.' });
    }
    if (!req.file && !fs.existsSync(ACTIVE_AUDIO_PATH)) {
        return res.status(400).json({ error: 'Voiceover MP3 file is required.' });
    }

    fs.writeFileSync(ACTIVE_SCRIPT_PATH, scriptText, 'utf8');
    fs.copyFileSync(ACTIVE_AUDIO_PATH, path.join(REMOTION_PUBLIC_DIR, 'voiceover.mp3'));

    const outputVideoPath = path.join(OUT_DIR, 'final.mp4');
    const renderCmd = `npx remotion render MainVideo "${outputVideoPath}"`;

    exec(renderCmd, { cwd: path.join(ROOT_DIR, 'remotion-app') }, (err, stdout, stderr) => {
        if (err) {
            console.error(stderr);
            return res.status(500).json({ error: 'Render failed', details: stderr });
        }
        return res.json({
            status: 'completed',
            outputPath: outputVideoPath,
            logs: stdout,
        });
    });
});

// Delete staged script and voice files
app.post('/api/clear', (_req, res) => {
    const filesToDelete = [
        ACTIVE_SCRIPT_PATH,
        ACTIVE_AUDIO_PATH,
        path.join(REMOTION_PUBLIC_DIR, 'voiceover.mp3'),
    ];

    for (const filePath of filesToDelete) {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    }

    return res.json({ status: 'cleared' });
});

app.listen(PORT, () => {
    console.log(`Stickman Studio API running at http://localhost:${PORT}`);
});