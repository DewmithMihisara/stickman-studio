const fs = require('fs');
const path = require('path');
const { OUT_DIR } = require('./config');

const isSafeName = (name) => /^[\w.-]+\.mp4$/.test(name) && path.basename(name) === name;

const readMeta = (name) => {
    try {
        return JSON.parse(fs.readFileSync(path.join(OUT_DIR, name.replace(/\.mp4$/, '.json')), 'utf8'));
    } catch {
        return {};
    }
};

const listVideos = () => {
    if (!fs.existsSync(OUT_DIR)) return [];
    return fs
        .readdirSync(OUT_DIR)
        .filter(isSafeName)
        .map((name) => {
            const stat = fs.statSync(path.join(OUT_DIR, name));
            const meta = readMeta(name);
            return {
                name,
                url: `/videos/${encodeURIComponent(name)}`,
                sizeBytes: stat.size,
                createdAt: meta.createdAt || stat.mtime.toISOString(),
                audioSeconds: meta.audioSeconds ?? null,
                renderSeconds: meta.renderSeconds ?? null,
                timing: meta.timing ?? null,
                title: meta.script ? meta.script.split(/\r?\n/)[0].replace(/\[[^\]]*\]/g, '').trim().slice(0, 80) : name,
            };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

const deleteVideo = (name) => {
    if (!isSafeName(name)) return false;
    const file = path.join(OUT_DIR, name);
    if (!fs.existsSync(file)) return false;
    fs.rmSync(file);
    fs.rmSync(file.replace(/\.mp4$/, '.json'), { force: true });
    return true;
};

module.exports = { listVideos, deleteVideo, isSafeName };
