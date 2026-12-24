import { expect, test, vi } from "vitest";
import * as composition from "./composition";
import { medicine, search } from "./medicines.server";

vi.mock("./composition", async (original) => {
  const m = await original<typeof import("./composition")>();
  return { ...m, parse: vi.fn(m.parse) };
});

// #43: the request path loads precomputed compositions; it never parses.
test("search and medicine pages never run the parser", () => {
  expect(search("paracetamol 650").kind).toBe("results");
  expect(search("aceclofenac 100 paracetmol 325").kind).toBe("results");
  expect(medicine("23")?.others.length).toBeGreaterThan(0);
  expect(composition.parse).not.toHaveBeenCalled();
});
