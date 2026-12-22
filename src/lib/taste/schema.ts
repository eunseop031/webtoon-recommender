import { z } from "zod";
import { genreSchema, styleIdSchema } from "@/lib/catalog/schema";
import { MAX_SKIPPED_TITLES, MAX_UNKNOWN_TITLES } from "@/lib/config";

const id = z.string().min(1).max(100);
export const MAX_TITLE_LENGTH = 60;

const feedbackSchema = z.object({
  id,
  kind: z.enum(["like", "dislike"]),
  reason: z.enum(["style", "story"]).optional(),
});

export const recommendationSchema = z.object({ id: z.string(), reason: z.string() });

const titles = (max: number) => z.array(z.string().min(1).max(MAX_TITLE_LENGTH)).max(max);
const noRepeat = (items: string[]) => new Set(items).size === items.length;

const base = z.object({
  styles: z.array(styleIdSchema).max(12),
  genres: z.array(genreSchema).max(14),
  liked: z.array(id).max(100).refine(noRepeat),
  unknownTitles: titles(MAX_UNKNOWN_TITLES), // 재미있게 봤지만 목록에 없는 작품
  skippedTitles: titles(MAX_SKIPPED_TITLES), // 재미없었고 목록에 없는 작품
  seen: z.array(id).max(1000),
  feedback: z.array(feedbackSchema).max(1000).refine((all) => noRepeat(all.map((f) => f.id))),
  recommended: z.array(id).max(1000),
});

export const recommendRequestSchema = base.extend({
  styles: base.shape.styles.min(1),
  genres: base.shape.genres.min(1),
});

export const tasteSchema = base.extend({
  version: z.literal(1),
  last: z.array(recommendationSchema),
});

export type Feedback = z.infer<typeof feedbackSchema>;
export type Recommendation = z.infer<typeof recommendationSchema>;
export type RecommendRequest = z.infer<typeof recommendRequestSchema>;
export type Taste = z.infer<typeof tasteSchema>;

export const EMPTY_TASTE: Taste = {
  version: 1,
  styles: [],
  genres: [],
  liked: [],
  unknownTitles: [],
  skippedTitles: [],
  seen: [],
  feedback: [],
  recommended: [],
  last: [],
};
