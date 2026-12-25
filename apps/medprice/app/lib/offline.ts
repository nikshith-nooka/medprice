/**
 * The same search for the browser, loaded only when the Worker can't be
 * reached. It parses the 2,111 rows here rather than shipping the 448 kB
 * compositions.generated.json: parsing and indexing took about 20 ms in
 * desktop Chromium (expect a few times that on a slow phone).
 */
import { rows } from "../../../../data/jan-aushadhi.json";
import { buildIndex } from "./match";
import * as lookup from "./medicines";

const index = buildIndex(rows);

export const search = (q: string | null) => lookup.search(index, q);
export const medicine = (code: string) => lookup.medicine(index, code);
