import crypto from 'node:crypto';

const COOKIE = 'session';
const HOURS = 12;

export function createAuth({ password, secret, secure }) {
  const sha = (s) => crypto.createHash('sha256').update(s).digest();
  // Changing the password also signs out every old session.
  const key = sha(`${secret}:${password}`);
  const sign = (v) => crypto.createHmac('sha256', key).update(v).digest('base64url');
  const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
  const options = { httpOnly: true, sameSite: 'strict', secure, path: '/' };

  const isValid = (req) => {
    const raw = (req.headers.cookie ?? '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
    if (!raw) return false;
    const [expires, signature] = raw.slice(COOKIE.length + 1).split('.');
    return Boolean(signature) && same(signature, sign(expires)) && Number(expires) > Date.now();
  };

  return {
    isValid,
    check: (attempt) => typeof attempt === 'string' && same(attempt, password),
    start: (res) => {
      const expires = String(Date.now() + HOURS * 3600_000);
      res.cookie(COOKIE, `${expires}.${sign(expires)}`, { ...options, maxAge: HOURS * 3600_000 });
    },
    end: (res) => res.clearCookie(COOKIE, options),
    require: (req, res, next) => (isValid(req) ? next() : res.status(401).json({ error: 'Please sign in.' })),
  };
}
