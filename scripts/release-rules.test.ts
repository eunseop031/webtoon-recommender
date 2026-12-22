import { GENRES, STYLES } from "@/lib/catalog/schema";
import { makeWebtoon } from "@/test/fixtures";
import { checkRelease } from "./release-rules";

const files = STYLES.map((s) => `${s.id}.webp`);
// 그림체마다 2편, 절반은 인기작
const good = STYLES.flatMap((s) => [
  makeWebtoon({ id: `${s.id}-1`, styles: [s.id], genres: [...GENRES], popular: true }),
  makeWebtoon({ id: `${s.id}-2`, styles: [s.id], genres: [...GENRES], popular: false }),
]);

test("조건을 모두 만족하면 문제가 없다", () => {
  expect(checkRelease(good, 24, 2, files)).toEqual([]);
});
test("미확인·성인 작품은 편수에 넣지 않는다", () => {
  const extra = [makeWebtoon({ id: "x", verified: false }), makeWebtoon({ id: "y", ageRating: "19" })];
  const out = checkRelease([...good, ...extra], 26, 2, files);
  expect(out).toHaveLength(1);
  expect(out[0]).toContain("24 / 26");
});
test("부족한 그림체 이름을 알려준다", () => {
  const out = checkRelease(good.filter((w) => w.id !== "eastern-ink-1"), 23, 2, files);
  expect(out).toHaveLength(1);
  expect(out[0]).toContain("동양풍·수묵풍");
});
test("부족한 장르를 알려준다", () => {
  const out = checkRelease(good.map((w) => ({ ...w, genres: w.genres.filter((g) => g !== "스포츠") })), 24, 2, files);
  expect(out).toEqual([expect.stringContaining("스포츠")]);
});
test("인기작 비율이 40~60%를 벗어나면 알려준다", () => {
  const out = checkRelease(good.map((w) => ({ ...w, popular: true })), 24, 2, files);
  expect(out).toHaveLength(1);
  expect(out[0]).toContain("인기작");
});
test("예시 그림이 빠지면 알려준다", () => {
  expect(checkRelease(good, 24, 2, files.slice(1))).toEqual([expect.stringContaining(files[0])]);
});
