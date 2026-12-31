// The page starts one module worker. The worker posts its report back.
const worker = new Worker(new URL('./worker.js', import.meta.url), {
  type: 'module',
});
worker.addEventListener('message', (event) => {
  window.__jsquash = event.data;
});
worker.addEventListener('error', (event) => {
  window.__jsquash = { fatal: event.message || 'worker failed to start' };
});
