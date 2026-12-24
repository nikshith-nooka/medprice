/** Labels for a parsed Jan Aushadhi composition, set the way a strip prints them. */
import type { Composition, Strength } from "./composition";
import type { Medicine, Tier } from "./match";

/** The list this app reads. Checked against data/jan-aushadhi.json in format.test.ts. */
export const LIST = {
  url: "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/feb/doc202626781701.pdf",
  till: "31.12.2025",
  entries: 2111,
};

/** Longest query read; a strip's composition fits well within it. */
export const MAX_QUERY = 120;

export function strengthLabel(s: Strength): string {
  const per = s.per
    ? s.per.value === 1
      ? `/${s.per.unit}`
      : `/${s.per.value} ${s.per.unit}`
    : "";
  // No-break spaces keep "25 mg" on one line in a narrow pocket.
  const unit = s.printed
    ? `${s.printed === "%" ? "" : "\u00a0"}${s.printed}`
    : "";
  return `${s.value}${unit}${per.replace(" ", "\u00a0")}`;
}

/** "100 + 325 mg" when the units agree, else "500 mg + 5 mcg"; "" when nothing was printed. */
export function strengthsLabel(c: Composition): string {
  const s = c.salts.flatMap((x) => (x.strength ? [x.strength] : []));
  if (!s.length) return "";
  const units = new Set(
    s.map((x) => `${x.printed}|${x.per?.value}|${x.per?.unit}`),
  );
  if (s.length > 1 && units.size === 1) {
    const last = strengthLabel(s.at(-1)!);
    return [...s.slice(0, -1).map((x) => String(x.value)), last].join(" + ");
  }
  return s.map(strengthLabel).join(" + ");
}

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** "Prolonged release tablet"; "" when the name has no form. */
export function formLabel(c: Composition): string {
  return capital([c.release, c.form].filter(Boolean).join(" "));
}

/** "Metformin Hydrochloride + Glimepiride". */
export function saltName(name: string): string {
  return name.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

export function saltsLabel(c: Composition): string {
  return c.salts.map((s) => saltName(s.name)).join(" + ");
}

export interface Pocket {
  code: string;
  strength: string;
  form: string;
  pack?: string;
  exact: boolean;
}

export interface Group {
  salts: string;
  pockets: Pocket[];
  /** Other salts as well as the ones typed. */
  related: boolean;
}

export function pocket(m: Medicine, c: Composition, tier?: Tier): Pocket {
  return {
    code: m.drug_code,
    strength: strengthsLabel(c),
    form: formLabel(c),
    ...(m.unit_size && { pack: m.unit_size }),
    exact: tier === "exact",
  };
}

/** Groups ranked results by salt set, keeping the order of each set's best result. */
export function groupBySalts(
  results: { medicine: Medicine; composition: Composition; tier: Tier }[],
): Group[] {
  const groups = new Map<string, Group>();
  for (const r of results) {
    const key = r.composition.salts
      .map((s) => s.key)
      .sort()
      .join("|");
    let g = groups.get(key);
    if (!g) {
      g = {
        salts: saltsLabel(r.composition),
        pockets: [],
        related: r.tier === "related",
      };
      groups.set(key, g);
    }
    g.pockets.push(pocket(r.medicine, r.composition, r.tier));
  }
  return [...groups.values()];
}
