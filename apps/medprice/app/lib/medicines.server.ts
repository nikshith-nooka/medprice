/**
 * The Jan Aushadhi list, held in the Worker: 2,111 rows need no database.
 * ponytail: the index is built on first use (~16 ms in Node); precompute it at
 * build time if Worker CPU limits show up in production.
 */
import data from "../../../../data/jan-aushadhi.json";
import {
  type Group,
  groupBySalts,
  MAX_QUERY,
  pocket,
  type Pocket,
} from "./format";
import { buildIndex, match, type Medicine } from "./match";

let cached: ReturnType<typeof buildIndex> | undefined;
const index = () => (cached ??= buildIndex(data.rows as Medicine[]));

const RELATED_GROUPS = 6;

export type Search =
  | { kind: "none" }
  | { kind: "empty" }
  /** Only numbers, units or forms: nothing that names a salt. */
  | { kind: "no-salt" }
  | { kind: "brand"; message: string }
  | {
      kind: "results";
      /** The typed salts, every strength and form. */
      groups: Group[];
      /** Combinations that also hold the typed salts, a few at most. */
      related: Group[];
      count: number;
      /** Misspellings read as a salt: { typed: "paracetmol", read: "paracetamol" }. */
      read: { typed: string; read: string }[];
    };

export function search(q: string | null): Search {
  if (q === null) return { kind: "none" };
  const text = q.trim().slice(0, MAX_QUERY);
  if (!text) return { kind: "empty" };
  const r = match(index(), text, 40);
  if (!r.results.length) {
    return r.message
      ? { kind: "brand", message: r.message }
      : { kind: "no-salt" };
  }
  const all = groupBySalts(r.results);
  const groups = all.filter((g) => !g.related);
  const related = all.filter((g) => g.related).slice(0, RELATED_GROUPS);
  return {
    kind: "results",
    groups,
    related,
    count: [...groups, ...related].reduce((n, g) => n + g.pockets.length, 0),
    read: r.salts.flatMap((s) =>
      s.typed ? [{ typed: s.typed, read: s.key }] : [],
    ),
  };
}

const amount = (e: {
  composition: { salts: { strength?: { amount: number } }[] };
}) => e.composition.salts[0]?.strength?.amount ?? Infinity;

export function medicine(code: string) {
  const e = index().entries.find((x) => x.medicine.drug_code === code);
  if (!e) return undefined;
  const keys = [...e.keys].sort().join("|");
  const others: Pocket[] = index()
    .entries.filter((x) => x !== e && [...x.keys].sort().join("|") === keys)
    .sort((a, b) => amount(a) - amount(b))
    .map((x) => pocket(x.medicine, x.composition));
  return { medicine: e.medicine, composition: e.composition, others };
}
