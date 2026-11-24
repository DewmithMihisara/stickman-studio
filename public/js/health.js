import { api, h } from './api.js';

const box = document.getElementById('health');

const render = (health) => {
  box.replaceChildren(
    ...health.checks.map((c) => h('span', { class: `chip ${c.ok ? 'ok' : c.optional ? 'off' : 'bad'}`, title: c.detail }, c.name)),
  );
};

export const loadHealth = async (force = false) => {
  box.replaceChildren(h('span', { class: 'chip' }, 'Checking…'));
  try {
    render(await api.health(force));
  } catch {
    box.replaceChildren(h('span', { class: 'chip bad', title: 'Is the server running?' }, 'Server offline'));
  }
};

export const initHealth = () => {
  document.getElementById('healthRefresh').addEventListener('click', () => loadHealth(true));
  loadHealth();
};
