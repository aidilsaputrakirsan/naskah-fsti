import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it, vi } from "vitest";
import {
  BUSYTEX_LIBRARY_COMPILE_TIMEOUT_MS,
  LATEX_COMPILE_TIMEOUT_MS,
  extendBusyTexCompileTimeout,
} from "./busyTexTimeout";

function fakeScope() {
  const calls: Array<number | undefined> = [];
  const setTimeout = vi.fn((_handler: TimerHandler, timeout?: number, ..._args: unknown[]) => {
    calls.push(timeout);
    return calls.length;
  });
  return { scope: { setTimeout }, calls, original: setTimeout };
}

describe("extendBusyTexCompileTimeout", () => {
  it("extends only the BusyTeX compile deadline", () => {
    const { scope, calls } = fakeScope();
    extendBusyTexCompileTimeout(scope);
    scope.setTimeout(() => undefined, BUSYTEX_LIBRARY_COMPILE_TIMEOUT_MS);
    scope.setTimeout(() => undefined, 120_000);
    scope.setTimeout(() => undefined, 50);
    scope.setTimeout(() => undefined);
    expect(calls).toEqual([LATEX_COMPILE_TIMEOUT_MS, 120_000, 50, undefined]);
  });

  it("passes handler arguments through and wraps a scope only once", () => {
    const { scope, original } = fakeScope();
    extendBusyTexCompileTimeout(scope, 600_000);
    extendBusyTexCompileTimeout(scope, 900_000);
    const handler = () => undefined;
    scope.setTimeout(handler, BUSYTEX_LIBRARY_COMPILE_TIMEOUT_MS, "a", 1);
    expect(original).toHaveBeenCalledTimes(1);
    expect(original).toHaveBeenCalledWith(handler, 600_000, "a", 1);
  });

  it("keeps the deadline longer than the library default", () => {
    expect(LATEX_COMPILE_TIMEOUT_MS).toBeGreaterThan(BUSYTEX_LIBRARY_COMPILE_TIMEOUT_MS);
  });

  it("matches the compile deadline hard-coded in texlyre-busytex", () => {
    const require = createRequire(import.meta.url);
    const source = readFileSync(require.resolve("texlyre-busytex"), "utf8");
    expect(source).toContain("new Error('Compilation timeout')");
    expect(source).toContain(`}, ${BUSYTEX_LIBRARY_COMPILE_TIMEOUT_MS});`);
  });
});
