# MedPrice

Type what is printed on your medicine strip (for example "Paracetamol 650 mg") and MedPrice finds the matching generic medicine in the official Jan Aushadhi list, with its other strengths and forms.

[MedPrice (live)](https://medprice.nikshith.cv) · [![CI](https://github.com/nikshith-nooka/medprice/actions/workflows/ci.yml/badge.svg)](https://github.com/nikshith-nooka/medprice/actions/workflows/ci.yml)

Part of [Civic Stack](https://github.com/nikshith-nooka/civic-stack), free tools that make public government information usable.

**Not an official government site. Not medical advice.** Matching ingredients alone does not make two medicines interchangeable: ask a pharmacist or your doctor before you change a medicine.

## What it does

- You type the composition from the back of the strip, not the brand name, and it lists the Jan Aushadhi generics with the same salts. The one with the same strength is marked "Matches your strip".
- It shows the other strengths and forms of the same medicine, and, separately, combinations that hold what you typed plus another salt.
- Each medicine has its own page with its salts and strengths, form, pack size and drug code, and a link to the source PDF.
- It accepts typos, a different order of salts, salt names in Hindi or Telugu script, romanised Hindi and Telugu ("paracetamol 500 ki goli"), and other official names for the same drug ("acetaminophen" for paracetamol).
- If you type a brand name, it shows no result and asks for the composition instead. Brand names are not in the government list.
- After one visit it works with no connection. The search then runs in the browser on the saved list.

## Status

| | |
| --- | --- |
| Live site | https://medprice.nikshith.cv |
| Data | 2,111 rows from the PIB annexure "The list of 2110 generic medicines under PMBJP till 31.12.2025" (`data/jan-aushadhi.json`, with source URL, fetch date and SHA-256) |
| Prices | **Not shown.** PMBI's site allows reuse only after permission by email; no price is shown until it is granted |

## How it works

MedPrice is one React Router 7 app on a Cloudflare Worker. It has no database and calls no AI model: the medicine list is a JSON file in the repository, and matching is plain TypeScript.

| Part | What is used |
| --- | --- |
| App | React 19, React Router 7, Vite 8, Tailwind CSS 4, TypeScript |
| Hosting | Cloudflare Workers (`civic-medprice`) |
| Matching | `apps/medprice/app/lib`: `composition.ts` reads salts, strengths, form and release type from a generic name; `query.ts` turns Hindi, Telugu and synonym names into the list's English names; `match.ts` ranks the rows |
| Offline | A service worker (`apps/medprice/public/sw.js`) and the same search loaded in the browser (`offline.ts`) |
| Data ingest | Python 3.11 or later, `pypdf` (`packages/ingest`) |
| Tests | Vitest, Playwright with axe, pytest, Lighthouse CI |

```text
PIB annexure PDF
     |   packages/ingest: python -m civic_ingest jan-aushadhi  (row-count check, SHA-256)
     v
data/jan-aushadhi.json  (2,111 rows)
     |
     v
apps/medprice (Worker)
     |--  /?q=...        parse the query, rank the rows
     |--  /m/:drugCode   one medicine and its other strengths
     v
browser: service worker saves the app; offline, the same search runs on the phone
```

A source check (`.github/workflows/source-check.yml`) downloads the PDF again every Monday and compares its SHA-256, page count and row count with the data file. If something changed, it opens an issue.

## Results

These numbers are recorded in `apps/medprice/app/lib/match.test.ts` and `composition.test.ts`, and CI fails if any of them drops. Both evaluation sets were written by the developer from the medicine list. They are not real user data.

| What | Measured on | Result |
| --- | --- | --- |
| English strip text (typos, swapped order, unit variants, three brand names) | `apps/medprice/eval/strip-queries.json`, 50 dev and 50 held-out queries | Held-out: top-1 45/50, top-5 47/50. Dev: top-1 50/50, top-5 50/50. |
| Hindi and Telugu script, romanised text, synonyms, rows with no strength | `apps/medprice/eval/indic-queries.json`, 30 dev and 30 held-out queries | Held-out: top-1 30/30, top-5 30/30. Dev: top-1 30/30, top-5 30/30. |
| Rows parsed into at least one salt with a strength | All of `data/jan-aushadhi.json` | 2,058 of 2,111. The other 53 are foods, vaccines and multivitamins with no strengths. |

Only the dev half of each set was looked at while tuning the matcher. Run `npm test` to print the numbers.

Lighthouse (mobile, three runs a page) runs on pull requests that touch the app. The thresholds are in `lighthouserc.json`: performance at least 0.9, accessibility 1, best practices at least 0.9.

## Run it locally

You need Node 22.12 or later and npm.

```sh
git clone https://github.com/nikshith-nooka/medprice.git
cd medprice
npm ci
npm run dev -w @civic/medprice          # local dev server
```

The checks:

```sh
npm run typecheck && npm run lint && npm test && npm run build
npm run e2e                             # Playwright + axe on the dev server
npm run e2e:prod                        # production headers and offline use on the built Worker
npx @lhci/cli@0.18.0 autorun            # Lighthouse (mobile) on the build, after npm run build
cd packages/ingest && pip install -e ".[test]" && pytest   # Python 3.11+
```

## Project layout

```text
apps/medprice/      React Router v7 on a Cloudflare Worker
  app/lib/          parsing, matching, offline search, and their tests
  app/routes/       the search page and the medicine page
  eval/             the two evaluation sets
packages/ui/        shared UI primitives and fonts (a copy of civic-stack's packages/ui)
packages/ingest/    Python: government PDF → data/jan-aushadhi.json, with row-count checks
data/               ingested JSON
docs/sources.md     every Civic Stack data source and its reuse terms
e2e/                Playwright tests
```

`packages/ui` and `packages/ingest` were copied from civic-stack when MedPrice moved here (December 2026). The copies are now separate and can drift; port fixes by hand when needed.

## Data and licences

| Data | Source | Reuse terms recorded in [docs/sources.md](docs/sources.md) |
| --- | --- | --- |
| `data/jan-aushadhi.json`: drug code, generic name and pack size, 2,111 rows | Press Information Bureau annexure, "The list of 2110 generic medicines under PMBJP till 31.12.2025" (97-page PDF) | The PDF was read and is checked weekly (row 5a). PIB's own terms page could not be read; a PIB Fact Check copy allows reuse without prior approval (row 5). |
| Prices | PMBI's Product and MRP list, pmbi.co.in | Reuse only after permission by email (row 6). Not used: no price is in the repository or on the site. |

The title of the PIB list says 2,110 medicines and the list has 2,111 rows. The data file records both numbers.

The font, Schibsted Grotesk, is under the SIL Open Font License.

[docs/sources.md](docs/sources.md) and [docs/free-plan-checks.md](docs/free-plan-checks.md) came from civic-stack and also cover sources and checks for the other Civic Stack tools.

## Limitations

- Prices are not shown, so MedPrice cannot tell you what you would save.
- It matches salts and strengths by text. It does not know whether two medicines are interchangeable for you; ask a pharmacist or your doctor.
- Brand names are not recognised. The list has generic names only.
- The parser reads no strength for 53 of the 2,111 rows (foods, vaccines and multivitamins).
- The evaluation sets are small (100 and 60 queries) and developer-written.
- The list is the one PIB published "till 31.12.2025". Medicines added later are not in it until the data file is updated.
- The interface is in English.

## Contributing

Every change goes through an issue, a branch named `<type>/<issue>-<name>`, and a pull request that says `Fixes #<issue>`. CI must be green before a squash-merge.

## Licence

This repository does not have a licence file yet.
