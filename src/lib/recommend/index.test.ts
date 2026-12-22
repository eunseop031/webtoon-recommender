import { makePublic, makeRequest } from "@/test/fixtures";
import { recommend } from "./index";

const five = ["a", "b", "c", "d", "e"].map((id) => makePublic({ id }));

test("AI가 고른 결과를 쓴다", async () => {
  const picks = [{ id: "e", reason: "이유" }];
  expect(await recommend(makeRequest(), five, async () => picks)).toEqual({ picks, source: "ai" });
});
test("AI가 실패해도 3편이 나온다", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const req = makeRequest({ unknownTitles: ["비밀 제목"] });
  const r = await recommend(req, five, async () => { throw new Error("limit 비밀 제목"); });
  expect(r.source).toBe("score");
  expect(r.picks).toHaveLength(3);
  expect(JSON.stringify(log.mock.calls)).not.toContain("비밀 제목");
  log.mockRestore();
});
test("후보가 없으면 AI를 부르지 않는다", async () => {
  const picker = vi.fn();
  expect((await recommend(makeRequest(), [], picker)).picks).toEqual([]);
  expect(picker).not.toHaveBeenCalled();
});
