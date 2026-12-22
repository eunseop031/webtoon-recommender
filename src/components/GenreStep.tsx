import { GENRES, type Genre } from "@/lib/catalog/schema";
import type { StepProps } from "./App";
import { StepHeading } from "./StepHeading";
import css from "./ui.module.css";

export function GenreStep({ taste, onChange, onNext, onBack }: StepProps) {
  const toggle = (g: Genre) =>
    onChange({
      ...taste,
      genres: taste.genres.includes(g) ? taste.genres.filter((x) => x !== g) : [...taste.genres, g],
    });
  return (
    <>
      <StepHeading>좋아하는 장르를 골라 주세요</StepHeading>
      <p className={css.lead}>여러 개 골라도 좋아요.</p>
      <div className={css.chips}>
        {GENRES.map((g) => (
          <button key={g} type="button" className={css.chip} aria-pressed={taste.genres.includes(g)} onClick={() => toggle(g)}>
            {g}
          </button>
        ))}
      </div>
      <div className={css.bar}>
        <button type="button" onClick={onBack}>이전</button>
        <button type="button" className={css.primary} disabled={!taste.genres.length} onClick={onNext}>다음</button>
      </div>
    </>
  );
}
