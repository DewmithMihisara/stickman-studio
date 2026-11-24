import { api, fmtDate, fmtSize, fmtTime, h } from './api.js';

const grid = document.getElementById('library');
const emptyMsg = document.getElementById('libraryEmpty');
const dialog = document.getElementById('playerDialog');
const player = document.getElementById('playerVideo');

const openPlayer = (video) => {
  document.getElementById('playerTitle').textContent = video.title;
  player.src = video.url;
  const dl = document.getElementById('playerDownload');
  dl.href = video.url;
  dl.download = video.name;
  dialog.showModal();
  player.play().catch(() => {});
};

const remove = async (video) => {
  if (!confirm(`Delete "${video.title}"? This removes the MP4 file.`)) return;
  try {
    await api.deleteVideo(video.name);
    loadLibrary();
  } catch (err) {
    alert(err.message);
  }
};

const card = (video) =>
  h(
    'div',
    { class: 'video-card' },
    h(
      'div',
      { class: 'thumb', onClick: () => openPlayer(video) },
      h('video', { src: `${video.url}#t=1.5`, preload: 'metadata', muted: true }),
    ),
    h(
      'div',
      { class: 'info' },
      h('div', { class: 'title', title: video.title }, video.title),
      h(
        'div',
        { class: 'sub' },
        [fmtDate(video.createdAt), video.audioSeconds ? fmtTime(video.audioSeconds) : null, fmtSize(video.sizeBytes)]
          .filter(Boolean)
          .join(' · '),
      ),
      h(
        'div',
        { class: 'actions' },
        h('a', { class: 'btn small', href: video.url, download: video.name }, 'Download'),
        h('button', { class: 'small danger', type: 'button', onClick: () => remove(video) }, 'Delete'),
      ),
    ),
  );

export const loadLibrary = async () => {
  try {
    const videos = await api.videos();
    grid.replaceChildren(...videos.map(card));
    emptyMsg.hidden = videos.length > 0;
  } catch {
    grid.replaceChildren();
    emptyMsg.hidden = false;
    emptyMsg.textContent = 'Could not load the library.';
  }
};

export const initLibrary = () => {
  document.getElementById('libraryRefresh').addEventListener('click', loadLibrary);
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => player.pause());
  loadLibrary();
};
