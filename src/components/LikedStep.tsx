"use client";
import { useRef, useState, type FormEvent } from "react";
import { matchTitle, searchTitles } from "@/lib/catalog/match";
import type { PublicWebtoon } from "@/lib/catalog/schema";
import { addLiked, addNotFun, removeLiked } from "@/lib/taste/store";
import type { StepProps } from "./App";
import { CaptureReview } from "./CaptureReview";
import { CaptureUpload } from "./CaptureUpload";
import { StepHeading } from "./StepHeading";
import css from "./ui.module.css";

export function LikedStep({ taste, catalog, onChange, onNext, onBack }: StepProps & { catalog: PublicWebtoon[] }) {
  const [query, setQuery] = useState("");
  const [review, setReview] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const results = searchTitles(query, catalog);
  const typed = query.trim();
  const selected = [
    ...taste.liked.flatMap((id) => {
      const w = catalog.find((c) => c.id === id);
      return w ? [{ key: id, name: w.title }] : [];
    }),
    ...taste.unknownTitles.map((t) => ({ key: t, name: t })),
  ];

  const add = (title: string) => {
    onChange(addLiked(taste, title, catalog));
    setQuery("");
    searchRef.current?.focus();
  };
  const pick = (w: PublicWebtoon) => {
    onChange({ ...taste, liked: [...taste.liked.filter((id) => id !== w.id), w.id].slice(-100) });
    setQuery("");
    searchRef.current?.focus();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (typed) add(typed);
  };
  const finishReview = (liked: string[], notFun: string[]) => {
    let next = taste;
    for (const t of liked) next = addLiked(next, t, catalog);
    for (const t of notFun) next = addNotFun(next, t, catalog);
    onChange(next);
    setReview([]);
  };

  return (
    <>
      <StepHeading>재미있게 본 웹툰이 있나요?</StepHeading>
      <p className={css.lead}>알려주시면 분위기가 비슷한 작품을 찾아요. 건너뛰어도 괜찮아요.</p>

      <form onSubmit={submit}>
        <label className={css.field}>
          제목으로 찾기
          <input
            ref={searchRef} type="search" enterKeyHint="done" value={query} maxLength={60} autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </form>
      {typed && (
        <ul className={css.results}>
          {results.map((w) => (
            <li key={w.id}>
              <button type="button" aria-label={`${w.title} 추가`} onClick={() => pick(w)}>
                <strong>{w.title}</strong> <span>{[...new Set([...w.writers, ...w.artists])].join(", ")}</span>
              </button>
            </li>
          ))}
          {!matchTitle(typed, catalog) && (
            <li><button type="button" onClick={() => add(typed)}>{`"${typed}" 그대로 추가`}</button></li>
          )}
        </ul>
      )}

      {selected.length > 0 && (
        <ul className={css.chips} aria-label="추가한 작품">
          {selected.map((s) => (
            <li key={s.key}>
              <button type="button" className={css.chip} aria-label={`${s.name} 빼기`} onClick={() => onChange(removeLiked(taste, s.key))}>
                {s.name} <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <CaptureUpload
        onTitles={(titles) => setReview((prev) => [...new Set([...prev, ...titles])])}
        onFail={() => searchRef.current?.focus()}
        onBusy={setReading}
      />
      {review.length > 0 && <CaptureReview titles={review} catalog={catalog} onDone={finishReview} />}

      <div className={css.bar}>
        <button type="button" disabled={reading} onClick={onBack}>이전</button>
        <button type="button" className={css.primary} disabled={reading || review.length > 0} onClick={onNext}>
          {selected.length ? "추천 받기" : "건너뛰기"}
        </button>
      </div>
    </>
  );
}
