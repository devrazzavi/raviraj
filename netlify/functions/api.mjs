// Runs the Express API as a Netlify Function. netlify.toml sends /api/* and /uploads/* here.
import path from 'node:path';
import serverless from 'serverless-http';
import { createApp } from '../../server/app.js';
import { createStore } from '../../server/store.js';

let ready; // reused while the function stays warm

async function start() {
  const env = process.env;
  const missing = ['MONGODB_URI', 'ADMIN_PASSWORD', 'SESSION_SECRET'].filter((name) => !env[name]);
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  if (env.ADMIN_PASSWORD.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters.');

  const store = await createStore({
    uri: env.MONGODB_URI,
    dbName: env.MONGODB_DB,
    seedDir: path.resolve('server/seed'),
  });
  const app = createApp({
    store,
    password: env.ADMIN_PASSWORD,
    secret: env.SESSION_SECRET,
    production: true,
    smtp: { host: env.SMTP_HOST, port: Number(env.SMTP_PORT) || 465, user: env.SMTP_USER, pass: env.SMTP_PASS, to: env.NOTIFY_TO },
    clientIp: (req) => req.headers['x-nf-client-connection-ip'],
  });
  return serverless(app, { binary: ['image/*', 'application/pdf'] });
}

export async function handler(event, context) {
  context.callbackWaitsForEmptyEventLoop = false; // keep the database connection open
  let run;
  try {
    ready ??= start();
    run = await ready;
  } catch (err) {
    ready = undefined; // try again on the next request
    console.error(err.message);
    return {
      statusCode: 500,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ error: 'The server is not set up correctly. Check the Netlify function log.' }),
    };
  }
  return run({ ...event, path: event.path.replace(/^\/\.netlify\/functions\/api/, '') || '/' }, context);
}
