import { MAX_CAPTURE_BYTES } from "@/lib/config";

const MAX_EDGE = 2000;
const MAX_RATIO = 4; // 이보다 긴 캡처는 줄이면 글자를 읽을 수 없다

export class TooLongError extends Error {
  name = "TooLongError";
}

export function fitSize(w: number, h: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_EDGE / Math.max(w, h));
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

export async function shrinkToJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.height > bitmap.width * MAX_RATIO) throw new TooLongError();
    const canvas = document.createElement("canvas");
    Object.assign(canvas, fitSize(bitmap.width, bitmap.height));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("이미지를 줄일 수 없습니다");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    if (!blob || blob.size > MAX_CAPTURE_BYTES) throw new Error("이미지를 줄일 수 없습니다");
    return blob;
  } finally {
    bitmap.close();
  }
}
