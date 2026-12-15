// The gateway owns consent callbacks, bank credentials and ownership checks.
const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_.:-]{1,160}$/.test(value);
const secure = value => {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.hash) throw Error();
  return url;
};

function config() {
  const env = process.env;
  if (!env.SUPABASE_ANON_KEY || !env.OPEN_FINANCE_GATEWAY_KEY) return null;
  try {
    return {
      auth: new URL('/auth/v1/user', secure(env.SUPABASE_URL)),
      anon: env.SUPABASE_ANON_KEY,
      gateway: secure(env.OPEN_FINANCE_GATEWAY_URL),
      key: env.OPEN_FINANCE_GATEWAY_KEY,
      origin: secure(env.OPEN_FINANCE_CONSENT_ORIGIN).origin
    };
  } catch { return null; }
}

function request(body) {
  const {action, connectionId, month} = body || {};
  if (action === 'list') return {action};
  if (action === 'consent') return {action, scope: 'transactions:read'};
  if (!validId(connectionId)) return null;
  if (action === 'revoke') return {action, connectionId};
  if (action === 'transactions' && typeof month === 'string' && /^20\d\d-(0[1-9]|1[012])$/.test(month)) {
    return {action, connectionId, month};
  }
  return null;
}

function label(value) {
  if (typeof value !== 'string' || !value.trim()) throw Error();
  return value.trim().slice(0, 160);
}

function project(data, input, origin) {
  switch (input.action) {
    case 'consent': {
      const url = secure(data.url);
      if (url.origin !== origin) throw Error();
      return {url: url.href};
    }
    case 'revoke':
      if (data.revoked !== true) throw Error();
      return {revoked: true};
    case 'list':
      return {connections: data.connections.map(({id, name, status}) => {
        if (!validId(id) || !['active', 'expired', 'pending', 'revoked'].includes(status)) throw Error();
        return {id, name: label(name), status};
      })};
    case 'transactions':
      if (data.complete !== true || data.transactions.length > 2000) throw Error();
      return {transactions: data.transactions.map(({id, date, description, account, cents, currency}) => {
        if (!validId(id) || currency !== 'BRL' || !Number.isSafeInteger(cents) || !cents ||
            Math.abs(cents) > 1e11 || typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date) ||
            date.slice(0,7) !== input.month || new Date(date).toISOString().slice(0,10) !== date) throw Error();
        return {id, date, cents, description: label(description), account: label(account)};
      })};
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const fail = (status, error) => res.status(status).json({error});
  if (req.method !== 'POST') return fail(405, 'method');
  const cfg = config();
  if (!cfg) return fail(503, 'unavailable');
  const input = request(req.body);
  if (!input) return fail(400, 'invalid');
  const authorization = req.headers.authorization;
  if (!/^Bearer [\w.-]+$/.test(authorization)) return fail(401, 'session');
  try {
    const auth = await fetch(cfg.auth, {
      headers: {authorization, apikey: cfg.anon}, redirect: 'error', signal: AbortSignal.timeout(6000)
    });
    if (!auth.ok) return fail(401, 'session');
    const {id} = await auth.json();
    if (!validId(id)) return fail(401, 'session');
    const response = await fetch(cfg.gateway, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.key},
      body: JSON.stringify({...input, userId: id})
    });
    if (!response.ok) throw Error();
    return res.status(200).json(project(await response.json(), input, cfg.origin));
  } catch { return fail(502, 'gateway'); }
}
