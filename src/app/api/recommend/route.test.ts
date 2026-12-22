import { makePublic, makeRequest } from "@/test/fixtures";
import { POST } from "./route";

vi.mock("@/lib/catalog", () => ({
  getPublicCatalog: () => ["a", "b", "c", "d"].map((id) => makePublic({ id })),
}));

const post = (body: string) => POST(new Request("http://x/api/recommend", { method: "POST", body }));

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubEnv("AI_MODEL", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

test("잘못된 요청은 400", async () => {
  expect((await post("{")).status).toBe(400);
  const res = await post(JSON.stringify(makeRequest({ styles: [] })));
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_request" });
});
test("같은 작품을 반복해 부풀린 요청은 400", async () => {
  expect((await post(JSON.stringify(makeRequest({ liked: ["a", "a"] })))).status).toBe(400);
  const f = { id: "a", kind: "like" as const };
  expect((await post(JSON.stringify(makeRequest({ feedback: [f, f] })))).status).toBe(400);
});
test("AI 설정이 없어도 점수 추천 3편을 준다", async () => {
  const res = await post(JSON.stringify(makeRequest()));
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(body.source).toBe("score");
  expect(body.picks).toHaveLength(3);
});
