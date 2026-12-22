// 브라우저와 서버가 함께 쓴다. 서버 전용 모듈을 가져오지 않는다.
import { findByTitle } from "@/lib/catalog/match";
import type { PublicWebtoon } from "@/lib/catalog/schema";
import { CANDIDATE_COUNT, RECOMMEND_COUNT } from "@/lib/config";
import type { Feedback, Recommendation, RecommendRequest } from "@/lib/taste/schema";

const STYLE_SHARE = 5;
const GENRE_SHARE = 3;
const STORY_SHARE = 2;

type Weights = Map<string, number>;

const styleTags = (w: PublicWebtoon) => w.styles.map((s) => `style:${s}`);
const genreTags = (w: PublicWebtoon) => w.genres.map((g) => `genre:${g}`);
const storyTags = (w: PublicWebtoon) => [...w.moods.map((m) => `mood:${m}`), `pace:${w.pace}`];

function feedbackEffect(f: Feedback, w: PublicWebtoon): { tags: string[]; delta: number } {
  const all = [...styleTags(w), ...genreTags(w), ...storyTags(w)];
  if (f.kind === "like") return { tags: all, delta: 0.5 };
  if (f.reason === "style") return { tags: styleTags(w), delta: -0.5 };
  if (f.reason === "story") return { tags: [...genreTags(w), ...storyTags(w)], delta: -0.5 };
  return { tags: all, delta: -0.2 };
}

function buildWeights(req: RecommendRequest, catalog: PublicWebtoon[]): Weights {
  const byId = new Map(catalog.map((w) => [w.id, w]));
  const weights: Weights = new Map();
  const add = (tag: string, delta: number) => weights.set(tag, (weights.get(tag) ?? 0) + delta);

  for (const s of req.styles) weights.set(`style:${s}`, 1);
  for (const g of req.genres) weights.set(`genre:${g}`, 1);

  const liked = req.liked.flatMap((id) => byId.get(id) ?? []);
  for (const w of liked) for (const tag of storyTags(w)) add(tag, 1 / liked.length);

  for (const f of req.feedback) {
    const w = byId.get(f.id);
    if (!w) continue;
    const { tags, delta } = feedbackEffect(f, w);
    for (const tag of tags) add(tag, delta);
  }
  return weights;
}

function average(tags: string[], weights: Weights): number {
  if (tags.length === 0) return 0;
  const sum = tags.reduce((acc, t) => acc + Math.min(2, Math.max(-1, weights.get(t) ?? 0)), 0);
  return sum / tags.length;
}

export function rankCandidates(req: RecommendRequest, catalog: PublicWebtoon[]): PublicWebtoon[] {
  const excluded = new Set([
    ...req.liked, ...req.seen, ...req.recommended, ...req.feedback.map((f) => f.id),
    ...[...req.unknownTitles, ...req.skippedTitles].flatMap((t) => findByTitle(t, catalog)),
  ]);
  const weights = buildWeights(req, catalog);
  return catalog
    .filter((w) => !excluded.has(w.id) && w.ageRating !== "19")
    .map((w) => ({
      w,
      score:
        STYLE_SHARE * average(styleTags(w), weights) +
        GENRE_SHARE * average(genreTags(w), weights) +
        STORY_SHARE * average(storyTags(w), weights),
    }))
    .sort((a, b) => b.score - a.score || (a.w.id < b.w.id ? -1 : 1))
    .slice(0, CANDIDATE_COUNT)
    .map(({ w }) => w);
}

export function defaultReason(w: PublicWebtoon, req: RecommendRequest): string {
  const styleMatch = w.styles.some((s) => req.styles.includes(s));
  const genres = w.genres.filter((g) => req.genres.includes(g)).join(", ");
  if (styleMatch && genres) return `고르신 그림체와 비슷하고, 좋아하는 장르인 ${genres} 작품이에요.`;
  if (styleMatch) return "고르신 그림체와 비슷한 작품이에요.";
  if (genres) return `좋아하는 장르인 ${genres} 작품이에요.`;
  return `${w.genres.join(", ")} 장르의 ${[...w.moods, "새로운"][0]} 작품이에요.`;
}

export function pickByScore(req: RecommendRequest, catalog: PublicWebtoon[]): Recommendation[] {
  return rankCandidates(req, catalog)
    .slice(0, RECOMMEND_COUNT)
    .map((w) => ({ id: w.id, reason: defaultReason(w, req) }));
}
