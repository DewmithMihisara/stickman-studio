const { execFile } = require('child_process');

const probeDuration = (file) =>
    new Promise((resolve) => {
        execFile(
            'ffprobe',
            ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file],
            (err, stdout) => {
                const sec = parseFloat(stdout);
                resolve(err || !Number.isFinite(sec) ? null : sec);
            },
        );
    });

const slugify = (text, maxWords = 5) =>
    text
        .toLowerCase()
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/[^a-z0-9\s-]/g, '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, maxWords)
        .join('-') || 'video';

const pad = (n) => String(n).padStart(2, '0');

const outputName = (scriptText, date = new Date()) => {
    const stamp =
        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
        `_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
    return `${stamp}_${slugify(scriptText)}.mp4`;
};

module.exports = { probeDuration, slugify, outputName };
