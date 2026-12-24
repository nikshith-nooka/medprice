import { expect, test } from "vitest";
import { medicine, search } from "./medicines.server";

test("search says what to do next for each kind of query", () => {
  expect(search(null).kind).toBe("none");
  expect(search("   ").kind).toBe("empty");
  expect(search("500 mg").kind).toBe("no-salt");
  expect(search("Dolo 650")).toMatchObject({ kind: "brand" });
  const r = search("paracetmol 650");
  expect(r.kind).toBe("results");
  if (r.kind !== "results") return;
  expect(r.groups[0]?.pockets[0]).toMatchObject({ code: "511", exact: true });
  expect(r.read).toEqual([{ typed: "paracetmol", read: "paracetamol" }]);
  expect(r.related.length).toBeLessThanOrEqual(6);
});

test("medicine page data: same salts, other strengths, smallest first", () => {
  expect(medicine("999999")).toBeUndefined();
  const m = medicine("23")!;
  expect(m.medicine.generic_name).toBe("Paracetamol Tablets IP 500 mg");
  const codes = m.others.map((o) => o.code);
  expect(codes).toContain("511");
  expect(codes).not.toContain("23");
  expect(codes).not.toContain("1"); // aceclofenac + paracetamol is another medicine
});
