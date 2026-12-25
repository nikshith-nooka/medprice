import { expect, test } from "vitest";
import * as offline from "./offline";
import * as server from "./medicines.server";

// The browser parses the rows itself; it must answer exactly as the Worker does.
test("offline search and medicine pages match the Worker's", () => {
  for (const q of [
    null,
    "",
    "500 mg",
    "Dolo 650",
    "paracetamol 650",
    "aceclofenac 100 paracetmol 325",
    "amlodipine 5",
  ])
    expect(offline.search(q)).toEqual(server.search(q));
  for (const code of ["23", "264", "511", "999999"])
    expect(offline.medicine(code)).toEqual(server.medicine(code));
});
