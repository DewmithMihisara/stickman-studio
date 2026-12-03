import { api, h } from './api.js';

const btn = document.getElementById('modelsBtn');
const info = document.getElementById('modelsInfo');
const list = document.getElementById('modelList');
const usageBox = document.getElementById('usage');

const POLL_MS = 2000;
const BUTTON = {
  starting: 'Starting models…',
  stopping: 'Stopping models…',
  running: 'Stop models',
  unavailable: 'No models installed',
};
const STATE_TEXT = {
  starting: 'Starting…',
  stopping: 'Stopping…',
  running: 'Running',
  stopped: 'Stopped',
  error: 'Not ready',
  missing: 'Not installed',
  active: 'Working',
  idle: 'Idle',
};
const TASKS = ['whisper', 'lora', 'render', 'other', 'dashboard'];

let status = null;
let usage = null;
let timer = null;
let onChange = () => {};

const gb = (b) => (b >= 1e9 ? `${(b / 1073741824).toFixed(1)} GB` : `${Math.round(b / 1048576)} MB`);
const pct = (n) => `${n.toFixed(n < 10 ? 1 : 0)}%`;

const stats = (g) =>
  g?.procs ? h('div', { class: 'model-stats' }, `CPU ${pct(g.cpu)} · RAM ${gb(g.ram)}${g.vram ? ` · VRAM ${gb(g.vram)}` : ''}`) : null;

const row = (name, state, detail, group) =>
  h(
    'li',
    { class: `model ${state}`, title: detail || '' },
    h('div', { class: 'model-head' }, h('span', { class: 'dot' }), h('span', { class: 'model-name' }, name), h('span', { class: 'badge' }, STATE_TEXT[state] || state)),
    stats(group),
  );

const taskState = (g) => {
  if (g.key === 'dashboard') return 'running';
  return g.procs ? 'active' : 'idle';
};

const renderList = () => {
  const groups = Object.fromEntries((usage?.groups || []).map((g) => [g.key, g]));
  const services = (status?.services || []).map((s) =>
    row(s.name, s.state, s.detail, s.up || s.state === 'starting' ? groups[s.name === 'Ollama' ? 'ollama' : 'comfy'] : null),
  );
  const tasks = TASKS.map((key) => groups[key])
    .filter((g) => g && (g.procs || g.key !== 'other'))
    .map((g) => row(g.name, taskState(g), g.names?.join(', '), g));
  list.replaceChildren(...services, ...tasks);
};

const meter = (label, value, max, text, sub) =>
  h(
    'div',
    { class: 'meter' },
    h('div', { class: 'meter-head' }, h('span', {}, label), h('strong', {}, text)),
    h('div', { class: 'bar' }, h('span', { style: `width:${Math.min(100, (value / max) * 100 || 0)}%` })),
    sub ? h('div', { class: 'hint' }, sub) : null,
  );

const renderUsage = () => {
  if (usage?.unsupported) return usageBox.replaceChildren(h('div', { class: 'hint' }, 'Live usage needs Windows.'));
  if (!usage) return usageBox.replaceChildren(h('div', { class: 'hint' }, 'Measuring…'));
  const { total, machine, gpu, cores } = usage;
  usageBox.replaceChildren(
    meter('CPU', total.cpu, 100, pct(total.cpu), `of ${cores} threads`),
    meter('RAM', total.ram, machine.ram, gb(total.ram), `PC: ${gb(machine.ram - machine.freeRam)} of ${gb(machine.ram)} used`),
    gpu
      ? meter('VRAM', total.vram, gpu.total, gb(total.vram), `GPU: ${gb(gpu.used)} of ${gb(gpu.total)} used · load ${gpu.util}%`)
      : h('div', { class: 'hint' }, 'No NVIDIA GPU found.'),
  );
};

const renderButton = () => {
  const state = status?.state ?? 'offline';
  btn.textContent = BUTTON[state] || 'Start models';
  btn.disabled = ['starting', 'stopping', 'unavailable', 'offline'].includes(state);
  btn.className = `side-btn ${state === 'running' ? 'danger' : 'primary'}`;
  info.textContent = status ? status.error || '' : 'Server offline';
  onChange(Boolean(status?.ready));
};

const poll = async () => {
  clearTimeout(timer);
  if (!document.hidden) {
    [status, usage] = await Promise.all([api.models().catch(() => null), api.usage().catch(() => null)]);
    renderButton();
    renderList();
    renderUsage();
  }
  timer = setTimeout(poll, POLL_MS);
};

const toggle = async () => {
  const stopping = status?.state === 'running';
  if (stopping) {
    const job = await api.activeJob().catch(() => null);
    if (job && !confirm('A video is being generated. Stop the models and cancel it?')) return;
  }
  btn.disabled = true;
  try {
    await (stopping ? api.stopModels() : api.startModels());
  } catch (err) {
    info.textContent = err.message;
  }
  poll();
};

export const initModels = ({ onReady }) => {
  onChange = onReady;
  btn.addEventListener('click', toggle);
  document.addEventListener('visibilitychange', () => !document.hidden && poll());
  poll();
};
