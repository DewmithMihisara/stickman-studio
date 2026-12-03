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
    AI_DIR: process.env.AI_DIR || 'D:/ai',
    OLLAMA_URL: process.env.OLLAMA_URL || 'http://127.0.0.1:11434',
    OLLAMA_MODEL: process.env.OLLAMA_MODEL || 'qwen2.5:7b',
    OLLAMA_EXE:
        process.env.OLLAMA_EXE || path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Ollama', 'ollama.exe'),
    COMFY_URL: process.env.COMFY_URL || 'http://127.0.0.1:8188',
    COMFY_DIR: process.env.COMFY_DIR || 'D:/ai/ComfyUI_windows_portable',
    COMFY_CHECKPOINT: process.env.COMFY_CHECKPOINT || 'DreamShaperXL_Lightning-SFW.safetensors',
};
