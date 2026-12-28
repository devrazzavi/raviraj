export async function api(path, { method = 'GET', body } = {}) {
  const isForm = body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'x-requested-with': 'portfolio', ...(body && !isForm && { 'content-type': 'application/json' }) },
    body: isForm ? body : body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed. Is the server running?'), { status: res.status, fields: data.errors });
  return data;
}

export const splitList = (s = '') => s.split(',').map((x) => x.trim()).filter(Boolean);
