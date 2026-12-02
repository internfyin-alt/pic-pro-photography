type Optimization = { id: number; file: File };
type JpegOptimizer = (bytes: Uint8Array, options: string[]) => { data?: Uint8Array };
const worker = self as unknown as {
  jpegtran?: JpegOptimizer;
  importScripts: (url: string) => void;
  onmessage: (event: MessageEvent<Optimization>) => void;
  postMessage: (result: { id: number; file?: File }) => void;
};
let pngCodec: Promise<typeof import('@jsquash/oxipng/codec/pkg/squoosh_oxipng.js')> | undefined;

// Keep compound JPEGs intact. They can carry additional images or motion data after the first EOI.
function isSingleJpeg(bytes: Uint8Array) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;
  for (let position = 2; position < bytes.length;) {
    if (bytes[position++] !== 0xff) continue;
    while (bytes[position] === 0xff) position++;
    const marker = bytes[position++];
    if (marker === 0 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (marker === 0xd9) return position === bytes.length;
    if (marker === 0xd8 || position + 2 > bytes.length) return false;
    const length = (bytes[position] << 8) | bytes[position + 1];
    if (length < 2 || position + length > bytes.length) return false;
    position += length;
  }
  return false;
}

async function optimize(file: File) {
  if (file.type === 'image/jpeg') {
    const input = new Uint8Array(await file.arrayBuffer());
    if (!isSingleJpeg(input)) return;
    if (!worker.jpegtran) worker.importScripts(new URL('js-mozjpeg/src/jpegtran.min.js', import.meta.url).href);
    const output = worker.jpegtran?.(input, ['-copy', 'all', '-optimize', '-progressive']).data;
    if (output?.length && output.length < file.size) return output.slice().buffer;
  }
  if (file.type === 'image/png') {
    // A single-threaded codec keeps the worker usable on pages without cross-origin isolation.
    pngCodec ??= import('@jsquash/oxipng/codec/pkg/squoosh_oxipng.js').then(async codec => {
      await codec.default();
      return codec;
    });
    const { optimise } = await pngCodec;
    const output = optimise(new Uint8Array(await file.arrayBuffer()), 1, false, false);
    if (output.length && output.length < file.size) return output.slice().buffer;
  }
}

worker.onmessage = async ({ data: { id, file } }) => {
  try {
    const bytes = await optimize(file);
    if (bytes) {
      worker.postMessage({ id, file: new File([bytes], file.name, { type: file.type, lastModified: file.lastModified }) });
      return;
    }
  } catch {
    // The original is still available when a codec cannot optimize the file.
  }
  worker.postMessage({ id });
};
