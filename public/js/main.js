import { api } from './api.js';
import { initForm, setBusy } from './form.js';
import { initHealth } from './health.js';
import { initLibrary, loadLibrary } from './library.js';
import { initProgress, trackJob } from './progress.js';

initHealth();
initLibrary();

initForm({
  onSubmit: async (form) => {
    setBusy(true);
    try {
      trackJob(await api.createJob(form));
    } catch (err) {
      setBusy(false);
      throw err;
    }
  },
});

initProgress({
  onStart: () => setBusy(true),
  onFinish: (job) => {
    setBusy(false);
    if (job.status === 'done') loadLibrary();
  },
});
