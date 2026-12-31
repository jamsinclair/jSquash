import test from 'ava';
import { simd, threads } from '@jsquash/oxipng/features.js';

test('reports SIMD and threads support in Node', (t) => {
  t.true(simd());
  t.true(threads());
});

test('threads is false without SharedArrayBuffer', (t) => {
  const original = globalThis.SharedArrayBuffer;
  // @ts-expect-error removing the global for this test only
  delete globalThis.SharedArrayBuffer;
  try {
    t.false(threads());
  } finally {
    globalThis.SharedArrayBuffer = original;
  }
});

test('threads is false when postMessage throws, as on a page that is not cross-origin isolated', (t) => {
  const original = globalThis.MessageChannel;
  class ThrowingChannel {
    port1 = {
      postMessage() {
        throw new DOMException('not isolated', 'DataCloneError');
      },
    };
  }
  globalThis.MessageChannel =
    ThrowingChannel as unknown as typeof MessageChannel;
  try {
    t.false(threads());
  } finally {
    globalThis.MessageChannel = original;
  }
});
