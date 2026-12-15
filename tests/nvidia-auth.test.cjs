const test = require('node:test');
const assert = require('node:assert/strict');

test('Vercel AI routes require Supabase identity and keep provider credentials server-side', async t => {
  const { default: handler } = await import('../api/nvidia-proxy.js');
  assert.equal(handler, (await import('../api/nvidia.js')).default);
  const config = { NVIDIA_API_KEY: 'test-provider', SUPABASE_URL: 'https://auth.invalid', SUPABASE_PUBLISHABLE_KEY: 'test-public' };
  const original = process.env;
  process.env = { ...original, ...config };
  t.after(() => { process.env = original; });
  let user = null, authCalls = 0, providerCalls = 0;
  t.mock.method(global, 'fetch', async (url, options) => {
    if (String(url) === 'https://auth.invalid/auth/v1/user') {
      authCalls++;
      assert.equal(options.headers.authorization, 'Bearer example');
      assert.equal(options.headers.apikey, config.SUPABASE_PUBLISHABLE_KEY);
      return Response.json(user, { status: user ? 200 : 401 });
    }
    providerCalls++;
    assert.equal(options.headers.Authorization, 'Bearer test-provider');
    if (options.method === 'GET') return Response.json({ data: [] });
    const body = JSON.parse(options.body);
    assert.equal(body.user_id, undefined);
    if (body.model === 'bad') return Response.json({ error: 'private diagnostics' }, { status: 400 });
    return Response.json({ choices: [{ message: { content: 'ok' } }] });
  });
  const chat = { messages: [{ role: 'user', content: 'hello' }], user_id: 'ignored' };
  async function call(body, status, authorization = 'Bearer example') {
    const res = {
      setHeader(name, value) { assert.equal(name, 'Cache-Control'); assert.equal(value, 'no-store'); },
      status(value) { assert.equal(value, status); return this; },
      json(value) { return value; }
    };
    return handler({ method: 'POST', headers: { authorization, 'content-type': 'application/json' }, body }, res);
  }
  await call(chat, 401, '');
  await call({ ...chat, apiKey: 'client' }, 400);
  await call({ ...chat, max_tokens: 4100 }, 400);
  await call({ ...chat, other: 'x'.repeat(262144) }, 413);
  delete process.env.NVIDIA_API_KEY;
  await call(chat, 503);
  process.env.NVIDIA_API_KEY = config.NVIDIA_API_KEY;
  assert.equal(authCalls, 0);
  await call(chat, 401);
  user = { id: 'anonymous', is_anonymous: true };
  await call({ action: 'models' }, 401);
  assert.equal(providerCalls, 0);
  user = { id: 'first' };
  assert.equal((await call(chat, 200)).choices[0].message.content, 'ok');
  assert.equal((await call({ ...chat, model: 'bad' }, 400)).error, 'NVIDIA_REQUEST_FAILED');
  for (let i = 0; i < 18; i++) await call({ action: 'models' }, 200);
  await call(chat, 429);
  assert.equal(providerCalls, 20);
  user = { id: 'other' };
  await call(chat, 200);
});
