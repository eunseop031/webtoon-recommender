import { getAI } from "@/lib/ai-client";
import { readTitles } from "./read-titles";

vi.mock("@/lib/ai-client", () => ({ getAI: vi.fn() }));

function fakeAI(response: object) {
  const parse = vi.fn().mockResolvedValue(response);
  vi.mocked(getAI).mockReturnValue({ client: { messages: { parse } }, model: "m" } as never);
  return parse;
}
const reply = (titles: string[]) => ({ stop_reason: "end_turn", parsed_output: { titles } });

test("이미지를 보내고 제목을 정리해 돌려준다", async () => {
  const parse = fakeAI(reply([" 달빛 ", "달빛", "", "가".repeat(61), "잘린 제목…"]));
  expect(await readTitles(Buffer.from("img"))).toEqual(["달빛", "잘린 제목…"]);
  expect(parse.mock.calls[0][0].messages[0].content[0].source).toEqual({
    type: "base64", media_type: "image/jpeg", data: Buffer.from("img").toString("base64"),
  });
});
test("최대 50개까지만 받는다", async () => {
  fakeAI(reply(Array.from({ length: 80 }, (_, i) => `제목 ${i}`)));
  expect(await readTitles(Buffer.from("img"))).toHaveLength(50);
});
test("정상 종료가 아니면 실패로 본다", async () => {
  fakeAI({ ...reply(["달빛"]), stop_reason: "refusal" });
  await expect(readTitles(Buffer.from("img"))).rejects.toThrow("refusal");
});
