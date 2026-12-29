import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { MongoClient } from 'mongodb';
import { createApp } from './app.js';
import { createStore } from './store.js';

// Needs a running MongoDB. A throwaway database is created and dropped.
const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017';
const dbName = `portfolio_test_${crypto.randomBytes(4).toString('hex')}`;
const store = await createStore({ uri, dbName, seedDir: 'server/seed' });
const password = crypto.randomBytes(12).toString('hex');
const server = createApp({ store, password, secret: 'test' }).listen(0);
after(async () => {
  server.close();
  await store.close();
  const client = new MongoClient(uri);
  await client.db(dbName).dropDatabase();
  await client.close();
});

const call = (url, { method = 'GET', body, cookie, header = true } = {}) =>
  fetch(`http://localhost:${server.address().port}${url}`, {
    method,
    headers: {
      ...(header && { 'x-requested-with': 'portfolio' }),
      ...(cookie && { cookie }),
      ...(body && !(body instanceof FormData) && { 'content-type': 'application/json' }),
    },
    body: body instanceof FormData ? body : body && JSON.stringify(body),
  });

let cookie;

test('admin routes need a session', async () => {
  assert.equal((await call('/api/admin/messages')).status, 401);
  assert.equal((await call('/api/admin/messages', { cookie: 'session=9999999999999.fake' })).status, 401);
});

test('login rejects a wrong password and accepts the right one', async () => {
  assert.equal((await call('/api/login', { method: 'POST', body: { password: 'nope' } })).status, 401);
  const ok = await call('/api/login', { method: 'POST', body: { password } });
  assert.equal(ok.status, 200);
  cookie = ok.headers.get('set-cookie').split(';')[0];
});

test('requests without the custom header are blocked', async () => {
  assert.equal((await call('/api/contact', { method: 'POST', body: {}, header: false })).status, 403);
});

test('edits are saved and unsafe links removed', async () => {
  const content = await (await call('/api/admin/content', { cookie })).json();
  content.projects = [{ title: 'Demo', code: 'javascript:alert(1)', live: 'https://example.com' }];
  assert.equal((await call('/api/admin/content', { method: 'PUT', body: content, cookie })).status, 200);
  const saved = await (await call('/api/content')).json();
  assert.equal(saved.projects[0].code, '');
  assert.equal(saved.projects[0].live, 'https://example.com');
});

test('contact messages reach the inbox', async () => {
  assert.equal((await call('/api/contact', { method: 'POST', body: { name: '', email: 'x', message: '' } })).status, 400);
  const body = { name: 'Asha', email: 'asha@example.com', message: 'Hello Ravi, nice portfolio!' };
  assert.equal((await call('/api/contact', { method: 'POST', body })).status, 200);
  const inbox = await (await call('/api/admin/messages', { cookie })).json();
  assert.equal(inbox[0].name, 'Asha');
});

test('uploads accept images and refuse disguised files', async () => {
  const send = (bytes, name) => {
    const form = new FormData();
    form.append('file', new Blob([bytes]), name);
    return call('/api/admin/upload', { method: 'POST', body: form, cookie });
  };
  assert.equal((await send('<script>alert(1)</script>', 'photo.png')).status, 400);
  const res = await send(Buffer.from('89504e470d0a1a0a', 'hex'), 'a.png');
  assert.match((await res.json()).url, /^\/uploads\/.+\.png$/);
});

test('drafts stay private until published', async () => {
  const content = await (await call('/api/admin/content', { cookie })).json();
  content.posts = [
    { title: 'Secret draft', body: 'not ready' },
    { title: 'My first lab', body: '## Steps', published: true, type: 'Case study' },
  ];
  await call('/api/admin/content', { method: 'PUT', body: content, cookie });
  const visible = await (await call('/api/content')).json();
  assert.deepEqual(visible.posts.map((p) => p.slug), ['my-first-lab']);
  assert.equal(visible.posts[0].body, undefined);
  assert.equal((await call('/api/posts/secret-draft')).status, 404);
  assert.equal((await call('/api/posts/secret-draft', { cookie })).status, 200);
  assert.equal((await (await call('/api/posts/my-first-lab')).json()).post.body, '## Steps');
});

test('uploaded files and section order are kept in the database', async () => {
  const photo = await call('/uploads/ravi-raj.webp');
  assert.equal(photo.headers.get('content-type'), 'image/webp');
  const content = await (await call('/api/admin/content', { cookie })).json();
  content.order = ['contact', 'nonsense'];
  const saved = await (await call('/api/admin/content', { method: 'PUT', body: content, cookie })).json();
  assert.equal(saved.order[0], 'contact');
  assert.equal(saved.order.includes('nonsense'), false);
  assert.equal(saved.order.length, 11);
});

test('repeated wrong passwords are blocked', async () => {
  let status;
  for (let i = 0; i < 11; i += 1) status = (await call('/api/login', { method: 'POST', body: { password: 'nope' } })).status;
  assert.equal(status, 429);
});

test('public content and uploads can be cached by the CDN, private data cannot', async () => {
  assert.match((await call('/api/content')).headers.get('netlify-cdn-cache-control'), /stale-while-revalidate/);
  assert.match((await call('/uploads/ravi-raj.webp')).headers.get('netlify-cdn-cache-control'), /s-maxage/);
  assert.equal((await call('/api/admin/content', { cookie })).headers.get('netlify-cdn-cache-control'), null);
});
