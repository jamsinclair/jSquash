import { readFile } from 'node:fs/promises';
import path from 'node:path';
import optimise from '@jsquash/oxipng/optimise';

export async function GET(request) {
  const codec = new URL(request.url).searchParams.get('codec');
  if (codec !== 'oxipng') {
    return new Response('unknown codec', { status: 400 });
  }
  // Next.js runs from the app folder, so the shared sample is one level up
  const file = await readFile(path.join(process.cwd(), '..', 'shared', 'sample.png'));
  const png = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  return new Response(await optimise(png), {
    headers: { 'content-type': 'image/png' },
  });
}
