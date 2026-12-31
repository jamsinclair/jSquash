'use client';

import { useEffect } from 'react';

// The page starts one module worker. The worker posts its report back.
export default function Page() {
  useEffect(() => {
    const worker = new Worker(new URL('../lib/worker.js', import.meta.url), {
      type: 'module',
    });
    worker.addEventListener('message', (event) => {
      window.__jsquash = event.data;
    });
    worker.addEventListener('error', (event) => {
      window.__jsquash = { fatal: event.message || 'worker failed to start' };
    });
  }, []);

  return <p>jSquash bundler test</p>;
}
