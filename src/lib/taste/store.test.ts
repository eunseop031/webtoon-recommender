// @vitest-environment jsdom
import { makePublic } from "@/test/fixtures";
import { EMPTY_TASTE, type Taste } from "./schema";
import {
  addLiked, addNotFun, applyResult, clearTaste, loadTaste, markSeen, removeLiked, saveTaste, setFeedback, STORAGE_KEY,
} from "./store";

const catalog = [makePublic({ id: "moon", title: "달빛 아래" })];
const taste = (over: Partial<Taste> = {}): Taste => ({ ...EMPTY_TASTE, ...over });

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

test("저장한 취향을 다시 읽고, 지우면 비어 있다", () => {
  const t = taste({ styles: ["round-cute"], last: [{ id: "moon", reason: "이유" }] });
  expect(saveTaste(t)).toBe(true);
  expect(loadTaste()).toEqual(t);
  clearTaste();
  expect(loadTaste()).toEqual(EMPTY_TASTE);
});
test.each(["{", "null", '{"version":1}', '{"version":9,"styles":[]}'])("깨진 저장값 %s은 빈 취향이 된다", (raw) => {
  localStorage.setItem(STORAGE_KEY, raw);
  expect(loadTaste()).toEqual(EMPTY_TASTE);
});
test("저장소가 막혀 있어도 오류가 나지 않는다", () => {
  const deny = () => { throw new DOMException("denied", "SecurityError"); };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(deny);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(deny);
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation(deny);
  expect(loadTaste()).toEqual(EMPTY_TASTE);
  expect(saveTaste(taste())).toBe(false);
  expect(() => clearTaste()).not.toThrow();
});
test("등록 작품은 id로, 모르는 작품은 제목으로 한 번만 추가한다", () => {
  let t = addLiked(taste(), "달빛아래", catalog);
  t = addLiked(t, "달빛 아래", catalog);
  t = addLiked(t, " 처음 듣는 제목 ", catalog);
  t = addLiked(t, "처음듣는 제목", catalog);
  t = addLiked(t, "  ", catalog);
  expect(t.liked).toEqual(["moon"]);
  expect(t.unknownTitles).toEqual(["처음 듣는 제목"]);
});
test("모르는 제목은 최근 30개, 60자까지만 둔다", () => {
  let t = taste();
  for (let i = 0; i < 31; i++) t = addLiked(t, `제목${i}`, catalog);
  expect(t.unknownTitles).toHaveLength(30);
  expect(t.unknownTitles[0]).toBe("제목1");
  expect(addLiked(taste(), "가".repeat(80), catalog).unknownTitles[0]).toHaveLength(60);
});
test("추가한 작품을 제거한다", () => {
  const t = taste({ liked: ["moon"], unknownTitles: ["모름"] });
  expect(removeLiked(t, "moon").liked).toEqual([]);
  expect(removeLiked(t, "모름").unknownTitles).toEqual([]);
});
test("재미없던 작품은 본 작품으로 옮기고, 모르는 작품은 제목으로 기억한다", () => {
  const t = taste({ liked: ["moon"] });
  expect(addNotFun(t, "달빛 아래", catalog)).toMatchObject({ liked: [], seen: ["moon"] });
  const u = addNotFun(addNotFun(taste({ unknownTitles: ["모르는 작품"] }), "모르는 작품", catalog), "모르는작품", catalog);
  expect(u).toMatchObject({ unknownTitles: [], skippedTitles: ["모르는 작품"] });
});
test("같은 작품의 피드백은 마지막 것만 남는다", () => {
  let t = setFeedback(taste(), { id: "moon", kind: "like" });
  t = setFeedback(t, { id: "moon", kind: "dislike" });
  t = setFeedback(t, { id: "moon", kind: "dislike", reason: "style" });
  expect(t.feedback).toEqual([{ id: "moon", kind: "dislike", reason: "style" }]);
});
test("이미 봤어요는 피드백을 대신하고, 피드백은 이미 봤어요를 대신한다", () => {
  let t = markSeen(markSeen(setFeedback(taste(), { id: "moon", kind: "like" }), "moon"), "moon");
  expect(t).toMatchObject({ seen: ["moon"], feedback: [] });
  t = setFeedback(t, { id: "moon", kind: "like" });
  expect(t.seen).toEqual([]);
});
test("새 추천이 없으면 지난 추천을 남긴다", () => {
  const t = taste({ last: [{ id: "a", reason: "이유" }], recommended: ["a"] });
  expect(applyResult(t, [])).toEqual(t);
});
test("새 추천은 last를 바꾸고 이력에 중복 없이 쌓인다", () => {
  const p = (id: string) => ({ id, reason: "이유" });
  const t = applyResult(applyResult(taste(), [p("a"), p("b")]), [p("b"), p("c")]);
  expect(t.last.map((x) => x.id)).toEqual(["b", "c"]);
  expect(t.recommended).toEqual(["a", "b", "c"]);
});
