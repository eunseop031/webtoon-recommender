"use client";
import { useState } from "react";
import type { PublicWebtoon } from "@/lib/catalog/schema";
import { RECOMMEND_COUNT } from "@/lib/config";
import { rankCandidates } from "@/lib/recommend/score";
import type { Taste } from "@/lib/taste/schema";
import { markSeen, setFeedback } from "@/lib/taste/store";
import { RecommendationCard } from "./RecommendationCard";
import { StepHeading } from "./StepHeading";
import css from "./ui.module.css";

type Props = {
  taste: Taste;
  catalog: PublicWebtoon[];
  loading: boolean;
  exhausted: boolean;
  onChange(t: Taste): void;
  onMore(): void;
  onReplay(): void;
  onEdit(): void;
  onReset(): void;
};

export function ResultView({ taste, catalog, loading, exhausted, onChange, onMore, onReplay, onEdit, onReset }: Props) {
  const [confirming, setConfirming] = useState(false);
  if (loading) {
    return (
      <div className={css.loading} role="status">
        <p>취향에 맞는 작품을 고르고 있어요</p>
      </div>
    );
  }
  const cards = taste.last.flatMap((p) => {
    const webtoon = catalog.find((w) => w.id === p.id);
    return webtoon ? [{ webtoon, reason: p.reason }] : [];
  });
  const runningOut = exhausted || taste.last.length < RECOMMEND_COUNT;
  const canReplay = runningOut && rankCandidates({ ...taste, recommended: [] }, catalog).length > 0;
  return (
    <>
      <StepHeading>이번 추천</StepHeading>
      <p className={css.lead}>1화를 보고 돌아와 알려주시면 다음 추천이 더 잘 맞아요.</p>
      {cards.map(({ webtoon, reason }) => (
        <RecommendationCard
          key={webtoon.id} webtoon={webtoon} reason={reason}
          feedback={taste.feedback.find((f) => f.id === webtoon.id)} seen={taste.seen.includes(webtoon.id)}
          onFeedback={(f) => onChange(setFeedback(taste, f))} onSeen={() => onChange(markSeen(taste, webtoon.id))}
        />
      ))}
      {runningOut && (
        <p className={css.notice}>등록된 작품을 거의 다 추천했어요. 작품이 늘어나면 새 추천을 받을 수 있어요</p>
      )}
      {taste.last.length > 0 && cards.length === 0 && (
        <p className={css.notice}>지난번 추천 작품이 목록에서 빠졌어요. 새 추천을 받아 보세요</p>
      )}
      <div className={css.stack}>
        <button type="button" className={css.primary} onClick={onMore}>다른 추천 받기</button>
        {canReplay && <button type="button" onClick={onReplay}>추천했던 작품 다시 보기</button>}
        <button type="button" onClick={onEdit}>취향 수정</button>
        {confirming ? (
          <div className={css.confirm} role="group" aria-label="초기화 확인">
            <p>취향과 추천 기록을 모두 지울까요?</p>
            <button type="button" onClick={onReset}>모두 지우기</button>
            <button type="button" onClick={() => setConfirming(false)}>취소</button>
          </div>
        ) : (
          <button type="button" className={css.quiet} onClick={() => setConfirming(true)}>처음부터 다시</button>
        )}
      </div>
    </>
  );
}
