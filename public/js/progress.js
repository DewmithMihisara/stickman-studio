import { api, fmtTime, h } from './api.js';

const panel = document.getElementById('jobPanel');
const STEPS = [
  ['preparing', 'Prepare'],
  ['aligning', 'Align'],
  ['directing', 'Direct'],
  ['images', 'Images'],
  ['bundling', 'Bundle'],
  ['rendering', 'Render'],
  ['encoding', 'Encode'],
];

let pollTimer = null;
let handlers = {};

const steps = (stage) => {
  const idx = STEPS.findIndex(([key]) => key === stage);
  return h(
    'div',
    { class: 'steps' },
    STEPS.map(([key, label], i) =>
      h('div', { class: `step ${i < idx || stage === 'done' ? 'done' : ''} ${key === stage ? 'current' : ''}` }, label),
    ),
  );
};

const warnings = (job) =>
  job.warnings?.length ? h('ul', { class: 'warnings' }, job.warnings.map((w) => h('li', {}, w))) : null;

const log = (job) =>
  h('details', { class: 'log-toggle' }, h('summary', {}, 'Renderer log'), h('pre', { class: 'log' }, job.log.join('\n')));

const stageText = (job) => {
  if (job.stage === 'rendering' && job.frames) return `Rendering frame ${job.frames.done} / ${job.frames.total}`;
  return {
    preparing: 'Preparing script and audio',
    aligning: 'Syncing words to the voiceover',
    directing: 'AI is directing the scenes',
    images: job.images ? `Drawing image ${job.images.done} / ${job.images.total}` : 'Drawing scene images',
    bundling: 'Bundling the animation',
    encoding: 'Encoding MP4',
  }[job.stage] || job.stage;
};

const renderRunning = (job) => {
  const left = job.progress > 15 ? (job.elapsedSeconds * (100 - job.progress)) / job.progress : null;
  panel.replaceChildren(
    steps(job.stage),
    h('div', { class: 'bar' }, h('div', { style: `width:${job.progress}%` })),
    h(
      'div',
      { class: 'meta' },
      h('span', {}, h('strong', {}, `${job.progress}%`), ' ', stageText(job)),
      h('span', {}, `Elapsed ${fmtTime(job.elapsedSeconds)}`, left ? ` · ~${fmtTime(left)} left` : ''),
    ),
    warnings(job),
    h(
      'div',
      { class: 'actions' },
      h('button', { class: 'danger small', type: 'button', onClick: () => cancel(job.id) }, 'Cancel'),
    ),
    log(job),
  );
};

const renderDone = (job) => {
  const url = `/videos/${encodeURIComponent(job.output)}`;
  panel.replaceChildren(
    h(
      'div',
      { class: 'result' },
      h('video', { src: url, controls: true, playsInline: true }),
      h('div', { class: 'meta' }, h('span', {}, `Finished in ${fmtTime(job.elapsedSeconds)}`), h('span', {}, job.timing || '')),
      warnings(job),
      h(
        'div',
        { class: 'actions' },
        h('a', { class: 'btn', href: url, download: job.output }, 'Download MP4'),
      ),
    ),
  );
};

const renderFailed = (job) => {
  panel.replaceChildren(
    h('div', { class: 'error-box' }, job.status === 'cancelled' ? 'Generation was cancelled.' : 'Generation failed.'),
    job.error ? h('pre', { class: 'log' }, job.error) : null,
    warnings(job),
    job.log?.length ? log(job) : null,
  );
};

export const renderJob = (job) => {
  if (!job) return;
  if (job.status === 'running') renderRunning(job);
  else if (job.status === 'done') renderDone(job);
  else renderFailed(job);
};

const poll = async (id) => {
  clearTimeout(pollTimer);
  try {
    const job = await api.job(id);
    const wasOpen = panel.querySelector('details.log-toggle')?.open;
    renderJob(job);
    if (wasOpen) panel.querySelector('details.log-toggle')?.setAttribute('open', '');
    if (job.status === 'running') {
      pollTimer = setTimeout(() => poll(id), 1000);
    } else {
      handlers.onFinish?.(job);
    }
  } catch {
    pollTimer = setTimeout(() => poll(id), 3000);
  }
};

const cancel = async (id) => {
  if (!confirm('Cancel this video?')) return;
  await api.cancelJob(id).catch(() => {});
  poll(id);
};

export const trackJob = (job) => {
  localStorage.setItem('lastJobId', job.id);
  handlers.onStart?.(job);
  renderJob(job);
  poll(job.id);
};

export const initProgress = async (opts) => {
  handlers = opts;
  const active = await api.activeJob().catch(() => null);
  if (active) return trackJob(active);
  const lastId = localStorage.getItem('lastJobId');
  if (lastId) {
    const last = await api.job(lastId).catch(() => null);
    if (last) renderJob(last);
  }
};
