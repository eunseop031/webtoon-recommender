"use client";
import { useState } from "react";
import { matchTitle } from "@/lib/catalog/match";
import type { PublicWebtoon } from "@/lib/catalog/schema";
import css from "./ui.module.css";

const CHOICES = [
  ["liked", "재미있었어요"],
  ["notFun", "재미없었어요"],
  ["wrong", "잘못 읽었어요"],
] as const;
type Choice = (typeof CHOICES)[number][0];

type Props = {
  titles: string[];
  catalog: PublicWebtoon[];
  onDone(liked: string[], notFun: string[]): void;
};

export function CaptureReview({ titles, catalog, onDone }: Props) {
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const choiceOf = (t: string): Choice => choices[t] ?? "liked";
  const nameOf = (t: string) => {
    const id = matchTitle(t, catalog);
    return catalog.find((w) => w.id === id)?.title ?? t;
  };
  return (
    <section className={css.review} aria-label="읽은 제목 확인">
      <h2>이 작품들이 맞나요?</h2>
      {titles.map((t, i) => (
        <fieldset key={t}>
          <legend>{nameOf(t)}</legend>
          <div className={css.choices}>
            {CHOICES.map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio" name={`review-${i}`} checked={choiceOf(t) === value}
                  onChange={() => setChoices((prev) => ({ ...prev, [t]: value }))}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <button
        type="button" className={css.primary}
        onClick={() => onDone(titles.filter((t) => choiceOf(t) === "liked"), titles.filter((t) => choiceOf(t) === "notFun"))}
      >
        확인
      </button>
    </section>
  );
}
