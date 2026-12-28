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

## Putting it online
```bash
npm run setup && npm run build
NODE_ENV=production npm start
```
- Set `ADMIN_PASSWORD`, `SESSION_SECRET` and `MONGODB_URI` on the host. A cloud database such as Atlas works well.
- Uploads are stored in MongoDB, so the host does not need a persistent disk.
- Serve over HTTPS; the sign-in cookie requires it in production. GitHub Pages cannot run this.
- The server trusts one proxy in front of it in production.

## Back up
Back up the MongoDB database (`mongodump`, or Atlas backups). Never commit `.env`.

## Test
With MongoDB running: `npm test` (set `TEST_MONGODB_URI` if it is not on localhost).
It creates a temporary database and removes it afterwards.
# raviraj
