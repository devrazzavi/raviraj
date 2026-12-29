# Ravi Raj — Portfolio

React (Vite, Tailwind CSS) frontend and Node.js (Express) backend, MongoDB database.

## Run it on your computer
You need Node.js 22.9 or newer, and MongoDB, either:
- **MongoDB Community Server** installed on your computer, or
- a **MongoDB Atlas** cluster (cloud). Copy its connection string.

```bash
npm run setup          # install everything (once)
cp .env.example .env   # Windows: copy .env.example .env
# open .env: set ADMIN_PASSWORD, SESSION_SECRET and MONGODB_URI
npm run dev
```

- Website: http://localhost:5173
- Admin: http://localhost:5173/admin

## Changing your site
Sign in at `/admin`, edit, and press **Save changes**. No code needed.

| Tab | What you can do |
|-----|-----------------|
| Messages | Read and delete contact form messages |
| Profile | Photo, headline, about, résumé, email, links (add your LinkedIn address here) |
| Skills, Tools, Learning | Add, edit, reorder, delete |
| Projects | Problem, what you did, what you learned, screenshot; import from GitHub |
| Writing | Write-ups, case studies and blog posts, each with its own page; drafts stay private |
| Journey, Certificates, Achievements, Recommendations | Add, edit, reorder, delete |
| Extra sections | Make any other section |
| Look and layout | Accent colour, animations, terminal, button and footer text, section names, order, show or hide |

A section with nothing in it is hidden from visitors.

If you used the earlier version, anything saved in the `data/` folder is copied into MongoDB on the first run.

## Email alerts (optional)
Fill the `SMTP_*` values in `.env`. For Gmail: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`,
your address as `SMTP_USER`, and an app password as `SMTP_PASS`.

## Deploy on Netlify
The React site is served as static files. The Node.js API runs as a Netlify Function
(`netlify/functions/api.mjs`). Data and uploads live in MongoDB Atlas.

1. In Netlify, import this GitHub repository. Build settings come from `netlify.toml`.
2. Under **Project configuration → Environment variables**, add:

   | Name | Value |
   |------|-------|
   | `MONGODB_URI` | Atlas connection string, with the database name (`/portfolio`) |
   | `ADMIN_PASSWORD` | 10 characters or more |
   | `SESSION_SECRET` | output of `openssl rand -hex 32` |
   | `SMTP_*`, `NOTIFY_TO` | optional, for email alerts |

3. In Atlas, under **Network Access**, allow `0.0.0.0/0`, because Netlify has no fixed IP address.
   Use a long, unique database password.
4. Deploy. After changing a variable, deploy again.

Uploads are limited to 4 MB on any host.

## Other Node.js hosts
```bash
npm run setup && npm run build
NODE_ENV=production npm start
```

## Back up
Back up the MongoDB database (`mongodump`, or Atlas backups). Never commit `.env`.

## Test
With MongoDB running: `npm test` (set `TEST_MONGODB_URI` if it is not on localhost).
It creates a temporary database and removes it afterwards.
# raviraj
