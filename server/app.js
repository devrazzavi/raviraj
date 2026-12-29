import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import nodemailer from 'nodemailer';
import { createAuth } from './auth.js';
import { cleanContent, detectType, isEmail, publicContent } from './validate.js';

export function createApp({ store, password, secret, production = false, smtp, distDir, clientIp = (req) => req.ip }) {
  const app = express();
  const auth = createAuth({ password, secret, secure: production });
  if (production) app.set('trust proxy', 1);

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:', 'https:'],
        'upgrade-insecure-requests': production ? [] : null,
      },
    },
  }));
  app.use(express.json({ limit: '4mb' }));
  const mime = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', pdf: 'application/pdf' };
  app.get('/uploads/:name', async (req, res) => {
    const file = await store.getFile(req.params.name);
    if (!file) return res.status(404).end();
    cdnCache(res, 's-maxage=31536000'); // upload names never get new contents
    res.set('cache-control', 'public, max-age=604800').type(mime[file.type] ?? 'application/octet-stream');
    res.send(Buffer.from(file.data.buffer));
  });

  // A custom header cannot be sent cross-site without permission, which blocks forged requests.
  app.use('/api', (req, res, next) => {
    if (req.method !== 'GET' && req.get('x-requested-with') !== 'portfolio') {
      return res.status(403).json({ error: 'Request blocked.' });
    }
    next();
  });

  const limit = (name, max, minutes) =>
    rateLimit({
      windowMs: minutes * 60_000, limit: max, standardHeaders: 'draft-8', legacyHeaders: false,
      message: { error: 'Too many attempts. Try again later.' },
      store: store.rateStore(name),
      keyGenerator: (req) => ipKeyGenerator(clientIp(req) || '0.0.0.0'),
    });

  // Netlify's CDN answers from its copy at once and refreshes it in the background,
  // so visitors do not wait for a sleeping function. Other hosts ignore this header.
  const cdnCache = (res, value) => res.set('netlify-cdn-cache-control', `public, durable, ${value}`);

  app.get('/api/content', async (_req, res) => {
    const content = publicContent(await store.getContent());
    cdnCache(res, 's-maxage=60, stale-while-revalidate=604800');
    res.json(content);
  });
  app.get('/api/posts/:slug', async (req, res) => {
    const { posts, profile, appearance } = await store.getContent();
    const post = posts.find((x) => x.slug === req.params.slug && (x.published || auth.isValid(req)));
    if (!post) return res.status(404).json({ error: 'This page does not exist.' });
    res.json({ post, name: profile.name, appearance });
  });

  const mailer = smtp?.host
    ? nodemailer.createTransport({
        host: smtp.host, port: smtp.port, secure: smtp.port === 465,
        auth: { user: smtp.user, pass: smtp.pass },
        connectionTimeout: 4000, greetingTimeout: 4000, socketTimeout: 5000,
      })
    : null;

  app.post('/api/contact', limit('contact', 5, 60), async (req, res) => {
    const { name, email, message, website } = req.body ?? {};
    if (website) return res.json({ ok: true }); // hidden field: only bots fill it
    const errors = {};
    if (typeof name !== 'string' || !name.trim()) errors.name = 'Enter your name.';
    if (!isEmail(email) || email.length > 200) errors.email = 'Enter a valid email address.';
    if (typeof message !== 'string' || message.trim().length < 10) errors.message = 'Write at least 10 characters.';
    if (Object.keys(errors).length) return res.status(400).json({ errors });

    const entry = {
      id: crypto.randomUUID(),
      name: name.trim().slice(0, 80),
      email,
      message: message.trim().slice(0, 3000),
      date: new Date().toISOString(),
      read: false,
    };
    await store.addMessage(entry);

    // Send before replying: a serverless function stops once it has answered.
    // The message is already saved, so a mail problem never loses it.
    await mailer?.sendMail({
      from: smtp.user, to: smtp.to || smtp.user, replyTo: entry.email,
      subject: `Portfolio message from ${entry.name.replace(/[\r\n]+/g, ' ')}`,
      text: `${entry.message}\n\n${entry.name} <${entry.email}>`,
    }).catch((err) => console.error('Email notification failed:', err.message));
    res.json({ ok: true });
  });

  app.get('/api/session', (req, res) => res.json({ signedIn: auth.isValid(req) }));
  app.post('/api/login', limit('login', 10, 15), (req, res) => {
    if (!auth.check(req.body?.password)) return res.status(401).json({ error: 'Wrong password.' });
    auth.start(res);
    res.json({ ok: true });
  });
  app.post('/api/logout', (_req, res) => { auth.end(res); res.json({ ok: true }); });

  const admin = express.Router();
  admin.use(auth.require);

  admin.get('/content', async (_req, res) => res.json(await store.getContent()));
  admin.put('/content', async (req, res) => {
    const content = cleanContent(req.body);
    await store.saveContent(content);
    res.json(content);
  });

  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 1 } });
  admin.post('/upload', upload.single('file'), async (req, res) => {
    const type = req.file && detectType(req.file.buffer);
    if (!type) return res.status(400).json({ error: 'Upload a PNG, JPG, WebP, GIF or PDF file.' });
    const name = `${crypto.randomUUID()}.${type}`;
    await store.saveFile(name, req.file.buffer);
    res.json({ url: `/uploads/${name}` });
  });

  admin.get('/messages', async (_req, res) => res.json(await store.getMessages()));
  admin.patch('/messages/:id', async (req, res) => {
    await store.markMessage(req.params.id, Boolean(req.body?.read));
    res.json({ ok: true });
  });
  admin.delete('/messages/:id', async (req, res) => {
    await store.deleteMessage(req.params.id);
    res.json({ ok: true });
  });

  admin.get('/github/:user', async (req, res) => {
    const { user } = req.params;
    if (!/^[a-z\d-]{1,39}$/i.test(user)) return res.status(400).json({ error: 'Invalid username.' });
    try {
      const reply = await fetch(`https://api.github.com/users/${user}/repos?sort=updated&per_page=50`, {
        headers: { accept: 'application/vnd.github+json', 'user-agent': 'portfolio' },
        signal: AbortSignal.timeout(10_000),
      });
      if (!reply.ok) throw new Error(`GitHub replied ${reply.status}`);
      const repos = await reply.json();
      res.json(repos.filter((r) => !r.fork).map((r) => ({
        title: r.name, description: r.description ?? '',
        tags: [r.language, ...(r.topics ?? [])].filter(Boolean).join(', '),
        image: '', code: r.html_url, live: r.homepage ?? '',
      })));
    } catch (err) {
      res.status(502).json({ error: `Could not reach GitHub. ${err.message}` });
    }
  });
  app.use('/api/admin', admin);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

  if (distDir && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(['/', '/admin', '/writeups/:slug'], (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
  }

  app.use((err, _req, res, _next) => {
    const status = err instanceof multer.MulterError ? 400 : err.status ?? 500;
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'The file is larger than 4 MB.' });
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Something went wrong.' : err.message });
  });
  return app;
}
