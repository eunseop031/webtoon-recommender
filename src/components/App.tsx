"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import type { PublicWebtoon } from "@/lib/catalog/schema";
import { RECOMMEND_COUNT } from "@/lib/config";
import { fetchRecommendations } from "@/lib/recommend/client";
import { EMPTY_TASTE, type Taste } from "@/lib/taste/schema";
import { applyResult, clearTaste, loadTaste, saveTaste } from "@/lib/taste/store";
import { GenreStep } from "./GenreStep";
import { LikedStep } from "./LikedStep";
import { ResultView } from "./ResultView";
import { StyleStep } from "./StyleStep";
import css from "./ui.module.css";

export type StepProps = {
  taste: Taste;
  onChange(t: Taste): void;
  onNext(): void;
  onBack?(): void;
};
type Step = "style" | "genre" | "liked" | "result";

const noSubscribe = () => () => {};

// 저장된 취향은 브라우저에만 있으므로 화면이 뜬 뒤에 읽는다.
export function App({ catalog }: { catalog: PublicWebtoon[] }) {
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  return <main className={css.page}>{ready && <Flow catalog={catalog} />}</main>;
}

function Flow({ catalog }: { catalog: PublicWebtoon[] }) {
  const [taste, setTaste] = useState(loadTaste);
  const [step, setStep] = useState<Step>(() => (taste.last.length ? "result" : "style"));
  const [loading, setLoading] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const requesting = useRef(false);

  const change = (next: Taste) => {
    setTaste(next);
    setSaveFailed(!saveTaste(next));
  };
  const request = async (from: Taste) => {
    if (requesting.current) return;
    requesting.current = true;
    setStep("result");
    setLoading(true);
    // 기다리는 동안에는 취향을 바꾸는 버튼이 화면에 없다.
    const picks = await fetchRecommendations(from, catalog);
    change(applyResult(from, picks));
    setExhausted(picks.length < RECOMMEND_COUNT);
    setLoading(false);
    requesting.current = false;
  };
  const reset = () => {
    clearTaste();
    setExhausted(false);
    setTaste(EMPTY_TASTE);
    setStep("style");
  };

  const common = { taste, onChange: change };
  return (
    <>
      {saveFailed && <p className={css.notice} role="status">이 브라우저에서는 취향이 저장되지 않아요</p>}
      {step === "style" && <StyleStep {...common} onNext={() => setStep("genre")} />}
      {step === "genre" && <GenreStep {...common} onNext={() => setStep("liked")} onBack={() => setStep("style")} />}
      {step === "liked" && <LikedStep {...common} catalog={catalog} onNext={() => request(taste)} onBack={() => setStep("genre")} />}
      {step === "result" && (
        <ResultView
          {...common} catalog={catalog} loading={loading} exhausted={exhausted}
          onMore={() => request(taste)} onReplay={() => request({ ...taste, recommended: [] })}
          onEdit={() => setStep("style")} onReset={reset}
        />
      )}
    </>
  );
}
