# ClearBill deploy checklist

Goal: a public demo a hiring manager can open in under 60 seconds, with **demo mode working without an API key**.

## 1. Prep

- [ ] Confirm `npm run build` succeeds locally
- [ ] Confirm `npm test` and `npm run eval` pass
- [ ] Confirm demo path works: home → “Run demo EOB” / `/analyze/demo`
- [ ] Decide whether live PDF upload is enabled in production
  - Demo-only is fine for portfolio
  - Live extraction needs `OPENAI_API_KEY` in host env

## 2. Hosting options

### Vercel (recommended for Next.js UI)

```bash
cd clearbill
npx vercel
```

Notes:

- `better-sqlite3` is a native module. On serverless, prefer:
  - demo + in-memory / ephemeral storage, or
  - a Node server host (Railway / Render / Fly) if you need durable SQLite files
- For a portfolio demo, ephemeral case storage is acceptable if the report page works in-session

### Railway / Render / Fly (better if you want SQLite files)

1. New Node service from `clearbill/`
2. Build: `npm install && npm run build`
3. Start: `npm start`
4. Set env:
   - `OPENAI_API_KEY` (required for uploads; without it uploads return an error and only the sample case works)
   - `OPENAI_MODEL` (optional)
   - `DATABASE_PATH=/data/clearbill.db` (if volume mounted)

## 3. Env vars

Copy from `.env.example`:

| Var | Required? | Purpose |
|-----|-----------|---------|
| `OPENAI_API_KEY` | Yes for uploads | Live PDF/image extraction (sample case works without it) |
| `OPENAI_MODEL` | No | Vision model override |
| `DATABASE_PATH` | No | SQLite path (defaults under `data/`) |

## 4. Smoke test after deploy

- [ ] Landing page loads
- [ ] Demo analysis returns a report
- [ ] Claim desk shows route + next steps
- [ ] CO-4 path can download a resubmit letter (if persistence works on host)
- [ ] Disclaimer footer visible

## 5. Portfolio packaging

- [ ] Put the live URL at the top of `README.md`
- [ ] Record a 2–3 minute Loom: upload/demo → route → letter
- [ ] Pin the GitHub repo on your profile
- [ ] Resume line: rules-first EOB router + eval harness + live demo

## 6. Do not block deploy on

- Stripe / Action Kits
- AuthScore provider product
- NCCI / Medicare outlier rules
- Perfect multi-tenant auth
