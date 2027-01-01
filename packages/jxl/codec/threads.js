// The package starts the threads, so that this file never points at itself.
// Turbopack hangs on a file that does. See createWorker in encode.ts.
LibraryManager.library.$PThread.allocateUnusedWorker = () => {
  const worker = Module['createWorker']();
  PThread.unusedWorkers.push(worker);
  return worker;
};

addToLibrary({
  emscripten_num_logical_cores: () => Module['threads'],
});
