import Image from "next/image";
import { STYLES, type StyleId } from "@/lib/catalog/schema";
import type { StepProps } from "./App";
import { StepHeading } from "./StepHeading";
import css from "./ui.module.css";

export const EXAMPLE_NOTICE = "그림체 예시이며 실제 작품 그림이 아닙니다";

export function StyleStep({ taste, onChange, onNext }: StepProps) {
  const toggle = (id: StyleId) =>
    onChange({
      ...taste,
      styles: taste.styles.includes(id) ? taste.styles.filter((s) => s !== id) : [...taste.styles, id],
    });
  return (
    <>
      <StepHeading>끌리는 그림을 골라 주세요</StepHeading>
      <p className={css.lead}>여러 장 골라도 좋아요.</p>
      <div className={css.styleGrid}>
        {STYLES.map((s, i) => (
          <button
            key={s.id} type="button" className={css.styleButton} aria-label={`그림체 예시 ${i + 1}`}
            aria-pressed={taste.styles.includes(s.id)} onClick={() => toggle(s.id)}
          >
            <Image src={`/styles/${s.id}.webp`} alt="" width={768} height={1024} sizes="(max-width: 640px) 50vw, 200px" priority={i < 4} />
          </button>
        ))}
      </div>
      <p className={css.note}>{EXAMPLE_NOTICE}</p>
      <div className={css.bar}>
        <button type="button" className={css.primary} disabled={!taste.styles.length} onClick={onNext}>다음</button>
      </div>
    </>
  );
}
