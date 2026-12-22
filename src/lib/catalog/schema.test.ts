import { makeWebtoon } from "@/test/fixtures";
import { catalogSchema, webtoonSchema } from "./schema";

const parse = (o: object) => webtoonSchema.safeParse({ ...makeWebtoon(), ...o }).success;

test("기본 시험 작품은 유효하다", () => {
  expect(parse({})).toBe(true);
});
test("확인된 작품은 그림체가 1~2개여야 한다", () => {
  expect(parse({ verified: true, styles: [] })).toBe(false);
  expect(parse({ verified: false, styles: [] })).toBe(true);
  expect(parse({ styles: ["thin-romance", "round-cute", "simple-gag"] })).toBe(false);
});
test("1화 주소는 플랫폼의 https 주소여야 한다", () => {
  expect(parse({ platform: "naver", episode1Url: "https://comic.naver.com/webtoon/detail?titleId=1&no=1" })).toBe(true);
  expect(parse({ platform: "naver", episode1Url: "http://comic.naver.com/webtoon/detail?titleId=1&no=1" })).toBe(false);
  expect(parse({ platform: "naver", episode1Url: "https://webtoon.kakao.com/x" })).toBe(false);
  expect(parse({ platform: "kakao-webtoon", episode1Url: "https://webtoon.kakao.com/x" })).toBe(true);
  expect(parse({ platform: "naver", episode1Url: "javascript:alert(1)" })).toBe(false);
});
test("예고편은 유튜브만, 허락받은 이미지는 근거가 필요하다", () => {
  expect(parse({ trailerUrl: "https://example.com/v" })).toBe(false);
  expect(parse({ trailerUrl: "https://youtu.be/abcdefghijk" })).toBe(true);
  expect(parse({ licensedImage: { path: "/licensed/a.webp" } })).toBe(false);
});
test("같은 태그를 두 번 넣을 수 없다", () => {
  expect(parse({ genres: ["액션", "액션"] })).toBe(false);
});
test("id가 겹치면 거부한다", () => {
  const two = (a: string, b: string) => catalogSchema.safeParse([makeWebtoon({ id: a }), makeWebtoon({ id: b })]).success;
  expect(two("a", "a")).toBe(false);
  expect(two("a", "b")).toBe(true);
});
