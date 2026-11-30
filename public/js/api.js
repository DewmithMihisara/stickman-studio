const json = async (res) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
};

export const api = {
  health: (force = false) => fetch(`/api/health${force ? '?force=1' : ''}`).then(json),
  models: () => fetch('/api/models').then(json),
  startModels: () => fetch('/api/models/start', { method: 'POST' }).then(json),
  usage: () => fetch('/api/usage').then(json),
  stopModels: () => fetch('/api/models/stop', { method: 'POST' }).then(json),
  createJob: (form) => fetch('/api/jobs', { method: 'POST', body: form }).then(json),
  job: (id) => fetch(`/api/jobs/${id}`).then(json),
  activeJob: () => fetch('/api/jobs/active').then(json),
  cancelJob: (id) => fetch(`/api/jobs/${id}/cancel`, { method: 'POST' }).then(json),
  videos: () => fetch('/api/videos').then(json),
  deleteVideo: (name) => fetch(`/api/videos/${encodeURIComponent(name)}`, { method: 'DELETE' }).then(json),
};

export const fmtTime = (sec) => {
  if (sec == null || !Number.isFinite(sec)) return '–';
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const fmtSize = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;

export const fmtDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const h = (tag, props = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') node.className = v;
    else if (k in node && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c != null && c !== false) node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
};
