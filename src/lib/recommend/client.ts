import { z } from "zod";
import type { PublicWebtoon } from "@/lib/catalog/schema";
import { recommendationSchema, type Recommendation, type RecommendRequest, type Taste } from "@/lib/taste/schema";
import { pickByScore } from "./score";

const responseSchema = z.object({ picks: z.array(recommendationSchema) });

// 서버가 실패하거나 요청 제한에 걸려도 브라우저에서 점수로 추천한다.
export async function fetchRecommendations(taste: Taste, catalog: PublicWebtoon[]): Promise<Recommendation[]> {
  const { version: _version, last: _last, ...request } = taste;
  const body: RecommendRequest = request;
  try {
    const res = await fetch("/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) throw new Error(String(res.status));
    return responseSchema.parse(await res.json()).picks;
  } catch {
    return pickByScore(body, catalog);
  }
}
