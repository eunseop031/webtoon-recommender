import { EMPTY_TASTE, type Taste } from "@/lib/taste/schema";
import { makePublic } from "@/test/fixtures";
import { fetchRecommendations } from "./client";

const catalog = ["a", "b", "c", "d"].map((id) => makePublic({ id }));
const taste: Taste = { ...EMPTY_TASTE, styles: ["thin-romance"], genres: ["로맨스"], last: [{ id: "old", reason: "이전" }] };
const picks = [{ id: "d", reason: "이유" }];
const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

test("서버가 고른 결과를 쓰고 지난 추천은 보내지 않는다", async () => {
  fetchMock.mockResolvedValue(Response.json({ picks, source: "ai" }));
  expect(await fetchRecommendations(taste, catalog)).toEqual(picks);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).not.toHaveProperty("last");
});
test.each([
  ["429", async () => new Response("", { status: 429 })],
  ["500", async () => new Response("{}", { status: 500 })],
  ["네트워크 오류", async () => { throw new TypeError("network"); }],
  ["깨진 JSON", async () => new Response("<html>")],
  ["다른 형식", async () => Response.json({ hello: 1 })],
])("%s이면 점수로 3편을 고른다", async (_name, reply) => {
  fetchMock.mockImplementation(reply);
  expect((await fetchRecommendations(taste, catalog)).map((p) => p.id)).toEqual(["a", "b", "c"]);
});
