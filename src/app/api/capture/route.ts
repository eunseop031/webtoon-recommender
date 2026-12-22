import { readTitles } from "@/lib/capture/read-titles";
import { MAX_CAPTURE_BYTES } from "@/lib/config";

export const maxDuration = 30;

const fail = (status: number, error: string) => Response.json({ error }, { status });

// 이미지는 메모리에서만 다루고 저장하거나 로그에 남기지 않는다.
export async function POST(request: Request) {
  if (request.headers.get("content-type") !== "image/jpeg") return fail(415, "unsupported_type");
  if (Number(request.headers.get("content-length")) > MAX_CAPTURE_BYTES) return fail(413, "too_large");
  const image = Buffer.from(await request.arrayBuffer());
  if (image.length > MAX_CAPTURE_BYTES) return fail(413, "too_large");
  if (!image.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return fail(415, "unsupported_type");
  try {
    return Response.json({ titles: await readTitles(image) });
  } catch (e) {
    console.error("캡처 읽기 실패:", e instanceof Error ? e.name : "unknown");
    return fail(502, "read_failed");
  }
}
