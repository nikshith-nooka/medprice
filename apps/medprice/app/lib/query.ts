/**
 * Turns what people type into the English words the Jan Aushadhi list uses:
 * salt names in Devanagari or Telugu script, romanised Hindi/Telugu
 * ("paracetamol 500 ki goli", "amlodipine 5 mathra") and other official
 * names for the same drug ("acetaminophen" → "paracetamol") (#36).
 */

/**
 * Other official names → the name in the list. Each pair is the same drug
 * under two naming systems: WHO INN, US USAN, British BAN or the Indian
 * Pharmacopoeia (IP). Spellings already handled by saltKey's aliases
 * (frusemide, lignocaine, aciclovir, amoxycillin, mesalamine, torasemide)
 * are not repeated here.
 */
export const SYNONYMS: Record<string, string> = {
  acetaminophen: "paracetamol", // USAN; INN and IP paracetamol
  albuterol: "salbutamol", // USAN; INN and IP salbutamol
  levalbuterol: "levosalbutamol", // USAN; INN levosalbutamol
  phenobarbital: "phenobarbitone", // INN; BAN and IP phenobarbitone
  epinephrine: "adrenaline", // INN; BAN and IP adrenaline
  cefalexin: "cephalexin", // INN; IP cephalexin
  levothyroxine: "thyroxine", // INN levothyroxine sodium; IP thyroxine sodium
  ciclosporin: "cyclosporine", // INN; USAN cyclosporine
  chlorphenamine: "chlorpheniramine", // INN; USAN and IP chlorpheniramine
  glyburide: "glibenclamide", // USAN; INN glibenclamide
  hydroxycarbamide: "hydroxyurea", // INN; USAN hydroxyurea
  dicycloverine: "dicyclomine", // INN; USAN dicyclomine
  dothiepin: "dosulepin", // former BAN; INN dosulepin
  benzhexol: "trihexyphenidyl", // former BAN; INN trihexyphenidyl
  chlortalidone: "chlorthalidone", // INN; USAN and IP chlorthalidone
  clomifene: "clomiphene", // INN; USAN and IP clomiphene
  ethamsylate: "etamsylate", // former BAN; INN etamsylate
  oxethazaine: "oxetacaine", // USAN; INN oxetacaine
  ursodiol: "ursodeoxycholic", // USAN; INN ursodeoxycholic acid
  sulfadiazine: "sulphadiazine", // INN; IP sulphadiazine
  sulphasalazine: "sulfasalazine", // former BAN; INN sulfasalazine
  colecalciferol: "cholecalciferol", // INN; BAN and IP cholecalciferol
  // Short names the list spells out.
  ors: "oral rehydration salts",
  hpv: "human papillomavirus",
};

/** Romanised Hindi/Telugu words around a salt name. "" drops the word. */
const ROMAN: Record<string, string> = {
  ki: "",
  ka: "",
  ke: "",
  goli: "tablet",
  golee: "tablet",
  goliyan: "tablet",
  goliya: "tablet",
  mathra: "tablet",
  matra: "tablet",
  maatra: "tablet",
  mathralu: "tablet",
  matralu: "tablet",
};

/** Common salts and words, typed in Devanagari (Hindi) or Telugu script. */
export const SCRIPT: Record<string, string> = {
  // Hindi
  की: "",
  का: "",
  के: "",
  गोली: "tablet",
  गोलियां: "tablet",
  गोलियाँ: "tablet",
  टैबलेट: "tablet",
  कैप्सूल: "capsule",
  सिरप: "syrup",
  इंजेक्शन: "injection",
  पैरासिटामोल: "paracetamol",
  मेटफॉर्मिन: "metformin",
  एमलोडिपिन: "amlodipine",
  एटोरवास्टेटिन: "atorvastatin",
  पैंटोप्राजोल: "pantoprazole",
  ओमेप्राजोल: "omeprazole",
  सेटिरिजिन: "cetirizine",
  एजिथ्रोमाइसिन: "azithromycin",
  एमोक्सिसिलिन: "amoxicillin",
  आइबुप्रोफेन: "ibuprofen",
  डाइक्लोफेनाक: "diclofenac",
  एस्पिरिन: "aspirin",
  टेल्मिसर्टन: "telmisartan",
  लोसार्टन: "losartan",
  ग्लिमेपिराइड: "glimepiride",
  डोमपेरिडोन: "domperidone",
  ओंडानसेट्रॉन: "ondansetron",
  मोंटेलुकास्ट: "montelukast",
  लेवोसेटिरिजिन: "levocetirizine",
  सिप्रोफ्लोक्सासिन: "ciprofloxacin",
  मेट्रोनिडाजोल: "metronidazole",
  रैबेप्राजोल: "rabeprazole",
  रोसुवास्टेटिन: "rosuvastatin",
  क्लोपिडोग्रेल: "clopidogrel",
  कैल्शियम: "calcium",
  इंसुलिन: "insulin",
  सालबुटामोल: "salbutamol",
  थायरोक्सिन: "thyroxine",
  ओआरएस: "ors",
  // Telugu
  మాత్ర: "tablet",
  మాత్రలు: "tablet",
  టాబ్లెట్: "tablet",
  క్యాప్సూల్: "capsule",
  సిరప్: "syrup",
  ఇంజెక్షన్: "injection",
  పారాసిటమాల్: "paracetamol",
  మెట్ఫార్మిన్: "metformin",
  అమ్లోడిపిన్: "amlodipine",
  అటోర్వాస్టాటిన్: "atorvastatin",
  పాంటోప్రజోల్: "pantoprazole",
  ఒమెప్రజోల్: "omeprazole",
  సెటిరిజిన్: "cetirizine",
  అజిత్రోమైసిన్: "azithromycin",
  అమోక్సిసిలిన్: "amoxicillin",
  ఐబుప్రోఫెన్: "ibuprofen",
  డైక్లోఫెనాక్: "diclofenac",
  ఆస్పిరిన్: "aspirin",
  టెల్మిసార్టన్: "telmisartan",
  లోసార్టన్: "losartan",
  గ్లిమెపిరైడ్: "glimepiride",
  డోంపెరిడోన్: "domperidone",
  ఒండాన్సెట్రాన్: "ondansetron",
  మాంటెలుకాస్ట్: "montelukast",
  లెవోసెటిరిజిన్: "levocetirizine",
  సిప్రోఫ్లోక్సాసిన్: "ciprofloxacin",
  మెట్రోనిడజోల్: "metronidazole",
  రాబెప్రజోల్: "rabeprazole",
  రోసువాస్టాటిన్: "rosuvastatin",
  క్లోపిడోగ్రెల్: "clopidogrel",
  కాల్షియం: "calcium",
  ఇన్సులిన్: "insulin",
  సాల్బుటమాల్: "salbutamol",
  థైరాక్సిన్: "thyroxine",
};

// Starts at the first letter: U+0900 and U+0C00 are combining signs.
const INDIC = /[\u0904-\u097f\u0c05-\u0c7f]/;

// Devanagari letters in code point order. Telugu (U+0C00) has the same
// layout, so it is shifted onto Devanagari (U+0900) first.
const CONSONANTS =
  "k kh g gh n ch chh j jh n t th d dh n t th d dh n n p ph b bh m y r r l l l v sh sh s h".split(
    " ",
  ); // U+0915–U+0939
const VOWELS = "a a i i u u ri l e e e ai o o o au".split(" "); // U+0905–U+0914
const SIGNS = "a i i u u ri ri e e e ai o o o au".split(" "); // U+093E–U+094C

/** Rough Latin spelling of a Devanagari or Telugu word, for words not in SCRIPT. */
export function transliterate(word: string): string {
  const chars = [...plain(word)];
  const at = (i: number) => {
    const c = chars[i]?.codePointAt(0) ?? 0;
    return (c >= 0xc00 && c <= 0xc7f ? c - 0x300 : c) - 0x900;
  };
  return chars
    .map((ch, i) => {
      const c = at(i);
      const next = at(i + 1);
      if (c >= 0x15 && c <= 0x39) {
        // Inherent "a" unless a vowel sign or virama follows, or the word ends.
        const bare = i + 1 < chars.length && !(next >= 0x3e && next <= 0x4d);
        return CONSONANTS[c - 0x15] + (bare ? "a" : "");
      }
      if (c >= 0x05 && c <= 0x14) return VOWELS[c - 0x05];
      if (c >= 0x3e && c <= 0x4c) return SIGNS[c - 0x3e];
      // Anusvara: "m" before p, ph, b, bh, m ("domperidone"), else "n".
      if (c === 0x01 || c === 0x02)
        return next >= 0x2a && next <= 0x2e ? "m" : "n";
      return c >= 0 && c < 0x80 ? "" : ch; // other Indic signs; keep digits and Latin
    })
    .join("");
}

/** Same spelling whether or not a nukta or zero-width joiner was typed. */
function plain(word: string): string {
  return word
    .normalize("NFD")
    .replace(/\u093c|\u200c|\u200d/g, "")
    .normalize("NFC");
}

/** Lowercase query with script words, romanised fillers and synonyms in English. */
export function normaliseQuery(query: string): string {
  return (
    query
      .toLowerCase()
      // Devanagari and Telugu digits.
      .replace(/[\u0966-\u096f\u0c66-\u0c6f]/g, (d) =>
        String((d.charCodeAt(0) & 0xf) - 6),
      )
      .split(/\s+/)
      .map((w) => (INDIC.test(w) ? (SCRIPT[plain(w)] ?? transliterate(w)) : w))
      .map((w) => ROMAN[w] ?? SYNONYMS[w] ?? w)
      .join(" ")
  );
}
