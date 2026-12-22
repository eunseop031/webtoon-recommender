import { makeWebtoon } from "@/test/fixtures";
import { applyEdit } from "./update";

test("한 작품만 바꾸고 원본은 유지한다", () => {
  const all = [makeWebtoon({ id: "a", verified: false, styles: [] }), makeWebtoon({ id: "b" })];
  const next = applyEdit(all, "a", { styles: ["round-cute"], verified: true });
  expect(next[0]).toMatchObject({ styles: ["round-cute"], verified: true });
  expect(next[1]).toEqual(all[1]);
  expect(all[0].verified).toBe(false);
});
test("그림체 없이 확인 완료할 수 없다", () => {
  const all = [makeWebtoon({ id: "a", verified: false, styles: [] })];
  expect(() => applyEdit(all, "a", { verified: true })).toThrow("그림체");
});
test("없는 id와 id 변경은 거부한다", () => {
  const all = [makeWebtoon({ id: "a" })];
  expect(() => applyEdit(all, "zzz", {})).toThrow("zzz");
  expect(() => applyEdit(all, "a", { id: "b" })).toThrow("id");
});
