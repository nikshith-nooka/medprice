import { afterEach, expect, test, vi } from "vitest";
import { cx, startViewTransition } from "./index";

afterEach(() => vi.unstubAllGlobals());

test("cx joins truthy class names", () => {
  expect(cx("a", false, "b", null, undefined, "c")).toBe("a b c");
});

function stubBrowser(reduced: boolean, withTransitions: boolean) {
  const transition = vi.fn((update: () => void) => {
    update();
    return { updateCallbackDone: Promise.resolve() };
  });
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
  vi.stubGlobal(
    "document",
    withTransitions ? { startViewTransition: transition } : {},
  );
  return transition;
}

test("startViewTransition uses the View Transitions API when it can", async () => {
  const transition = stubBrowser(false, true);
  const update = vi.fn();
  await startViewTransition(update);
  expect(transition).toHaveBeenCalledOnce();
  expect(update).toHaveBeenCalledOnce();
});

test("startViewTransition just updates under reduced motion", async () => {
  const transition = stubBrowser(true, true);
  const update = vi.fn();
  await startViewTransition(update);
  expect(transition).not.toHaveBeenCalled();
  expect(update).toHaveBeenCalledOnce();
});

test("startViewTransition just updates without browser support", async () => {
  stubBrowser(false, false);
  const update = vi.fn();
  await startViewTransition(update);
  expect(update).toHaveBeenCalledOnce();
});
