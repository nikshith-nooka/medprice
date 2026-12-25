# MedPrice

Type what is printed on your medicine strip (for example "Paracetamol 650 mg") and MedPrice finds the matching generic medicine in the official Jan Aushadhi list, with its other strengths and forms.

Part of [Civic Stack](https://github.com/nikshith-nooka/civic-stack), free tools that make public government information usable.

**Not an official government site. Not medical advice.** Matching ingredients alone does not make two medicines interchangeable: ask a pharmacist or your doctor before you change a medicine.

## Status

|           |                                                                                                                                                                       |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Live site | Not deployed yet (planned: `medprice.nikshith.cv`)                                                                                                                    |
| Data      | 2,111 rows from the PIB annexure "The list of 2110 generic medicines under PMBJP till 31.12.2025" (`data/jan-aushadhi.json`, with source URL, fetch date and SHA-256) |
| Prices    | **Not shown.** PMBI's site allows reuse only after permission by email; no price is shown until it is granted                                                         |

## Layout

```
apps/medprice/      React Router v7 on a Cloudflare Worker
packages/ui/        shared UI primitives and fonts (a copy of civic-stack's packages/ui)
packages/ingest/    Python: government PDF → data/jan-aushadhi.json, with row-count checks
data/               ingested JSON
docs/sources.md     every Civic Stack data source and its reuse terms
```

`packages/ui` and `packages/ingest` were copied from civic-stack when MedPrice moved here (December 2026). The copies are now separate and can drift; port fixes by hand when needed.

## Develop

```sh
npm ci
npm run dev -w @civic/medprice          # local dev server
npm run typecheck && npm run lint && npm test && npm run build
npm run e2e                             # Playwright + axe on the dev server
npm run e2e:prod                        # production headers and offline use on the built Worker
npx @lhci/cli@0.18.0 autorun            # Lighthouse (mobile) on the build, after npm run build
cd packages/ingest && pip install -e ".[test]" && pytest   # Python 3.11+
```

## Contributing

Every change goes through an issue, a branch named `<type>/<issue>-<name>`, and a pull request that says `Fixes #<issue>`. CI must be green before a squash-merge.
