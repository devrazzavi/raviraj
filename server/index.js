import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createApp } from './app.js';
import { createStore } from './store.js';

const root = path.resolve(import.meta.dirname, '..');
// Load .env here, so a missing file gives a clear message instead of crashing watch mode.
const envFile = path.join(root, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
const env = process.env;

if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 10) {
  console.error('Set ADMIN_PASSWORD (10+ characters) in .env. See .env.example.');
  process.exit(1);
}

let store;
try {
  store = await createStore({
    uri: env.MONGODB_URI || 'mongodb://127.0.0.1:27017/portfolio',
    dbName: env.MONGODB_DB,
    legacyDir: path.resolve(root, env.DATA_DIR || 'data'),
    seedDir: path.join(root, 'server', 'seed'),
  });
} catch (err) {
  console.error(`Could not connect to MongoDB. Is it running, and is MONGODB_URI right?\n${err.message}`);
  process.exit(1);
}

const app = createApp({
  store,
  password: env.ADMIN_PASSWORD,
  secret: env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  production: env.NODE_ENV === 'production',
  smtp: { host: env.SMTP_HOST, port: Number(env.SMTP_PORT) || 465, user: env.SMTP_USER, pass: env.SMTP_PASS, to: env.NOTIFY_TO },
  distDir: path.join(root, 'client', 'dist'),
});

const port = Number(env.PORT) || 4000;
app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
