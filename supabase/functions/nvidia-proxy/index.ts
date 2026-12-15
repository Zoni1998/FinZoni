import { requestNvidia } from '../_shared/nvidia-client.js';
import { handleNvidia } from '../_shared/nvidia-gateway.js';

Deno.serve(async (req: Request) => {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  const origin = Deno.env.get('FINZONI_WEB_ORIGIN');
  if (origin && origin === req.headers.get('origin')) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Headers', 'authorization, x-client-info, apikey, content-type');
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    if (req.method === 'OPTIONS') return new Response(null, { headers, status: 204 });
  }
  if (req.method !== 'POST') return Response.json({ error: 'Method Not Allowed' }, { headers, status: 405 });
  const result = await handleNvidia(
    req.headers.get('authorization'), req.headers.get('content-type'), () => req.json(),
    (name: string) => Deno.env.get(name), requestNvidia
  );
  return Response.json(result.data, { headers, status: result.status });
});
