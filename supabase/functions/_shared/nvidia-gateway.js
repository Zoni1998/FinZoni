// Shared between Vercel and the optional Supabase Edge Function.
// Only the platform's environment supplies credentials and the Auth URL.
const windows = new Map();
const fail = (status, error) => ({ status, data: { error } });

function allowed(id) {
  const now = Date.now();
  for (const [key, bucket] of windows) {
    if (bucket.until <= now) windows.delete(key);
  }
  if (!windows.has(id)) {
    if (windows.size >= 5000) return false;
    windows.set(id, { count: 0, until: now + 60000 });
  }
  return ++windows.get(id).count <= 20;
}

function validChat(body) {
  const { messages, model, max_tokens, temperature, top_p, tools } = body;
  return Array.isArray(messages) && messages.length > 0 &&
    messages.every(m => ['user', 'assistant', 'system', 'tool'].includes(m?.role) &&
      (typeof m.content === 'string' || (m.role === 'assistant' && Array.isArray(m.tool_calls)))) &&
    (model === undefined || (typeof model === 'string' && /^[\w./:-]{1,160}$/.test(model))) &&
    (max_tokens === undefined || (Number.isInteger(max_tokens) && max_tokens > 0 && max_tokens <= 4096)) &&
    (temperature === undefined || (Number.isFinite(temperature) && temperature >= 0 && temperature <= 2)) &&
    (top_p === undefined || (Number.isFinite(top_p) && top_p > 0 && top_p <= 1)) &&
    (tools == null || Array.isArray(tools));
}

export async function handleNvidia(authorization, contentType, readBody, env, requestNvidia) {
  if (!/^Bearer [^\s,]+$/i.test(authorization)) return fail(401, 'AUTH_REQUIRED');
  if (!/^application\/json(?:;|$)/i.test(contentType)) return fail(415, 'JSON_REQUIRED');
  const key = env('NVIDIA_API_KEY');
  const url = env('SUPABASE_URL');
  const publicKey = env('SUPABASE_PUBLISHABLE_KEY') || env('SUPABASE_ANON_KEY');
  if (!key || !publicKey || !url?.startsWith('https://')) return fail(503, 'AI_UNAVAILABLE');

  let body;
  try {
    body = await readBody();
    if (new TextEncoder().encode(JSON.stringify(body)).length > 262144) return fail(413, 'REQUEST_TOO_LARGE');
  } catch {
    return fail(400, 'INVALID_JSON');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body) || 'apiKey' in body) return fail(400, 'INVALID_REQUEST');
  const { action = 'chat' } = body;
  if (action !== 'models' && !(action === 'chat' && validChat(body))) return fail(400, 'INVALID_REQUEST');

  try {
    const auth = await fetch(new URL('/auth/v1/user', url), {
      headers: { authorization, apikey: publicKey },
      redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000)
    });
    if (auth.status === 429 || auth.status >= 500) return fail(503, 'AUTH_UNAVAILABLE');
    if (!auth.ok) return fail(401, 'INVALID_SESSION');
    const user = await auth.json();
    if (!user?.id || user.is_anonymous) return fail(401, 'INVALID_SESSION');
    if (!allowed(user.id)) return fail(429, 'RATE_LIMITED');
  } catch {
    return fail(503, 'AUTH_UNAVAILABLE');
  }

  try {
    const result = await requestNvidia(action, action === 'models' ? {} : body, key, { budgetMs: 52000 });
    if (result.status >= 200 && result.status < 300) return result;
    // Upstream errors may reflect request content. Do not relay their bodies.
    return fail(result.status === 401 || result.status === 403 ? 502 : result.status,
      result.status === 504 ? 'NVIDIA_TIMEOUT' : 'NVIDIA_REQUEST_FAILED');
  } catch {
    return fail(502, 'NVIDIA_CONNECTION_FAILED');
  }
}
