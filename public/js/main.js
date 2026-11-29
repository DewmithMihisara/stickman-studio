import { api } from './api.js';
import { initForm, setBusy, setModelsReady } from './form.js';
import { initHealth, loadHealth } from './health.js';
import { initLibrary, loadLibrary } from './library.js';
import { initModels } from './models.js';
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

let modelsReady = null;
initModels({
  onReady: (ready) => {
    setModelsReady(ready);
    if (modelsReady !== null && ready !== modelsReady) loadHealth(true);
    modelsReady = ready;
  },
});
