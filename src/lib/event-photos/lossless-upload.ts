export function createPhotoOptimizer() {
  let worker: Worker | undefined;
  let nextId = 0;
  const pending = new Map<number, (optimized?: File) => void>();

  function close() {
    worker?.terminate();
    worker = undefined;
    for (const finish of pending.values()) finish();
    pending.clear();
  }

  try {
    worker = new Worker(new URL('./lossless-photo.worker.ts', import.meta.url));
    worker.onmessage = ({ data }: MessageEvent<{ id: number; file?: File }>) => pending.get(data.id)?.(data.file);
    worker.onerror = close;
  } catch {
    // Some browsers or environments cannot load a worker.
  }

  function optimize(file: File): Promise<File> {
    if (!worker || (file.type !== 'image/jpeg' && file.type !== 'image/png')) return Promise.resolve(file);
    const active = worker;
    const id = ++nextId;
    return new Promise(resolve => {
      const timer = window.setTimeout(close, 12_000);
      pending.set(id, optimized => {
        window.clearTimeout(timer);
        pending.delete(id);
        resolve(optimized ?? file);
      });
      try {
        active.postMessage({ id, file });
      } catch {
        close();
      }
    });
  }

  return { optimize, close };
}
