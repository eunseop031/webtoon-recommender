// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { STYLES } from "@/lib/catalog/schema";
import { EMPTY_TASTE, type Taste } from "@/lib/taste/schema";
import { loadTaste, saveTaste } from "@/lib/taste/store";
import { makePublic } from "@/test/fixtures";
import { App } from "./App";

const catalog = [
  makePublic({ id: "moon", title: "달빛 아래" }),
  makePublic({ id: "sun", title: "햇빛 아래" }),
  ...["a", "b", "c", "d", "e", "f", "g"].map((id) => makePublic({ id, title: `작품 ${id}` })),
];
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const fetchMock = vi.fn();
const ok = (ids: string[]) =>
  Response.json({ source: "ai", picks: ids.map((id) => ({ id, reason: `${id} 이유` })) });

beforeEach(() => {
  localStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function toLiked(user: ReturnType<typeof userEvent.setup>) {
  await user.click(button("그림체 예시 1"));
  await user.click(button("다음"));
  await user.click(button("로맨스"));
  await user.click(button("다음"));
}
const saved = (over: Partial<Taste> = {}): Taste => ({
  ...EMPTY_TASTE,
  styles: ["thin-romance"],
  genres: ["로맨스"],
  recommended: ["a", "b", "c"],
  last: ["a", "b", "c"].map((id) => ({ id, reason: `${id} 이유` })),
  ...over,
});

test("그림체는 12장이고 내부 이름은 보이지 않으며, 골라야 넘어간다", async () => {
  const user = userEvent.setup();
  render(<App catalog={catalog} />);
  expect(screen.getAllByRole("button", { name: /^그림체 예시/ })).toHaveLength(12);
  for (const s of STYLES) expect(document.body.innerHTML).not.toContain(s.label);
  expect(screen.getByText("그림체 예시이며 실제 작품 그림이 아닙니다")).toBeInTheDocument();
  expect(button("다음")).toBeDisabled();
  await user.click(button("그림체 예시 1"));
  expect(button("그림체 예시 1")).toHaveAttribute("aria-pressed", "true");
  expect(button("다음")).toBeEnabled();
  await user.click(button("그림체 예시 1"));
  expect(button("다음")).toBeDisabled();
});
test("장르도 골라야 넘어가고, 이전으로 돌아가도 선택이 남는다", async () => {
  const user = userEvent.setup();
  render(<App catalog={catalog} />);
  await user.click(button("그림체 예시 1"));
  await user.click(button("다음"));
  expect(button("다음")).toBeDisabled();
  await user.click(button("이전"));
  expect(button("그림체 예시 1")).toHaveAttribute("aria-pressed", "true");
});
test("재미있게 본 작품은 건너뛸 수 있고 추천 3편이 나온다", async () => {
  const user = userEvent.setup();
  fetchMock.mockResolvedValue(ok(["a", "b", "c"]));
  render(<App catalog={catalog} />);
  await toLiked(user);
  await user.click(button("건너뛰기"));
  expect(await screen.findAllByRole("article")).toHaveLength(3);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ styles: ["thin-romance"], genres: ["로맨스"] });
});
test("검색으로 여러 작품을 추가하고 뺀다. 없는 작품은 그대로 추가한다", async () => {
  const user = userEvent.setup();
  render(<App catalog={catalog} />);
  await toLiked(user);
  const box = screen.getByRole("searchbox");
  await user.type(box, "달빛");
  await user.click(button("달빛 아래 추가"));
  expect(box).toHaveValue("");
  await user.type(box, "햇빛");
  await user.click(button("햇빛 아래 추가"));
  await user.type(box, "없는 작품");
  await user.click(button('"없는 작품" 그대로 추가'));
  expect(loadTaste()).toMatchObject({ liked: ["moon", "sun"], unknownTitles: ["없는 작품"] });
  await user.click(button("달빛 아래 빼기"));
  await user.click(button("없는 작품 빼기"));
  expect(loadTaste()).toMatchObject({ liked: ["sun"], unknownTitles: [] });
  expect(button("추천 받기")).toBeInTheDocument();
});
test("다시 방문하면 요청 없이 지난 추천이 보인다", () => {
  saveTaste(saved({ feedback: [{ id: "a", kind: "like" }], seen: ["b"] }));
  render(<App catalog={catalog} />);
  const cards = screen.getAllByRole("article");
  expect(cards).toHaveLength(3);
  expect(within(cards[0]).getByRole("button", { name: "좋아요" })).toHaveAttribute("aria-pressed", "true");
  expect(within(cards[1]).getByRole("button", { name: "이미 봤어요" })).toHaveAttribute("aria-pressed", "true");
  expect(fetchMock).not.toHaveBeenCalled();
});
test("취향 수정은 기존 선택을 유지한다", async () => {
  const user = userEvent.setup();
  saveTaste(saved());
  render(<App catalog={catalog} />);
  await user.click(button("취향 수정"));
  expect(button("그림체 예시 1")).toHaveAttribute("aria-pressed", "true");
});
test("별로를 누르면 바로 저장되고 이유는 선택이다", async () => {
  const user = userEvent.setup();
  saveTaste(saved());
  render(<App catalog={catalog} />);
  const card = within(screen.getAllByRole("article")[0]);
  expect(card.queryByRole("button", { name: "그림체" })).toBeNull();
  await user.click(card.getByRole("button", { name: "별로" }));
  expect(loadTaste().feedback).toEqual([{ id: "a", kind: "dislike" }]);
  await user.click(card.getByRole("button", { name: "그림체" }));
  expect(loadTaste().feedback).toEqual([{ id: "a", kind: "dislike", reason: "style" }]);
  await user.click(card.getByRole("button", { name: "이미 봤어요" }));
  expect(loadTaste()).toMatchObject({ feedback: [], seen: ["a"] });
});
test("다른 추천 받기를 연달아 눌러도 한 번만 요청하고 피드백을 함께 보낸다", async () => {
  const user = userEvent.setup();
  saveTaste(saved({ feedback: [{ id: "a", kind: "like" }] }));
  let finish = (_: Response) => {};
  fetchMock.mockReturnValue(new Promise<Response>((r) => (finish = r)));
  render(<App catalog={catalog} />);
  await user.dblClick(button("다른 추천 받기"));
  expect(screen.getByRole("status")).toHaveTextContent("고르고 있어요");
  finish(ok(["d", "e", "f"]));
  expect(await screen.findByText("작품 d")).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).feedback).toEqual([{ id: "a", kind: "like" }]);
  expect(loadTaste().recommended).toEqual(["a", "b", "c", "d", "e", "f"]);
});
test("서버가 막혀도 겹치지 않는 새 추천 3편이 나온다", async () => {
  const user = userEvent.setup();
  saveTaste(saved());
  fetchMock.mockResolvedValue(new Response("", { status: 429 }));
  render(<App catalog={catalog} />);
  await user.click(button("다른 추천 받기"));
  await vi.waitFor(() => expect(loadTaste().recommended).toHaveLength(6));
  expect(screen.getAllByRole("article")).toHaveLength(3);
  expect(screen.queryByText("작품 a")).toBeNull();
});
test("목록에서 사라진 작품만 빠진다", () => {
  saveTaste(saved({ last: ["gone", "a", "b"].map((id) => ({ id, reason: "이유" })) }));
  render(<App catalog={catalog} />);
  expect(screen.getAllByRole("article")).toHaveLength(2);
  expect(screen.queryByText(/거의 다 추천했어요/)).toBeNull();
});
test.each([[["d"], 1], [[], 3]])("남은 작품이 적으면 받은 만큼(없으면 지난 추천을) 보여주고 다시 보기를 권한다 %j", async (ids, shown) => {
  const user = userEvent.setup();
  saveTaste(saved());
  fetchMock.mockResolvedValue(ok(ids));
  render(<App catalog={catalog} />);
  await user.click(button("다른 추천 받기"));
  expect(await screen.findByText(/등록된 작품을 거의 다 추천했어요/)).toBeInTheDocument();
  expect(screen.queryAllByRole("article")).toHaveLength(shown);
  expect(button("추천했던 작품 다시 보기")).toBeInTheDocument();
});
test("추천했던 작품 다시 보기는 이력만 비우고 피드백과 본 작품은 계속 뺀다", async () => {
  const user = userEvent.setup();
  const everything = catalog.map((w) => w.id);
  saveTaste(saved({ recommended: everything, feedback: [{ id: "a", kind: "dislike" }], seen: ["b"] }));
  fetchMock.mockRejectedValue(new TypeError("network"));
  render(<App catalog={catalog} />);
  await user.click(button("다른 추천 받기"));
  await user.click(await screen.findByRole("button", { name: "추천했던 작품 다시 보기" }));
  await vi.waitFor(() => expect(loadTaste().recommended).toHaveLength(3));
  expect(loadTaste()).toMatchObject({ feedback: [{ id: "a", kind: "dislike" }], seen: ["b"] });
  expect(loadTaste().recommended).not.toContain("a");
  expect(loadTaste().recommended).not.toContain("b");
});
test("검색창에서 Enter를 누르면 입력한 제목이 추가된다", async () => {
  const user = userEvent.setup();
  render(<App catalog={catalog} />);
  await toLiked(user);
  const box = screen.getByRole("searchbox");
  await user.type(box, "달빛아래{Enter}");
  await user.type(box, "없는 작품{Enter}");
  await user.type(box, "{Enter}");
  expect(loadTaste()).toMatchObject({ liked: ["moon"], unknownTitles: ["없는 작품"] });
});
test("캡처를 읽는 동안에는 다음으로 넘어갈 수 없다", async () => {
  const user = userEvent.setup();
  vi.spyOn(await import("@/lib/capture/shrink"), "shrinkToJpeg").mockResolvedValue(new Blob(["x"]));
  let finish = (_: Response) => {};
  fetchMock.mockReturnValue(new Promise<Response>((r) => (finish = r)));
  render(<App catalog={catalog} />);
  await toLiked(user);
  await user.upload(screen.getByLabelText("캡처 올리기"), new File(["x"], "a.png", { type: "image/png" }));
  expect(button("건너뛰기")).toBeDisabled();
  expect(button("이전")).toBeDisabled();
  finish(Response.json({ titles: [] }));
  await vi.waitFor(() => expect(button("건너뛰기")).toBeEnabled());
});
test("처음부터 다시는 한 번 더 확인하고 모두 지운다", async () => {
  const user = userEvent.setup();
  saveTaste(saved());
  render(<App catalog={catalog} />);
  await user.click(button("처음부터 다시"));
  await user.click(button("취소"));
  expect(loadTaste().last).toHaveLength(3);
  await user.click(button("처음부터 다시"));
  await user.click(button("모두 지우기"));
  expect(loadTaste()).toEqual(EMPTY_TASTE);
  expect(button("그림체 예시 1")).toHaveAttribute("aria-pressed", "false");
});
test("저장할 수 없으면 알리고 계속 진행한다", async () => {
  const user = userEvent.setup();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
  render(<App catalog={catalog} />);
  await user.click(button("그림체 예시 1"));
  expect(screen.getByText("이 브라우저에서는 취향이 저장되지 않아요")).toBeInTheDocument();
  await user.click(button("다음"));
  expect(button("로맨스")).toBeInTheDocument();
});
test("캡처에서 고른 결과가 취향에 반영된다", async () => {
  const user = userEvent.setup();
  vi.spyOn(await import("@/lib/capture/shrink"), "shrinkToJpeg").mockResolvedValue(new Blob(["x"]));
  fetchMock.mockResolvedValue(Response.json({ titles: ["달빛 아래", "햇빛 아래", "잘못된 글자"] }));
  render(<App catalog={catalog} />);
  await toLiked(user);
  await user.upload(screen.getByLabelText("캡처 올리기"), new File(["x"], "a.png", { type: "image/png" }));
  const row = async (name: string) => within(await screen.findByRole("group", { name }));
  await user.click((await row("햇빛 아래")).getByRole("radio", { name: "재미없었어요" }));
  await user.click((await row("잘못된 글자")).getByRole("radio", { name: "잘못 읽었어요" }));
  await user.click(button("확인"));
  expect(loadTaste()).toMatchObject({ liked: ["moon"], seen: ["sun"], unknownTitles: [] });
});
