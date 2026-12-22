import { fitSize, shrinkToJpeg, TooLongError } from "./shrink";

afterEach(() => vi.unstubAllGlobals());

test("긴 변을 2000 이하로 줄이고 확대하지 않는다", () => {
  expect(fitSize(1080, 2340)).toEqual({ width: 923, height: 2000 });
  expect(fitSize(3000, 1500)).toEqual({ width: 2000, height: 1000 });
  expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 });
});
test("세로가 가로의 4배를 넘으면 거부한다", async () => {
  vi.stubGlobal("createImageBitmap", async () => ({ width: 1000, height: 4001, close() {} }));
  await expect(shrinkToJpeg(new File([], "a.png"))).rejects.toBeInstanceOf(TooLongError);
});
test("열 수 없는 파일은 실패한다", async () => {
  vi.stubGlobal("createImageBitmap", async () => { throw new Error("decode"); });
  await expect(shrinkToJpeg(new File(["글"], "a.txt"))).rejects.toThrow("decode");
});
