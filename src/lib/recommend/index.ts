import "server-only";
import type { PublicWebtoon } from "@/lib/catalog/schema";
import type { Recommendation, RecommendRequest } from "@/lib/taste/schema";
import { pickWithAI } from "./ai";
import { pickByScore, rankCandidates } from "./score";

export type RecommendResult = { picks: Recommendation[]; source: "ai" | "score" };

export async function recommend(
  req: RecommendRequest,
  catalog: PublicWebtoon[],
  picker: typeof pickWithAI = pickWithAI,
): Promise<RecommendResult> {
  const candidates = rankCandidates(req, catalog);
  if (candidates.length === 0) return { picks: [], source: "score" };
  try {
    return { picks: await picker(req, candidates, catalog), source: "ai" };
  } catch (e) {
    // 오류 내용에는 사용자가 적은 제목이 섞일 수 있어 종류만 남긴다.
    console.error("AI 추천 실패, 점수로 추천:", e instanceof Error ? e.name : "unknown");
    return { picks: pickByScore(req, catalog), source: "score" };
  }
}
