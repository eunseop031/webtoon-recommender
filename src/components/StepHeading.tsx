"use client";
import { useEffect, useRef, type ReactNode } from "react";

// 단계가 바뀌면 화면 맨 위로 가고, 화면 낭독기가 새 제목부터 읽게 한다.
export function StepHeading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, []);
  return <h1 ref={ref} tabIndex={-1}>{children}</h1>;
}
