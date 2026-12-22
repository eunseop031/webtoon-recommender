import { readTitles } from "@/lib/capture/read-titles";
import { MAX_CAPTURE_BYTES } from "@/lib/config";
import { POST } from "./route";

vi.mock("@/lib/capture/read-titles", () => ({ readTitles: vi.fn() }));

function jpeg(size = 100) {
  const b = new Uint8Array(size);
  b.set([0xff, 0xd8, 0xff]);
  return b;
}
const post = (body: Uint8Array<ArrayBuffer>, type = "image/jpeg") =>
  POST(new Request("http://x/api/capture", { method: "POST", body, headers: { "Content-Type": type } }));

beforeEach(() => {
  vi.mocked(readTitles).mockReset();
});

test("JPEG가 아니면 415", async () => {
  expect((await post(jpeg(), "image/png")).status).toBe(415);
  expect((await post(new Uint8Array(100))).status).toBe(415);
  expect(readTitles).not.toHaveBeenCalled();
});
test("4MB를 넘으면 413, 딱 4MB는 받는다", async () => {
  vi.mocked(readTitles).mockResolvedValue([]);
  expect((await post(jpeg(MAX_CAPTURE_BYTES + 1))).status).toBe(413);
  expect(readTitles).not.toHaveBeenCalled();
  expect((await post(jpeg(MAX_CAPTURE_BYTES))).status).toBe(200);
});
test("읽은 제목을 돌려준다", async () => {
  vi.mocked(readTitles).mockResolvedValue(["달빛"]);
  const res = await post(jpeg());
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ titles: ["달빛"] });
});
test("실패하면 502이고 내용은 로그에 남기지 않는다", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(readTitles).mockRejectedValue(new Error("비밀 제목"));
  const res = await post(jpeg());
  expect(res.status).toBe(502);
  expect(await res.json()).toEqual({ error: "read_failed" });
  expect(JSON.stringify(log.mock.calls)).not.toContain("비밀 제목");
  log.mockRestore();
});
