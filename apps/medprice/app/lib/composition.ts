/**
 * Reads a Jan Aushadhi generic name ("Aceclofenac 100mg and Paracetamol
 * 325mg Tablets", "Atenolol + Chlorthalidone Tablet (25/12.5 Mg)") into
 * salts, strengths, dosage form and release type.
 */

export type Unit = "mg" | "mcg" | "IU" | "%" | "ml";

export interface Strength {
  /** Number as printed. */
  value: number;
  /** Unit as printed, normalised ("gm" → "g", "Mg" → "mg"); undefined if none was printed. */
  printed?: string;
  /** Value in the canonical unit: masses in mg (1 g = 1000 mg, 1 mcg = 0.001 mg). */
  amount: number;
  unit?: Unit;
  /** "per 5 ml", "/ml", "per vial" → { value: 5, unit: "ml" }. */
  per?: { value: number; unit: string };
}

export interface Salt {
  /** Cleaned name as printed, lowercase ("metformin hydrochloride"). */
  name: string;
  /** Matching key: spelling aliases applied, counter-ions dropped ("metformin"). */
  key: string;
  strength?: Strength;
}

export interface Composition {
  salts: Salt[];
  form?: string;
  release?: string;
  pack?: string;
}

// Longest phrases first: the first one found wins.
const FORMS: [RegExp, string][] = [
  [/\beye\s*\/\s*ear drops?\b/, "eye/ear drops"],
  [/\b(eye drops?|ophthalmic (solution|suspension))\b/, "eye drops"],
  [/\bear drops?\b/, "ear drops"],
  [/\bnasal spray\b/, "nasal spray"],
  [/\bdry syrup\b/, "dry syrup"],
  [/\b(oral )?suspension\b/, "oral suspension"],
  [/\bdusting powder\b/, "dusting powder"],
  [/\bface wash\b/, "face wash"],
  [
    /\b(powder for inhalation|inhalers?|inhalation|rotacaps?|respules?)\b/,
    "inhalation",
  ],
  [/\b(injections?|inections?|infusion|pre-?filled syringe)\b/, "injection"],
  [/\b(tablets?|tabelts|tabletsa|tabs?)\b/, "tablet"],
  [/\b(capsules?|caps?)\b/, "capsule"],
  [/\bstrips?\b/, "strip"],
  [/\bsyrup\b/, "syrup"],
  [/\b(oral )?drops?\b/, "drops"],
  [/\bcream\b/, "cream"],
  [/\bgel\b/, "gel"],
  [/\bointment\b/, "ointment"],
  [/\blotion\b/, "lotion"],
  [/\bshampoo\b/, "shampoo"],
  [/\bsuppositor(y|ies)\b/, "suppository"],
  [/\bspray\b/, "spray"],
  [/\bsachets?\b/, "sachet"],
  [/\bgranules\b/, "granules"],
  [/\bmouth ?wash\b/, "mouthwash"],
  [/\btooth ?paste\b/, "toothpaste"],
  [/\bsoap\b/, "soap"],
  [/\bpowder\b/, "powder"],
  [/\b(solution|liquid)\b/, "solution"],
];

// ponytail: sustained/extended/prolonged/controlled/SR/ER/XR all mean one
// tablet releases slowly; they are one "prolonged release" for matching.
const RELEASES: [RegExp, string][] = [
  [
    /\b(gastro[- ]?resistan(t|ce)|enteric[- ]coated|delayed[- ]release|dr)\b/,
    "gastro-resistant",
  ],
  [
    /\b((prolonged|sustained|extended|controlled|modified)[- ]release|long acting( release)?|sr|er|xr|cr|pr|mr)\b/,
    "prolonged release",
  ],
  [
    /\b(orally|oral|mouth) (disintegrating|dissolving)\b/,
    "orally disintegrating",
  ],
  [/\bdispersible\b/, "dispersible"],
  [/\beffervescent\b/, "effervescent"],
  [/\bchewable\b/, "chewable"],
];

// Words that end a salt name: what follows is form, release or pharmacopoeia.
export const STOP = new RegExp(
  [
    ...FORMS.map(([re]) => re.source),
    ...RELEASES.map(([re]) => re.source),
    String.raw`\b(ip|bp|usp|nfi|nf|for|with|per|soft|hard|gelatin|use|paediatric|pediatric)\b`,
  ].join("|"),
);

const NUM = String.raw`(\d+(?:\.\d+)?)`;
const UNIT = String.raw`(?:(million\s*iu|lakh\s*iu|mcg|µg|μg|mg|gm|kg|g|iu|units?|ml)(?![a-z])|(%))`;
const STRENGTH = new RegExp(
  String.raw`${NUM}\s*${UNIT}(?:\s*[wv]\s*\/\s*[wv])?(?:\s*(?:per|\/)\s*(\d+(?:\.\d+)?)?\s*(ml|vial|g|gm|dose)(?![a-z]))?`,
  "g",
);
// "(25/12.5 Mg)", "(30/15/500 Mg)", "0.05/2%": one unit for several salts.
const SLASHED = new RegExp(
  String.raw`${NUM}\s*\/\s*${NUM}(?:\s*\/\s*${NUM})?\s*${UNIT}`,
);

const UNIT_NAMES: Record<string, string> = {
  µg: "mcg",
  μg: "mcg",
  gm: "g",
  "million iu": "million IU",
  "lakh iu": "lakh IU",
  iu: "IU",
  unit: "IU",
  units: "IU",
};

export function strength(
  value: number,
  rawUnit?: string,
  per?: Strength["per"],
): Strength {
  const printed = rawUnit
    ? (UNIT_NAMES[rawUnit.replace(/\s+/g, " ")] ?? rawUnit)
    : undefined;
  const scale: Record<string, [number, Unit]> = {
    mg: [1, "mg"],
    g: [1000, "mg"],
    kg: [1e6, "mg"],
    mcg: [0.001, "mg"],
    IU: [1, "IU"],
    "million IU": [1e6, "IU"],
    "lakh IU": [1e5, "IU"],
    "%": [1, "%"],
    ml: [1, "ml"],
  };
  const [k, unit] = printed
    ? (scale[printed] ?? [1, undefined])
    : [1, undefined];
  return {
    value,
    printed,
    amount: Math.round(value * k * 1e6) / 1e6,
    unit,
    ...(per && { per }),
  };
}

function strengthFrom(m: RegExpMatchArray): Strength {
  const per = m[5]
    ? { value: m[4] ? Number(m[4]) : 1, unit: m[5] === "gm" ? "g" : m[5] }
    : undefined;
  return strength(Number(m[1]), m[2] ?? m[3], per);
}

/** Finds strengths ("500 mg", "1% w/w", "40mg per 5 ml") in lowercase text. */
export function findStrengths(
  text: string,
): { s: Strength; index: number; length: number }[] {
  return [...text.matchAll(STRENGTH)].map((m) => ({
    s: strengthFrom(m),
    index: m.index,
    length: m[0].length,
  }));
}

export function detectForm(text: string): string | undefined {
  return FORMS.find(([re]) => re.test(text))?.[1];
}

export function detectRelease(text: string): string | undefined {
  return RELEASES.find(([re]) => re.test(text))?.[1];
}

/** Lowercases and evens out punctuation the same way for data and queries. */
export function clean(text: string): string {
  return text
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, "$1") // 15,00,000
    .replace(/([a-z])-(\d)/g, "$1$2") // vitamin d-3 → d3
    .replace(/\b([a-z])-\s*/g, "$1 ") // l- carnitine, s-amlodipine
    .replace(/\s+/g, " ")
    .trim();
}

const ALIASES: Record<string, string> = {
  amoxycillin: "amoxicillin",
  aciclovir: "acyclovir",
  lignocaine: "lidocaine",
  frusemide: "furosemide",
  clavulanate: "clavulanic",
  vitamine: "vitamin",
  sulphate: "sulfate",
  guaiphenesin: "guaifenesin",
  nortryptyline: "nortriptyline",
  cholecalciferol: "vitamin d3",
  // Misspellings and variants found in the Jan Aushadhi list itself.
  beclometasone: "beclomethasone",
  benedipine: "benidipine",
  carboxymethlycellulose: "carboxymethylcellulose",
  cetrizine: "cetirizine",
  chlorthalidon: "chlorthalidone",
  cyanocobalamine: "cyanocobalamin",
  cyclosporin: "cyclosporine",
  dithylamine: "diethylamine",
  dosulepine: "dosulepin",
  duloxetin: "duloxetine",
  etophyllin: "etophylline",
  flupentixole: "flupentixol",
  fluromethalone: "fluoromethalone",
  glimipride: "glimepiride",
  hydrchloride: "hydrochloride",
  janushadhi: "janaushadhi",
  levocetrizine: "levocetirizine",
  linceed: "linseed",
  lipolic: "lipoic",
  magnessium: "magnesium",
  megaldrate: "magaldrate",
  mesalamine: "mesalazine",
  methylfoate: "methylfolate",
  micronised: "micronized",
  multivitamins: "multivitamin",
  nimesulid: "nimesulide",
  ornithin: "ornithine",
  paroxetin: "paroxetine",
  sulphide: "sulfide",
  tazobactum: "tazobactam",
  thiocholchicoside: "thiocolchicoside",
  torasemide: "torsemide",
  trihexiphenidyl: "trihexyphenidyl",
  turpineol: "terpineol",
  vildaglipitin: "vildagliptin",
  vitamins: "vitamin",
};

// Counter-ions and other words that don't change which medicine it is.
// "Metformin Hydrochloride" and "Metformin" share the key "metformin".
const COUNTER_IONS = new Set(
  (
    "hydrochloride hcl sodium potassium sulfate phosphate maleate tartrate " +
    "succinate besylate besilate fumarate citrate acetate mesylate mesilate " +
    "bromide axetil proxetil propionate dipropionate valerate butyrate nitrate " +
    "hydrobromide dihydrochloride monohydrate trihydrate dihydrate anhydrous " +
    "etabonate alafenamide disoproxil acid gluconate " +
    "hyclate lactate furoate tromethamine embonate pamoate bitartrate " +
    "dimesylate oxalate decanoate"
  ).split(" "),
);

/** Spelling-insensitive key: aliases applied, counter-ions dropped if anything is left. */
export function saltKey(name: string): string {
  const words = clean(name)
    .replace(/[^a-z0-9 ]/g, " ")
    .split(" ")
    .filter(Boolean)
    .flatMap((w) => (ALIASES[w] ?? w).split(" "));
  const core = words.filter((w) => !COUNTER_IONS.has(w));
  return (core.length ? core : words).join(" ");
}

// Segments that are a solvent or flavour, not a salt.
const NOT_SALTS = /^(solvent|base|flavou?r|.*flavour)$/;

export function parse(genericName: string, unitSize?: string): Composition {
  let text = clean(genericName);
  const form = detectForm(text);
  const release = detectRelease(text);

  let slashed: Strength[] = [];
  const sm = text.match(SLASHED);
  if (sm) {
    const unit = sm[4] ?? sm[5];
    slashed = [sm[1], sm[2], sm[3]]
      .filter((v): v is string => v !== undefined)
      .map((v) => strength(Number(v), unit));
    text = text.replace(sm[0], " ");
  }

  // Drop "(Mix Fruit Flavour)", "(Enteric Coated)"; keep "(20 Mg)", "(vitamin c 1000mg, ...)".
  // "(200mg + 50mg)" after the salts works like "(200/50 mg)".
  text = text.replace(/\(([^()]*)\)/g, (_, inner: string) => {
    const found = findStrengths(inner);
    if (
      found.length > 1 &&
      !slashed.length &&
      /^[\s+,&/]*(and[\s+,&/]*)*$/.test(inner.replace(STRENGTH, ""))
    ) {
      slashed = found.map((f) => f.s);
      return " ";
    }
    return found.length ? ` ${inner} ` : " ";
  });

  const salts: Salt[] = [];
  for (const segment of text.split(/\s+and\s+|\s*\+\s*|\s*&\s*|\s*,\s*/)) {
    const found = findStrengths(segment);
    let rest = segment;
    for (const f of [...found].reverse()) {
      rest = rest.slice(0, f.index) + " " + rest.slice(f.index + f.length);
    }
    const stop = rest.search(STOP);
    const name = (stop >= 0 ? rest.slice(0, stop) : rest)
      .replace(/\b\d+(\.\d+)?\b/g, " ")
      .replace(/[^a-z0-9 ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const s = found[0]?.s;
    if (!name || NOT_SALTS.test(name)) {
      // "Powder and Solvent ... 500mcg": the strength belongs to the salt before.
      const prev = salts.at(-1);
      if (s && prev && !prev.strength) prev.strength = s;
      continue;
    }
    salts.push({ name, key: saltKey(name), ...(s && { strength: s }) });
  }

  if (slashed.length) {
    const missing = salts.filter((x) => !x.strength);
    if (missing.length === slashed.length) {
      missing.forEach((x, i) => (x.strength = slashed[i]));
    }
  }

  return {
    salts,
    ...(form && { form }),
    ...(release && { release }),
    ...(unitSize && { pack: unitSize }),
  };
}
