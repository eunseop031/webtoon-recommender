// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { shrinkToJpeg, TooLongError } from "@/lib/capture/shrink";
import { CaptureUpload } from "./CaptureUpload";

vi.mock("@/lib/capture/shrink", async (original) => ({
  ...(await original<typeof import("@/lib/capture/shrink")>()),
  shrinkToJpeg: vi.fn(),
}));

const fetchMock = vi.fn();
const files = (n: number) => Array.from({ length: n }, (_, i) => new File(["x"], `${i}.png`, { type: "image/png" }));
const titles = (...t: string[]) => Response.json({ titles: t });
const FAIL = "제목을 읽지 못했어요. 제목으로 검색해 주세요";
let onTitles: ReturnType<typeof vi.fn<(t: string[]) => void>>;
let onFail: ReturnType<typeof vi.fn<() => void>>;

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.mocked(shrinkToJpeg).mockReset().mockResolvedValue(new Blob(["jpeg"]));
  onTitles = vi.fn<(t: string[]) => void>();
  onFail = vi.fn<() => void>();
  render(<CaptureUpload onTitles={onTitles} onFail={onFail} onBusy={() => {}} />);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const upload = (n: number) => userEvent.upload(screen.getByLabelText("캡처 올리기"), files(n));

test("올리기 전에 외부 전송을 알린다", () => {
  expect(screen.getByText(
    "캡처는 제목을 읽기 위해 외부 AI 서비스(Claude)로 전송되며, 이 사이트에는 저장되지 않아요",
  )).toBeInTheDocument();
});
test("4장이면 보내지 않고 안내한다", async () => {
  await upload(4);
  expect(screen.getByText("한 번에 3장까지 올릴 수 있어요")).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});
test("한 장씩 차례로 보내고 제목을 합친다", async () => {
  let active = 0;
  let max = 0;
  const replies = [titles("가", "나"), titles("나"), titles("다")];
  fetchMock.mockImplementation(async () => {
    max = Math.max(max, ++active);
    await new Promise((r) => setTimeout(r, 5));
    active--;
    return replies.shift();
  });
  await upload(3);
  await waitFor(() => expect(onTitles).toHaveBeenCalledWith(["가", "나", "다"]));
  expect(max).toBe(1);
  expect(fetchMock.mock.calls[0][1].headers).toEqual({ "Content-Type": "image/jpeg" });
});
test("한 장만 열 수 없으면 나머지 결과를 쓴다", async () => {
  vi.mocked(shrinkToJpeg).mockResolvedValueOnce(new Blob()).mockRejectedValueOnce(new Error("decode"));
  fetchMock.mockImplementation(async () => titles("가"));
  await upload(3);
  await waitFor(() => expect(onTitles).toHaveBeenCalledWith(["가"]));
  expect(screen.getByText("2번째 이미지는 읽지 못했어요")).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(onFail).not.toHaveBeenCalled();
});
test.each([
  ["429", async () => new Response("", { status: 429 })],
  ["502", async () => new Response("", { status: 502 })],
  ["네트워크 오류", async () => { throw new TypeError("network"); }],
  ["제목 0개", async () => titles()],
])("%s이면 제목 검색으로 안내한다", async (_name, reply) => {
  fetchMock.mockImplementation(reply);
  await upload(1);
  expect(await screen.findByText(FAIL)).toBeInTheDocument();
  expect(onFail).toHaveBeenCalledTimes(1);
  expect(onTitles).not.toHaveBeenCalled();
});
test("너무 긴 캡처는 나눠 찍도록 안내한다", async () => {
  vi.mocked(shrinkToJpeg).mockRejectedValue(new TooLongError());
  await upload(1);
  expect(await screen.findByText("너무 긴 캡처예요. 화면 한 장씩 캡처해 주세요")).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});
