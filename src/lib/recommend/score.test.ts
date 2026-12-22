import type { PublicWebtoon } from "@/lib/catalog/schema";
import type { RecommendRequest } from "@/lib/taste/schema";
import { makePublic, makeRequest } from "@/test/fixtures";
import { pickByScore, rankCandidates } from "./score";

const ids = (r: RecommendRequest, c: PublicWebtoon[]) => rankCandidates(r, c).map((w) => w.id);
const styleOnly = makePublic({ id: "s", styles: ["thin-romance"], genres: ["공포"] });
const genreOnly = makePublic({ id: "g", styles: ["rough-action"], genres: ["로맨스"] });

test("그림체 일치가 장르 일치보다 앞선다", () => {
  expect(ids(makeRequest(), [genreOnly, styleOnly])).toEqual(["s", "g"]);
});
test("본 작품, 입력한 작품, 추천한 작품, 성인 작품을 제외한다", () => {
  const c = ["a", "b", "c", "d"].map((id) => makePublic({ id }));
  c.push(makePublic({ id: "e", ageRating: "19" }));
  expect(ids(makeRequest({ seen: ["a"], liked: ["b"], recommended: ["c"] }), c)).toEqual(["d"]);
});
test("재미있게 본 작품과 분위기·전개가 비슷하면 앞선다", () => {
  const c = [
    makePublic({ id: "liked", moods: ["어두운"], pace: "빠름" }),
    makePublic({ id: "a-far", moods: ["밝은"], pace: "느림" }),
    makePublic({ id: "z-near", moods: ["어두운"], pace: "빠름" }),
  ];
  expect(ids(makeRequest({ liked: ["liked"] }), c)).toEqual(["z-near", "a-far"]);
});
test("별로 이유가 그림체면 그림체만, 스토리면 장르만 내려간다", () => {
  const bad = makePublic({ id: "bad" });
  const sameStyle = makePublic({ id: "a", styles: ["thin-romance"], genres: ["SF"] });
  const otherStyle = makePublic({ id: "b", styles: ["rough-action"], genres: ["SF"] });
  const sameGenre = makePublic({ id: "a", styles: ["round-cute"], genres: ["로맨스"] });
  const otherGenre = makePublic({ id: "b", styles: ["round-cute"], genres: ["SF"] });
  const r = (reason: "style" | "story") =>
    makeRequest({
      styles: ["rough-action", "thin-romance"],
      genres: ["로맨스", "SF"],
      feedback: [{ id: "bad", kind: "dislike", reason }],
    });
  expect(ids(r("style"), [bad, sameStyle, otherStyle])).toEqual(["b", "a"]);
  expect(ids(r("story"), [bad, sameStyle, otherStyle])).toEqual(["a", "b"]); // 동점이면 id 순
  expect(ids(r("story"), [bad, sameGenre, otherGenre])).toEqual(["b", "a"]);
  expect(ids(r("style"), [bad, sameGenre, otherGenre])).toEqual(["a", "b"]);
});
test("별로 한 번으로 고른 그림체가 차단되지 않는다", () => {
  const bad = makePublic({ id: "bad" });
  const match = makePublic({ id: "z", styles: ["thin-romance"], genres: ["SF"] });
  const none = makePublic({ id: "a", styles: ["rough-action"], genres: ["SF"] });
  const r = makeRequest({ feedback: [{ id: "bad", kind: "dislike", reason: "style" }] });
  expect(ids(r, [bad, none, match])).toEqual(["z", "a"]);
});
test("좋아요는 같은 태그의 작품을 올린다", () => {
  const c = [
    makePublic({ id: "good", styles: ["round-cute"], genres: ["SF"] }),
    makePublic({ id: "a", styles: ["rough-action"], genres: ["SF"] }),
    makePublic({ id: "b", styles: ["round-cute"], genres: ["SF"] }),
  ];
  expect(ids(makeRequest({ feedback: [{ id: "good", kind: "like" }] }), c)).toEqual(["b", "a"]);
});
test("최대 20편, 목록에서 사라진 id는 무시한다", () => {
  const c = Array.from({ length: 30 }, (_, i) => makePublic({ id: `w${i}` }));
  expect(ids(makeRequest({ liked: ["gone"], feedback: [{ id: "gone2", kind: "like" }] }), c)).toHaveLength(20);
});
test("점수 추천은 있는 만큼 돌려주고 이유는 실제 태그만 쓴다", () => {
  const picks = pickByScore(makeRequest(), [styleOnly, genreOnly]);
  expect(picks).toHaveLength(2);
  expect(picks[0].reason).toContain("고르신 그림체");
  expect(picks[0].reason).not.toContain("로맨스");
  expect(picks[1].reason).toContain("로맨스");
  expect(picks[1].reason).not.toContain("고르신 그림체");
});
test("점수 추천은 3편이고, 겹치는 취향이 없어도 작품 정보로 이유를 쓴다", () => {
  const c = Array.from({ length: 5 }, (_, i) =>
    makePublic({ id: `w${i}`, styles: ["rough-action"], genres: ["무협"], moods: ["통쾌한"] }));
  const picks = pickByScore(makeRequest(), c);
  expect(picks).toHaveLength(3);
  expect(picks[0].reason).toContain("무협");
  expect(picks[0].reason).toContain("통쾌한");
});
test("제목으로만 적힌 작품도, 잘린 제목이면 해당할 수 있는 작품 모두 제외한다", () => {
  const c = [
    makePublic({ id: "k1", title: "검은 숲의 기사단 1부" }),
    makePublic({ id: "k2", title: "검은 숲의 기사단 2부" }),
    makePublic({ id: "new", title: "나중에 추가된 작품" }),
    makePublic({ id: "x", title: "다른 작품" }),
  ];
  expect(ids(makeRequest({ unknownTitles: ["검은 숲의 기사…", "나중에 추가된 작품"] }), c)).toEqual(["x"]);
  expect(ids(makeRequest({ skippedTitles: ["검은 숲의 기사…"] }), c)).toEqual(["new", "x"]);
});
