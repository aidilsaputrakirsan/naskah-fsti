import { describe, expect, it, vi } from "vitest";
import type { SpellRequest, SpellResponse } from "./protocol";
import { createSpellService } from "./service";

vi.mock("./dictionaries/id/index.aff?url&no-inline", () => ({ default: "/id.aff" }));
vi.mock("./dictionaries/id/index.dic?url&no-inline", () => ({ default: "/id.dic" }));
vi.mock("./dictionaries/en/index.aff?url&no-inline", () => ({ default: "/en.aff" }));
vi.mock("./dictionaries/en/index.dic?url&no-inline", () => ({ default: "/en.dic" }));

function fakeWorker(wrongWords: string[]) {
  const requests: SpellRequest[] = [];
  const worker = {
    onmessage: null as ((event: MessageEvent<SpellResponse>) => void) | null,
    terminate: vi.fn(),
    postMessage(request: SpellRequest) {
      requests.push(request);
      const reply = (response: SpellResponse) =>
        queueMicrotask(() => worker.onmessage?.({ data: response } as MessageEvent<SpellResponse>));
      if (request.type === "configure") reply({ id: request.id, type: "configured" });
      else if (request.type === "check")
        reply({ id: request.id, type: "checked", wrong: request.words.filter((word) => wrongWords.includes(word)) });
      else reply({ id: request.id, type: "suggested", suggestions: ["bertujuan"] });
    }
  };
  return { worker, requests };
}

describe("spell service", () => {
  it("configures the dictionaries, checks each word once, and caches verdicts", async () => {
    const { worker, requests } = fakeWorker(["bertujaun"]);
    const service = createSpellService(["id", "en"], () => worker);
    expect(await service.check(["kata", "bertujaun", "kata"])).toEqual(new Set(["bertujaun"]));
    expect(service.isWrong("bertujaun")).toBe(true);
    expect(service.isWrong("kata")).toBe(false);
    await service.check(["kata", "bertujaun"]);
    const configure = requests[0];
    expect(configure.type === "configure" && configure.languages.map((language) => language.aff)).toEqual([
      "/id.aff",
      "/en.aff"
    ]);
    expect(requests.filter((request) => request.type === "check")).toHaveLength(1);
    expect(await service.suggest("bertujaun")).toEqual(["bertujuan"]);
    service.dispose();
    expect(worker.terminate).toHaveBeenCalled();
  });
});
