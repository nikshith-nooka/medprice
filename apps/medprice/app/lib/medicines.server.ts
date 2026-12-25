/**
 * The Jan Aushadhi list, held in the Worker: 2,111 rows need no database.
 * Compositions are parsed ahead of time into compositions.generated.json
 * (kept up to date by composition.test.ts), so no request runs the parser:
 * the Workers free plan allows 10 ms of CPU per request (#43).
 */
import data from "../../../../data/jan-aushadhi.json";
import type { Composition } from "./composition";
import compositions from "./compositions.generated.json";
import { buildIndex, type Medicine } from "./match";
import * as lookup from "./medicines";

// Built when the Worker starts (~1 ms of Sets and Maps), not on a request.
const index = buildIndex(
  data.rows as Medicine[],
  compositions as Composition[],
);

export type { Search } from "./medicines";
export const search = (q: string | null) => lookup.search(index, q);
export const medicine = (code: string) => lookup.medicine(index, code);
