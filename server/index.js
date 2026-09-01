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

app.listen(PORT, () => {
    console.log(`Stickman Studio API running at http://localhost:${PORT}`);
});