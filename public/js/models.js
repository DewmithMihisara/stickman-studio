import { api } from './api.js';

const btn = document.getElementById('modelsBtn');
const info = document.getElementById('modelsInfo');

const LABELS = {
  starting: 'Starting models…',
  stopping: 'Stopping models…',
  running: 'Stop models',
  unavailable: 'No models installed',
};

let status = null;
let timer = null;
let onChange = () => {};

const render = () => {
  const state = status?.state ?? 'offline';
  btn.textContent = LABELS[state] || 'Start models';
  btn.disabled = state === 'starting' || state === 'stopping' || state === 'unavailable' || state === 'offline';
  btn.className = state === 'running' ? 'danger' : 'primary';
  btn.title = status?.services?.map((s) => `${s.name}: ${s.up ? 'running' : 'stopped'}${s.detail ? ` (${s.detail})` : ''}`).join('\n') || '';
  info.textContent = status ? status.error || '' : 'Server offline';
  onChange(Boolean(status?.ready));
};

const poll = async () => {
  clearTimeout(timer);
  try {
    status = await api.models();
  } catch {
    status = null;
  }
  render();
  const busy = status?.state === 'starting' || status?.state === 'stopping';
  timer = setTimeout(poll, busy ? 1500 : 10000);
};

const toggle = async () => {
  const stopping = status?.state === 'running';
  if (stopping) {
    const job = await api.activeJob().catch(() => null);
    if (job && !confirm('A video is being generated. Stop the models and cancel it?')) return;
  }
  btn.disabled = true;
  try {
    status = stopping ? await api.stopModels() : await api.startModels();
  } catch (err) {
    status = { ...status, error: err.message };
  }
  poll();
};

export const initModels = ({ onReady }) => {
  onChange = onReady;
  btn.addEventListener('click', toggle);
  poll();
};
