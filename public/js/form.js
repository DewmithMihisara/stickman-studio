import { fmtTime, h } from './api.js';

const MIN_SEC = 60;
const MAX_SEC = 180;
const WORDS_PER_SEC = 2.5;

const $ = (id) => document.getElementById(id);
const scriptInput = $('scriptInput');
const generateBtn = $('generateBtn');
const formMsg = $('formMsg');
const audioMsg = $('audioMsg');

const state = { audio: null, audioSeconds: null, music: null, busy: false, modelsReady: false };

const countWords = (text) =>
  text.replace(/\[[^\]]*\]/g, ' ').split(/\s+/).filter(Boolean).length;

const readDuration = (file) =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(audio.duration);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    audio.src = url;
  });

const update = () => {
  const words = countWords(scriptInput.value);
  const est = words / WORDS_PER_SEC;
  $('scriptStats').textContent = words
    ? `${words} words · about ${fmtTime(est)} when spoken`
    : '0 words';

  audioMsg.className = 'msg';
  audioMsg.textContent = '';
  if (state.audioSeconds) {
    if (state.audioSeconds < MIN_SEC || state.audioSeconds > MAX_SEC) {
      audioMsg.className = 'msg warn';
      audioMsg.textContent = `Voiceover is ${fmtTime(state.audioSeconds)}. Shorts work best between 1:00 and 3:00.`;
    } else if (words && Math.abs(est - state.audioSeconds) / state.audioSeconds > 0.45) {
      audioMsg.className = 'msg warn';
      audioMsg.textContent = 'The script length looks very different from the voiceover. Make sure they match.';
    }
  }
  generateBtn.disabled = state.busy || !state.modelsReady || !words || !state.audio;
  generateBtn.title = state.modelsReady ? '' : 'Start the models first';
};

const makeDrop = (zone, input, { onFile, label }) => {
  const empty = zone.innerHTML;
  const show = (file, extra = '') => {
    if (!file) {
      zone.classList.remove('has-file');
      zone.innerHTML = empty;
      return;
    }
    zone.classList.add('has-file');
    zone.replaceChildren(
      h(
        'div',
        { class: 'file' },
        h('div', {}, h('div', { class: 'name' }, file.name), h('div', { class: 'hint' }, extra)),
        h(
          'button',
          {
            class: 'small',
            type: 'button',
            onClick: (e) => {
              e.stopPropagation();
              input.value = '';
              onFile(null, show);
            },
          },
          'Remove',
        ),
      ),
    );
  };
  const pick = (file) => {
    if (file && !/^audio\//.test(file.type) && !/\.(mp3|wav|m4a)$/i.test(file.name)) {
      formMsg.textContent = `${label} must be an audio file.`;
      return;
    }
    formMsg.textContent = '';
    onFile(file, show);
  };
  zone.addEventListener('click', () => input.click());
  zone.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && input.click());
  input.addEventListener('change', () => pick(input.files[0]));
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('dragover');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    pick(e.dataTransfer.files[0]);
  });
};

export const setBusy = (busy) => {
  state.busy = busy;
  generateBtn.textContent = busy ? 'Generating…' : 'Generate video';
  update();
};

export const setModelsReady = (ready) => {
  state.modelsReady = ready;
  update();
};

export const initForm = ({ onSubmit }) => {
  scriptInput.value = localStorage.getItem('draftScript') || '';
  scriptInput.addEventListener('input', () => {
    localStorage.setItem('draftScript', scriptInput.value);
    update();
  });

  makeDrop($('audioDrop'), $('audioInput'), {
    label: 'Voiceover',
    onFile: async (file, show) => {
      state.audio = file;
      state.audioSeconds = file ? await readDuration(file) : null;
      show(file, file ? `${fmtTime(state.audioSeconds)} · ${(file.size / 1048576).toFixed(1)} MB` : '');
      update();
    },
  });
  makeDrop($('musicDrop'), $('musicInput'), {
    label: 'Music',
    onFile: (file, show) => {
      state.music = file;
      show(file, file ? 'Plays quietly under the narration' : '');
    },
  });

  $('createForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (generateBtn.disabled) return;
    formMsg.textContent = '';
    const form = new FormData();
    form.append('script', scriptInput.value.trim());
    form.append('audio', state.audio);
    if (state.music) form.append('music', state.music);
    try {
      await onSubmit(form);
    } catch (err) {
      formMsg.textContent = err.message;
    }
  });
  update();
};
