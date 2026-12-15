import { requestNvidia } from './_nvidia-client.js';
import { handleNvidia } from '../supabase/functions/_shared/nvidia-gateway.js';

export const maxDuration = 60;
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const result = await handleNvidia(
    req.headers?.authorization, req.headers?.['content-type'], () => req.body,
    name => process.env[name], requestNvidia
  );
  return res.status(result.status).json(result.data);
}
