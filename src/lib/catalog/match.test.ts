import { matchTitle, normalizeTitle, searchTitles } from "./match";

const c = [
  { id: "a", title: "달빛 아래, 우리", aliases: ["Under the Moon"] },
  { id: "b", title: "검은 숲의 기사단 1부", aliases: [] },
  { id: "c", title: "검은 숲의 기사단 2부", aliases: [] },
  { id: "d", title: "별", aliases: [] },
];
test("띄어쓰기, 문장부호, 대소문자, 자모 분리를 무시한다", () => {
  expect(matchTitle("달빛아래 우리", c)).toBe("a");
  expect(matchTitle("달빛 아래, 우리".normalize("NFD"), c)).toBe("a");
  expect(matchTitle("under the moon", c)).toBe("a");
  expect(normalizeTitle(" A-b! ")).toBe("ab");
});
test("비슷할 뿐인 제목은 연결하지 않는다", () => {
  expect(matchTitle("별빛", c)).toBeNull();
  expect(matchTitle("", c)).toBeNull();
  expect(matchTitle("!!!", c)).toBeNull();
});
test("제목이 같은 작품이 둘이면 임의로 연결하지 않는다", () => {
  expect(matchTitle("별", [...c, { id: "e", title: "별", aliases: [] }])).toBeNull();
});
test("잘린 제목은 하나로 특정될 때만 연결한다", () => {
  expect(matchTitle("달빛 아래…", c)).toBe("a");
  expect(matchTitle("달빛 아래...", c)).toBe("a");
  expect(matchTitle("검은 숲의 기사…", c)).toBeNull();
  expect(matchTitle("달…", c)).toBeNull();
});
test("검색은 앞부분 일치를 먼저, 빈 검색어는 빈 결과", () => {
  expect(searchTitles("기사단", c).map((w) => w.id)).toEqual(["b", "c"]);
  expect(searchTitles(" ", c)).toEqual([]);
  const d = [{ id: "x", title: "우리 별", aliases: [] }, { id: "y", title: "별 하나", aliases: [] }];
  expect(searchTitles("별", d).map((w) => w.id)).toEqual(["y", "x"]);
  expect(searchTitles("별", d, 1)).toHaveLength(1);
});
