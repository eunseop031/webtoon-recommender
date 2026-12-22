"use client";
import { useState, type ChangeEvent } from "react";
import { z } from "zod";
import { shrinkToJpeg, TooLongError } from "@/lib/capture/shrink";
import { MAX_CAPTURES } from "@/lib/config";
import css from "./ui.module.css";

const responseSchema = z.object({ titles: z.array(z.string()) });

async function readCapture(file: File): Promise<string[]> {
  const body = await shrinkToJpeg(file);
  const res = await fetch("/api/capture", {
    method: "POST",
    headers: { "Content-Type": "image/jpeg" },
    body,
    signal: AbortSignal.timeout(35_000),
  });
  if (!res.ok) throw new Error(String(res.status));
  return responseSchema.parse(await res.json()).titles;
}

type Props = { onTitles(titles: string[]): void; onFail(): void; onBusy(busy: boolean): void };

export function CaptureUpload({ onTitles, onFail, onBusy }: Props) {
  const [progress, setProgress] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = ""; // 같은 파일을 다시 고를 수 있게
    if (files.length === 0) return;
    if (files.length > MAX_CAPTURES) {
      setErrors([`한 번에 ${MAX_CAPTURES}장까지 올릴 수 있어요`]);
      return;
    }
    setErrors([]);
    onBusy(true);
    const titles = new Set<string>();
    const problems: string[] = [];
    let tooLong = false;
    for (const [i, file] of files.entries()) {
      setProgress(`제목을 읽고 있어요 (${i + 1}/${files.length})`);
      try {
        for (const t of await readCapture(file)) titles.add(t);
      } catch (error) {
        if (error instanceof TooLongError) tooLong = true;
        else problems.push(`${i + 1}번째 이미지는 읽지 못했어요`);
      }
    }
    setProgress("");
    onBusy(false);
    const long = tooLong ? ["너무 긴 캡처예요. 화면 한 장씩 캡처해 주세요"] : [];
    if (titles.size > 0) {
      setErrors([...long, ...problems]);
      onTitles([...titles]);
    } else {
      setErrors(long.length ? long : ["제목을 읽지 못했어요. 제목으로 검색해 주세요"]);
      onFail();
    }
  };

  return (
    <section className={css.capture}>
      <h2>목록 화면 캡처로 한 번에 추가</h2>
      <p className={css.note}>캡처는 제목을 읽기 위해 외부 AI 서비스(Claude)로 전송되며, 이 사이트에는 저장되지 않아요</p>
      <label className={css.fileButton} data-busy={progress !== ""}>
        캡처 올리기
        <input type="file" accept="image/*" multiple disabled={progress !== ""} onChange={upload} />
      </label>
      <p role="status">{progress}</p>
      <div role="alert">{errors.map((m) => <p key={m} className={css.error}>{m}</p>)}</div>
    </section>
  );
}
