import { encode as avif } from '@jsquash/avif';
import { encode as jxl } from '@jsquash/jxl';
import { optimise } from '@jsquash/oxipng';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { sampleRaw } from '../../../../shared/sample.js';

export async function GET(request) {
  const codec = new URL(request.url).searchParams.get('codec');
  if (codec === 'avif') {
    return new Response(await avif(sampleRaw()), {
      headers: { 'content-type': 'image/avif' },
    });
  }
  if (codec === 'jxl') {
    return new Response(await jxl(sampleRaw()), {
      headers: { 'content-type': 'image/jxl' },
    });
  }
  if (codec === 'oxipng') {
    const file = await readFile(path.join(process.cwd(), '..', 'shared', 'sample.png'));
    const png = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
    return new Response(await optimise(png), {
      headers: { 'content-type': 'image/png' },
    });
  }
  return new Response('unknown codec', { status: 400 });
}
