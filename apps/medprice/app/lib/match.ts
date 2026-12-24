/**
 * Ranks Jan Aushadhi medicines for what someone types off a strip
 * ("Paracetamol 650 mg", "aceclofenac 100 paracetmol 325").
 */
import {
  type Composition,
  type Strength,
  STOP,
  clean,
  detectForm,
  detectRelease,
  findStrengths,
  parse,
  saltKey,
  strength,
} from "./composition";
import { normaliseQuery } from "./query";

export interface Medicine {
  drug_code: string;
  generic_name: string;
  unit_size?: string;
}

interface Entry {
  medicine: Medicine;
  composition: Composition;
  keys: Set<string>;
}

export interface Index {
  entries: Entry[];
  /** Salt key → its words, for every salt in the list. */
  keys: Map<string, string[]>;
  /** Every word used in a salt key. */
  words: Set<string>;
}

/** Pass the compositions precomputed for the same rows to skip parsing (#43). */
export function buildIndex(
  rows: Medicine[],
  compositions: Composition[] = rows.map((m) =>
    parse(m.generic_name, m.unit_size),
  ),
): Index {
  const entries = rows.map((medicine, i) => {
    const composition = compositions[i]!;
    return {
      medicine,
      composition,
      keys: new Set(composition.salts.map((s) => s.key)),
    };
  });
  const keys = new Map<string, string[]>();
  for (const e of entries) {
    for (const k of e.keys) {
      // The store's own name isn't typed: "ragi sticks" is "janaushadhi ragi sticks".
      const words = k.split(" ").filter((w) => w !== "janaushadhi");
      keys.set(k, words.length ? words : k.split(" "));
    }
  }
  return { entries, keys, words: new Set([...keys.values()].flat()) };
}

export const BRAND_MESSAGE =
  "Brand names aren't in the government list — type the composition printed on the strip.";

export type Tier = "exact" | "other-form" | "other-strength" | "related";

export interface Recognised {
  key: string;
  /** What was typed, when it was a misspelling ("paracetmol"). */
  typed?: string;
  strength?: Strength;
}

export interface MatchResult {
  results: { medicine: Medicine; composition: Composition; tier: Tier }[];
  salts: Recognised[];
  form?: string;
  release?: string;
  /** Set when nothing typed is a salt in the list (usually a brand name). */
  message?: string;
}

/** Levenshtein distance, giving up (returns max + 1) once it exceeds max. */
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(
        prev[j]! + 1,
        cur[j - 1]! + 1,
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      cur.push(v);
      best = Math.min(best, v);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length]!;
}

/** Spelling by sound: "cetirizine" and "setrijin" both read "setirijin". */
export function sound(word: string): string {
  return word
    .replace(/ph/g, "f")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/[cq]/g, "k")
    .replace(/z/g, "j")
    .replace(/y/g, "i")
    .replace(/w/g, "v")
    .replace(/([bdgkt])h/g, "$1")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/ai/g, "e")
    .replace(/au/g, "o")
    .replace(/(.)\1+/g, "$1")
    .replace(/e$/, "");
}

/** Typos allowed for a word: none up to 4 letters, 1 up to 6, then 2. */
function allowed(word: string): number {
  return word.length <= 4 ? 0 : word.length <= 6 ? 1 : 2;
}

const NOISE = new Set(
  "and plus with of ip bp usp mg mcg g gm iu ml per each strip contains".split(
    " ",
  ),
);

interface Word {
  text: string;
  index: number;
}

/** Vocabulary words each typed word could be, with their edit cost. */
function candidates(
  index: Index,
  words: Word[],
): Map<string, { pos: number; cost: number }[]> {
  const out = new Map<string, { pos: number; cost: number }[]>();
  const add = (w: string, pos: number, cost: number) =>
    out.set(w, [...(out.get(w) ?? []), { pos, cost }]);
  words.forEach(({ text }, pos) => {
    const t = saltKey(text) || text; // aliases: amoxycillin → amoxicillin
    for (const part of t.split(" ")) {
      if (index.words.has(part)) {
        add(part, pos, 0);
        continue;
      }
      const max = allowed(part);
      if (!max) continue;
      let hit = false;
      for (const v of index.words) {
        if (allowed(v) === 0) continue;
        const d = distance(part, v, max);
        if (d <= max) {
          add(v, pos, d);
          hit = true;
        }
      }
      if (hit) continue;
      // Nothing close in spelling: try close in sound ("setrijin", typed in
      // Hindi script, is "cetirizine"). Costs one more than the typo would.
      // ponytail: sounds out the vocabulary per unknown word (~1 ms in Node);
      // keep them in the index if that shows up in Worker CPU time.
      const s = sound(part);
      for (const v of index.words) {
        if (allowed(v) === 0) continue;
        const d = distance(s, sound(v), max);
        if (d < max) add(v, pos, d + 1);
      }
    }
  });
  return out;
}

function recognise(
  index: Index,
  words: Word[],
): (Recognised & { pos: number[]; cost: number; typos: number })[] {
  const cand = candidates(index, words);
  const found: (Recognised & { pos: number[]; cost: number; typos: number })[] =
    [];
  const tryKeys = (need: (kw: string[]) => string[], maxMissing = 0) => {
    for (const [key, kw] of index.keys) {
      const pos: number[] = [];
      let cost = 0;
      let missing = 0;
      for (const w of need(kw)) {
        const c = (cand.get(w) ?? [])
          .filter((x) => !pos.includes(x.pos))
          .sort((a, b) => a.cost - b.cost)[0];
        if (!c) {
          if (++missing > maxMissing) break;
          continue;
        }
        pos.push(c.pos);
        cost += c.cost;
      }
      if (missing > maxMissing) continue;
      // A name with one word left out ("diabetes protein powder", "hpv
      // vaccine"): only when what was typed is spelled right, and it costs more
      // than any typo so a whole name read from the same words wins.
      if (missing && (cost || kw.length < 2)) continue;
      found.push({ key, pos, cost: cost + 3 * missing, typos: cost });
    }
  };
  tryKeys((kw) => kw, 1);
  // Nothing whole: accept salts whose first word was typed ("glargine").
  if (!found.length) tryKeys((kw) => (kw[0]!.length >= 4 ? [kw[0]!] : kw));

  // Keep the most specific, cheapest reading of each typed word:
  // "s amlodipine" beats "amlodipine"; "paracetamol" (cost 1) beats a cost-2 neighbour.
  const kept = found.filter(
    (a) =>
      !found.some(
        (b) =>
          b !== a &&
          a.pos.every((p) => b.pos.includes(p)) &&
          (b.pos.length > a.pos.length ||
            b.cost < a.cost ||
            (b.cost === a.cost && b.key.length < a.key.length)),
      ),
  );
  return kept.map((k) => {
    const typed = k.pos.map((p) => words[p]!.text).join(" ");
    return k.typos ? { ...k, typed } : k;
  });
}

/** Puts each typed strength on a salt: in order if counts agree, else the nearest salt before it. */
function assign(
  salts: { pos: number[]; strength?: Strength }[],
  strengths: { s: Strength; index: number }[],
  words: Word[],
) {
  const at = (s: { pos: number[] }) => words[Math.min(...s.pos)]!.index;
  const order = [...salts].sort((a, b) => at(a) - at(b));
  if (order.length === strengths.length) {
    order.forEach((s, i) => (s.strength = strengths[i]!.s));
    return;
  }
  for (const st of strengths) {
    const target =
      [...order].reverse().find((s) => !s.strength && at(s) < st.index) ??
      order.find((s) => !s.strength);
    if (target) target.strength = st.s;
  }
}

function same(q: Strength, r?: Strength): boolean {
  if (!r) return false;
  if (q.unit) return q.unit === r.unit && Math.abs(q.amount - r.amount) < 1e-6;
  return q.value === r.value || q.value === r.amount;
}

export function match(index: Index, query: string, limit = 20): MatchResult {
  const text = clean(normaliseQuery(query));
  const form = detectForm(text);
  const release = detectRelease(text);

  const strengths = findStrengths(text);
  let rest = text;
  for (const f of [...strengths].reverse()) {
    rest =
      rest.slice(0, f.index) +
      " ".repeat(f.length) +
      rest.slice(f.index + f.length);
  }
  // Numbers without a unit ("paracetamol 650", "25/12.5").
  for (const m of rest.matchAll(/(?<![a-z\d.])\d+(?:\.\d+)?(?![a-z\d.])/g)) {
    strengths.push({
      s: strength(Number(m[0])),
      index: m.index,
      length: m[0].length,
    });
  }
  strengths.sort((a, b) => a.index - b.index);

  // Blank out form, release and "IP" phrases so "gastro resistant" isn't read as a salt.
  rest = rest.replace(new RegExp(STOP.source, "g"), (m) =>
    " ".repeat(m.length),
  );
  const words: Word[] = [...rest.matchAll(/[a-z][a-z0-9]*/g)]
    .map((m) => ({ text: m[0], index: m.index }))
    .filter((w) => !NOISE.has(w.text));

  const found = recognise(index, words);
  assign(found, strengths, words);
  const salts: Recognised[] = found.map(({ key, typed, strength }) => ({
    key,
    ...(typed && { typed }),
    ...(strength && { strength }),
  }));
  const base = { salts, ...(form && { form }), ...(release && { release }) };
  if (!salts.length) {
    return {
      ...base,
      results: [],
      ...(words.length && { message: BRAND_MESSAGE }),
    };
  }

  const q = new Set(salts.map((s) => s.key));
  const scored = index.entries.flatMap((e) => {
    const common = [...q].filter((k) => e.keys.has(k)).length;
    if (!common) return [];
    const sameSet = common === q.size && common === e.keys.size;
    let strengthHits = 0;
    let strengthMisses = 0;
    let gap = 0;
    for (const s of salts) {
      if (!s.strength) continue;
      const r = e.composition.salts.find((x) => x.key === s.key)?.strength;
      if (same(s.strength, r)) strengthHits++;
      else {
        strengthMisses++;
        gap +=
          r?.amount && s.strength.amount
            ? Math.abs(Math.log(r.amount / s.strength.amount))
            : 9;
      }
    }
    const rowForm = e.composition.form;
    const formOk = !form || rowForm === form;
    const tier: Tier = !sameSet
      ? "related"
      : strengthMisses
        ? "other-strength"
        : formOk
          ? "exact"
          : "other-form";
    const rank = [
      ["exact", "other-form", "other-strength", "related"].indexOf(tier),
      -common,
      e.keys.size - common,
      -strengthHits,
      // A strip is a tablet or capsule unless the query says otherwise.
      form
        ? formOk
          ? 0
          : 1
        : rowForm === "tablet" || rowForm === "capsule"
          ? 0
          : 1,
      release
        ? e.composition.release === release
          ? 0
          : 1
        : e.composition.release
          ? 1
          : 0,
      gap,
      Number(e.medicine.drug_code) || 0,
    ];
    return [{ e, tier, rank }];
  });
  scored.sort((a, b) => {
    for (let i = 0; i < a.rank.length; i++) {
      const d = a.rank[i]! - b.rank[i]!;
      if (d) return d;
    }
    return 0;
  });
  return {
    ...base,
    results: scored.slice(0, limit).map(({ e, tier }) => ({
      medicine: e.medicine,
      composition: e.composition,
      tier,
    })),
  };
}
