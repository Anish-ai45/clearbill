# Public sample EOBs (no real patient PHI)

These are **public educational samples** from insurers / CMS. Safe for demos and extraction testing.

| File | Source | Notes for ClearBill |
|------|--------|---------------------|
| `cms-sample-eob.pdf` | CMS | Simple annotated EOB; uses remark `PDC`, not industry CARC like `CO-4` |
| `moda-sample-medical-eob.pdf` | Moda Health | Realistic layout; reason codes are often payer-specific (`PDC`) |
| `ambetter-reading-eob.pdf` | Ambetter / Centene | Guide that maps EX codes → CARC/RARC (good reference) |
| `promise-eob-flyer.pdf` | Promise Health | Flyer-style sample with reason codes |

## Important limitation

Many public samples **do not print standard CARC codes** (`CO-4`, `CO-50`, …) on the claim lines. ClearBill’s router needs those codes.

For **routing demos**, prefer:

- App demo mode (no upload)
- `../synthetic-eobs/co-4-provider-resubmit-eob.pdf` (synthetic, includes `CO-4`)

Use these public PDFs to test **vision extraction realism** (layout, tables, “THIS IS NOT A BILL”), then judge whether extracted codes/amounts look sensible.

## How to try in the UI

1. `npm run dev` → http://localhost:3000
2. Uncheck demo mode
3. Upload one of these PDFs
4. Requires `OPENAI_API_KEY` in `.env.local`
