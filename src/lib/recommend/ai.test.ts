import { getAI } from "@/lib/ai-client";
import { makePublic, makeRequest } from "@/test/fixtures";
import { checkPicks, pickWithAI } from "./ai";

vi.mock("@/lib/ai-client", () => ({ getAI: vi.fn() }));

const picks = ["a", "b", "c"].map((id) => ({ id, reason: "이유" }));
const cand = ["a", "b", "c", "d"];

test("올바른 결과는 통과한다", () => {
  expect(checkPicks({ picks }, cand, 3)).toEqual(picks);
});
test.each([
  ["후보 밖 id", [picks[0], picks[1], { id: "zzz", reason: "이유" }]],
  ["중복 id", [picks[0], picks[1], { id: "a", reason: "이유" }]],
  ["빈 이유", [picks[0], picks[1], { id: "c", reason: "  " }]],
  ["개수 부족", picks.slice(0, 2)],
  ["개수 초과", [...picks, { id: "d", reason: "이유" }]],
])("%s는 거부한다", (_name, bad) => {
  expect(() => checkPicks({ picks: bad }, cand, 3)).toThrow();
});
test("결과가 비어 있으면 거부한다", () => {
  expect(() => checkPicks(null, cand, 3)).toThrow();
});

function fakeAI(response: object) {
  const parse = vi.fn().mockResolvedValue(response);
  vi.mocked(getAI).mockReturnValue({ client: { messages: { parse } }, model: "test-model" } as never);
  return parse;
}
const catalog = [...cand.map((id) => makePublic({ id })), makePublic({ id: "seen-one", title: "본 작품" })];
const candidates = catalog.slice(0, 4);

test("취향과 모르는 제목을 데이터로 보내고 검사된 결과를 돌려준다", async () => {
  const parse = fakeAI({ stop_reason: "end_turn", parsed_output: { picks } });
  const req = makeRequest({ unknownTitles: ["모르는 제목"], liked: ["seen-one"] });
  expect(await pickWithAI(req, candidates, catalog)).toEqual(picks);
  const body = parse.mock.calls[0][0];
  const sent = JSON.parse(body.messages[0].content);
  expect(body.model).toBe("test-model");
  expect(sent.unknown_titles).toEqual(["모르는 제목"]);
  expect(sent.liked[0].title).toBe("본 작품");
  expect(sent.candidates.map((c: { id: string }) => c.id)).toEqual(cand);
  expect(body.system).toContain("정확히 3편");
  expect(body.system).not.toContain("모르는 제목");
});
test("후보가 3편보다 적으면 그만큼만 요구한다", async () => {
  const parse = fakeAI({ stop_reason: "end_turn", parsed_output: { picks: picks.slice(0, 2) } });
  expect(await pickWithAI(makeRequest(), candidates.slice(0, 2), catalog)).toHaveLength(2);
  expect(parse.mock.calls[0][0].system).toContain("정확히 2편");
});
test("피드백과 본 작품은 최근 30개까지만 보내고, 재미없던 제목은 보내지 않는다", async () => {
  const parse = fakeAI({ stop_reason: "end_turn", parsed_output: { picks } });
  const many = Array.from({ length: 50 }, (_, i) => makePublic({ id: `m${i}` }));
  const req = makeRequest({
    liked: many.map((w) => w.id), feedback: many.map((w) => ({ id: w.id, kind: "like" as const })), skippedTitles: ["재미없던 제목"],
  });
  await pickWithAI(req, candidates, [...catalog, ...many]);
  const content = parse.mock.calls[0][0].messages[0].content;
  const sent = JSON.parse(content);
  expect(sent.liked).toHaveLength(30);
  expect(sent.liked[29].id).toBe("m49");
  expect(sent.feedback).toHaveLength(30);
  expect(content).not.toContain("재미없던 제목");
});
test("정상 종료가 아니면 실패로 본다", async () => {
  fakeAI({ stop_reason: "max_tokens", parsed_output: { picks } });
  await expect(pickWithAI(makeRequest(), candidates, catalog)).rejects.toThrow("max_tokens");
});
