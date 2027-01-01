import avif from '@jsquash/avif/encode';
import jxl from '@jsquash/jxl/encode';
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
  return new Response('unknown codec', { status: 400 });
}
