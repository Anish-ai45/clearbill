# ClearBill

**Rules-first EOB / denial router** — upload a denial, decode CARC codes, get the correct next action (resubmit, dispute, appeal, or pay), plus a plain-English plan and letter when applicable.

> **Live demo:** [clearbill-production-311554ff.up.railway.app](https://clearbill-production-311554ff.up.railway.app) · Loom: _add 2–3 min walkthrough after recording_

Sister research: [`../docs/Denial-EOB-Explainer-Deep-Research-Study.md`](../docs/Denial-EOB-Explainer-Deep-Research-Study.md) · Build plan: [`../docs/ClearBill-Build-Plan.md`](../docs/ClearBill-Build-Plan.md) · Deploy: [`DEPLOY.md`](./DEPLOY.md)

---

## Why this exists

Patients get EOBs that look like denials and often do the wrong thing first (member appeal for a coding error, or paying a balance that should be rebilled).

ClearBill separates concerns:

1. **AI (optional)** extracts structured fields from a PDF/image  
2. **Deterministic router** decides the route from CARC/PR codes — **never calls an LLM**  
3. **Templates** generate narrative, scripts, and letters

That design is intentional: routing mistakes are product bugs you can eval, not model mood swings.

## Quick start

```bash
cd clearbill
npm install
cp .env.example .env.local   # optional: OPENAI_API_KEY for real PDFs
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Without an API key:** use demo mode / `/analyze/demo`
- **With `OPENAI_API_KEY`:** upload real PDF/image EOBs for vision extraction

## Architecture

```text
Upload / demo fixture
        │
        ▼
┌───────────────────┐
│  AI extraction    │  server/ai/extract-eob.ts  (OpenAI vision, optional)
│  → EOBDocument    │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│  Rules router     │  server/router/route-denial.ts + data/denial_codes.json
│  (no LLM)         │  priority: admin resubmit > NSA > clinical appeal
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│  Narrative + acts │  templates, deadlines, CO-4 resubmit letter
└───────────────────┘
```

| Layer | Location | Uses AI? |
|-------|----------|----------|
| UI | `app/`, `components/` | No |
| Extraction | `server/ai/` | Yes (optional) |
| Router | `server/router/`, `data/` | **No** |
| Letters / scripts | `server/letters/`, `frontend/lib/` | No |

## Evaluation

Routing quality is measured with a synthetic harness (structured EOBs → expected `fixType` / actor / code):

```bash
npm run eval
# or full suite
npm test
```

| Suite | What it covers |
|-------|----------------|
| `evals/cases.json` | 12 routing scenarios (CO-4, CO-50, NSA, duplicates, prior auth, fallbacks, …) |
| `evals/routing-eval.test.ts` | Asserts **100%** pass rate on that suite |
| `server/router/*.test.ts` | Unit priority rules |
| `server/analyze/*.test.ts` | Pipeline + SQLite case persistence |

Current local bar: **12/12 routing eval cases passing**.

This eval covers the **router** (deterministic). Live vision extraction accuracy is a separate gate and should be measured on real EOBs before claiming extraction metrics.

## What’s shipped (V1)

- [x] Upload PDF/image or demo fixture
- [x] Structured extraction (OpenAI or demo)
- [x] Top CARC/PR map in `data/denial_codes.json`
- [x] Priority router (admin resubmit before clinical appeal)
- [x] Deadlines (appeal / NSA hints)
- [x] Claim-desk report UI + call script
- [x] CO-4 provider resubmit letter download
- [x] SQLite case storage + outcome capture
- [x] Routing eval harness

## Explicitly not V1

- Public production hardening / multi-tenant auth
- Stripe Action Kits
- Full ACA preventive / NCCI / Medicare outlier engines
- EOB ↔ itemized bill matcher

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm test` | Unit + pipeline + eval tests |
| `npm run eval` | Routing eval only |
| `npm run lint` | ESLint |

## Resume / portfolio one-liner

Built a rules-first medical EOB denial router: optional vision extraction, deterministic CARC routing with priority policy, letter generation, and a 12-case routing eval harness with a demo UI.

## License

Private / founder project (publish publicly when you’re ready to pin it on GitHub).
