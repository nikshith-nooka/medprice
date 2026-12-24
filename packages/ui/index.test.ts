import { expect, test } from "vitest";
import { cx } from "./index";

test("cx joins truthy class names", () => {
  expect(cx("a", false, "b", null, undefined, "c")).toBe("a b c");
});
