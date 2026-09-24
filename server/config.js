const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const APP_DIR = path.join(ROOT_DIR, 'remotion-app');

module.exports = {
    PORT: Number(process.env.PORT) || 4000,
    ROOT_DIR,
    APP_DIR,
    PUBLIC_DIR: path.join(ROOT_DIR, 'public'),
    WORKSPACE_DIR: path.join(ROOT_DIR, 'workspace'),
    UPLOAD_DIR: path.join(ROOT_DIR, 'workspace', 'uploads'),
    OUT_DIR: path.join(ROOT_DIR, 'out'),
    APP_PUBLIC_DIR: path.join(APP_DIR, 'public'),
    SCRIPT_PATH: path.join(ROOT_DIR, 'workspace', 'script.txt'),
    REMOTION_CLI: path.join(APP_DIR, 'node_modules', '@remotion', 'cli', 'remotion-cli.js'),
    MIN_SECONDS: 60,
    MAX_SECONDS: 180,
};
