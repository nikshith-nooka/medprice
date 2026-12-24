# Free-plan checks (#3)

Run on 2026-12-24 (04:49–04:52 UTC) on the owner's Cloudflare account, which is on the **Free** plan, with wrangler 4.177.0.
No step asked for a paid plan or a payment method. Nothing was deployed: everything ran through `wrangler dev`.

The spike Worker is in [`spikes/free-plan/`](../spikes/free-plan/). It is not a workspace, not in Turborepo and not in CI.

## Summary

| # | Feature | Result | Key numbers |
|---|---|---|---|
| 1 | D1 FTS5 virtual table + `MATCH` + `bm25()` | **PASS** (remote) | 3 rows ranked; 0.40 ms SQL |
| 2 | Vectorize (1024 dims, cosine) + `@cf/baai/bge-m3` | **PASS** (remote) | EN 0.867, HI 0.783, TE 0.766, unrelated 0.273 |
| 3 | `@cf/baai/bge-reranker-base` | **PASS** (remote) | 0.928 / 0.0017 / 0.00004; 0.024 neurons |
| 4 | `@cf/openai/whisper-large-v3-turbo` | **PASS** (remote) | 4.7 s clip transcribed word for word |
| 5 | SQLite-backed Durable Object alarm | **NOT VERIFIED** on the free plan (local only) | Fired 2 ms after the set time locally |

Neurons reported by Workers AI for this run: bge-m3 0.077 (4 sentences, 72 tokens) + 0.016 (query, 15 tokens), reranker 0.024 (84 tokens). Whisper did not report neurons in its response.
That is far below the 10,000 neurons/day free allowance.

## Resources created (left in place)

| Resource | Name | Id |
|---|---|---|
| D1 database | `civic-spike` (region APAC) | `609b9dd3-698e-44dd-9edc-31fd2b3c9b37` |
| Vectorize index | `civic-spike` (1024 dims, cosine, 4 vectors) | — |

Removing them is up to the owner.

Outputs below are real, trimmed of fields that add nothing (marked `...` where lines were cut).

## How it was run

```sh
npx wrangler d1 create civic-spike
npx wrangler vectorize create civic-spike --dimensions=1024 --metric=cosine
cd spikes/free-plan
npx wrangler dev --remote --port 8787   # items 1–4 (and the failed try at 5)
npx wrangler dev --port 8788            # item 5, local only
```

Output from `wrangler d1 create` and `wrangler vectorize create`:

```
✅ Successfully created DB 'civic-spike' in region APAC
...
✅ Successfully created a new Vectorize index: 'civic-spike'
```

## 1. D1 FTS5 — PASS

`GET /d1` creates `CREATE VIRTUAL TABLE docs USING fts5(title, body)`, inserts 3 rows and runs
`SELECT title, bm25(docs) AS score FROM docs WHERE docs MATCH 'thirty OR request' ORDER BY bm25(docs)`.

```sh
curl -s localhost:8787/d1
```

```json
{"results":[
  {"title":"Section 7","score":-0.000001934065934065934},
  {"title":"Section 19","score":-0.0000010731707317073174},
  {"title":"Section 6","score":-9.67032967032967e-7}],
 "meta":{"served_by":"v3-prod","served_by_region":"APAC","served_by_colo":"SIN",
  "timings":{"sql_duration_ms":0.4041},"rows_read":6,"rows_written":0}}
```

Section 7 (has both "thirty" and "request") ranks first. The bm25 values are tiny because the table has only 3 rows; the order is what matters.

## 2. Vectorize + bge-m3 — PASS

`GET /vectorize/insert` embeds 4 sentences in one call and upserts them with ids `en`, `hi`, `te`, `unrelated`:

- en: "You can ask a government office for information under the RTI Act."
- hi: "आप आरटीआई अधिनियम के तहत किसी सरकारी कार्यालय से जानकारी मांग सकते हैं।"
- te: "ఆర్టీఐ చట్టం కింద మీరు ప్రభుత్వ కార్యాలయం నుండి సమాచారం అడగవచ్చు."
- unrelated: "The cricket match was stopped because of heavy rain."

```sh
curl -s localhost:8787/vectorize/insert
curl -s localhost:8787/vectorize/info
curl -s localhost:8787/vectorize/query
```

```json
{"dims":1024,"shape":[4,1024],"meta":{"cost_metric_value_1":72,"neurons":0.07737033},
 "res":{"mutationId":"e42a0dfc-dda6-4824-8ed8-ff4aea87fd55"}}

{"dimensions":1024,"vectorCount":4,"processedUpToDatetime":"2026-12-24T04:50:31.069Z"}

{"query":"How do I request information from a government office under RTI?",
 "embedMeta":{"cost_metric_value_1":15,"neurons":0.016118819},
 "matches":[{"id":"en","score":0.8671552},{"id":"hi","score":0.782605},
            {"id":"te","score":0.76640624},{"id":"unrelated","score":0.27263987}]}
```

An English query finds the Hindi and Telugu sentences well above the unrelated one (0.78 / 0.77 vs 0.27), so cross-language search works.

## 3. bge-reranker-base — PASS

```sh
curl -s localhost:8787/rerank
```

Query: "How many days does the officer have to reply?"

```json
{"meta":{"cost_metric_value_1":84,"neurons":0.02374082},
 "response":[{"id":0,"score":0.9280183911323548},
             {"id":1,"score":0.001667882315814495},
             {"id":2,"score":0.00003734356869244948}]}
```

id 0 = "The information officer shall reply within thirty days of the request." (the right answer), id 1 = the Section 6 sentence, id 2 = the cricket sentence.

## 4. whisper-large-v3-turbo — PASS

The clip was made on this Mac, not downloaded:

```sh
say -o clip.aiff "I want to file an RTI application about the road repair in my village."
afconvert -f WAVE -d LEI16@16000 -c 1 clip.aiff clip.wav   # 154,986 bytes
curl -s --data-binary @clip.wav localhost:8787/whisper
```

```json
{"bytes":154986,
 "text":"I want to file an RTI application about the road repair in my village.",
 "info":{"language":"en","language_probability":0.99951171875,"duration":4.7153125,"duration_after_vad":4.7153125}}
```

Exact transcript. The audio is sent to the model as base64.

## 5. SQLite-backed Durable Object alarm — NOT VERIFIED on the free plan

**Remote: not possible.** `wrangler dev --remote` printed at start-up:

```
▲ [WARNING] SQLite in Durable Objects is only supported in local mode.
```

and `GET /do/set` returned `error code: 1101` with:

```
✘ [ERROR] Error: `wrangler dev --remote` is no longer supported for Durable Objects. Use `wrangler dev` for local development.
```

**Local only, free-plan status NOT VERIFIED.** With `npx wrangler dev --port 8788` (local workerd), the DO sets an alarm 10 s ahead and records when `alarm()` runs:

```sh
curl -s localhost:8788/do/set; sleep 13; curl -s localhost:8788/do/status
```

```
Thu Dec 24 04:51:33 UTC 2026
{"backend":"sqlite","alarmAt":1798087903781,"firedAt":null,"setAt":1798087893781,"pendingAlarm":1798087903781}
Thu Dec 24 04:51:46 UTC 2026
{"backend":"sqlite","alarmAt":1798087903781,"firedAt":1798087903783,"setAt":1798087893781,"pendingAlarm":null}
```

The storage backend is SQLite and the alarm fired 2 ms after the time it was set for. This proves the code, not the free-plan account.

**To verify on the account** (needs the owner's OK, because it is a deploy): deploy the spike to a `workers.dev` preview, call `/do/set`, wait 10 s, call `/do/status`, then remove it. Cloudflare's docs list SQLite-backed Durable Objects as available on the Workers Free plan, but that is the docs, not a run.

**Free alternative if alarms turn out not to work:** a Cron Trigger (5 free per account) that runs every few minutes and sends any reminders due from a D1 table. Reminders would be up to one cron interval late instead of exact.
