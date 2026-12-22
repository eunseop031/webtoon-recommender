"use client";
import Image from "next/image";
import { useState } from "react";
import type { PublicWebtoon } from "@/lib/catalog/schema";
import { trailerEmbedUrl } from "@/lib/catalog/trailer";
import type { Feedback } from "@/lib/taste/schema";
import { EXAMPLE_NOTICE } from "./StyleStep";
import css from "./ui.module.css";

const PLATFORM = { naver: "네이버웹툰", "kakao-webtoon": "카카오웹툰", "kakao-page": "카카오페이지" };
const AGE = { all: "전체 이용가", "12": "12세", "15": "15세", "19": "19세" };
const REASONS = [["style", "그림체"], ["story", "스토리"]] as const;

type Props = {
  webtoon: PublicWebtoon;
  reason: string;
  feedback?: Feedback;
  seen: boolean;
  onFeedback(f: Feedback): void;
  onSeen(): void;
};

export function RecommendationCard({ webtoon: w, reason, feedback, seen, onFeedback, onSeen }: Props) {
  const [playing, setPlaying] = useState(false);
  const trailer = trailerEmbedUrl(w.trailerUrl);
  const creators = [...new Set([...w.writers, ...w.artists])].join(", ");
  const facts = [
    creators, w.genres.join(", "), w.status === "completed" ? "완결" : "연재 중", PLATFORM[w.platform], AGE[w.ageRating],
  ];
  return (
    <article className={css.card}>
      <figure>
        <Image
          src={w.imagePath ?? `/styles/${w.styles[0]}.webp`} alt={w.imagePath ? `${w.title} 표지` : ""}
          width={768} height={1024} sizes="(max-width: 640px) 40vw, 240px"
        />
        {!w.imagePath && <figcaption className={css.note}>{EXAMPLE_NOTICE}</figcaption>}
      </figure>
      <div className={css.cardBody}>
        <h2>{w.title}</h2>
        <p className={css.facts}>{facts.join(" · ")}</p>
        <p>{reason}</p>
      </div>
      {playing && trailer && (
        <iframe className={css.trailer} src={trailer} title={`${w.title} 예고편`} allow="autoplay; fullscreen" />
      )}
      <div className={css.actions}>
        {trailer && !playing && <button type="button" onClick={() => setPlaying(true)}>예고편 보기</button>}
        <a className={css.primary} href={w.episode1Url} target="_blank" rel="noopener noreferrer">
          1화 보러 가기
        </a>
      </div>
      <div className={css.feedback}>
        <button type="button" aria-pressed={feedback?.kind === "like"} onClick={() => onFeedback({ id: w.id, kind: "like" })}>
          좋아요
        </button>
        <button type="button" aria-pressed={feedback?.kind === "dislike"} onClick={() => onFeedback({ id: w.id, kind: "dislike" })}>
          별로
        </button>
        <button type="button" aria-pressed={seen} onClick={onSeen}>이미 봤어요</button>
      </div>
      {feedback?.kind === "dislike" && (
        <div className={css.why} role="group" aria-label="별로인 이유">
          <span>어떤 점이 별로였나요? (선택)</span>
          {REASONS.map(([value, label]) => (
            <button
              key={value} type="button" aria-pressed={feedback.reason === value}
              onClick={() => onFeedback({ id: w.id, kind: "dislike", reason: value })}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
