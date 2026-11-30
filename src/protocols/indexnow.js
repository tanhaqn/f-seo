import crypto from 'node:crypto';

export function generateIndexNowKey() {
  return crypto.randomBytes(16).toString('hex');
}

export function buildIndexNowPayload({ host, key, keyLocation, urls = [] }) {
  if (!host) {
    throw new Error('Missing required `host` parameter (e.g. example.com)');
  }
  if (!key || !/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
    throw new Error('IndexNow key must be 8-128 alphanumeric or hyphen characters');
  }

  const cleanHost = host.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const urlList = urls
    .map((u) => String(u).trim())
    .filter(Boolean)
    .map((u) => (/^https?:\/\//i.test(u) ? u : `https://${cleanHost}/${u.replace(/^\/+/, '')}`));

  if (urlList.length === 0) {
    throw new Error('At least one URL is required');
  }

  return {
    host: cleanHost,
    key,
    keyLocation: keyLocation || `https://${cleanHost}/${key}.txt`,
    urlList
  };
}

export async function submitIndexNow(
  options,
  { dryRun = false, endpoint = 'https://api.indexnow.org/indexnow' } = {}
) {
  const payload = buildIndexNowPayload(options);

  if (dryRun) {
    return { ok: true, dryRun: true, status: 200, endpoint, payload };
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload)
  });

  const body = await res.text().catch(() => '');
  return {
    ok: res.status === 200 || res.status === 202,
    dryRun: false,
    status: res.status,
    endpoint,
    payload,
    responseText: body
  };
}
