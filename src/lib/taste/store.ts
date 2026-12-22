import { matchTitle, normalizeTitle } from "@/lib/catalog/match";
import type { PublicWebtoon } from "@/lib/catalog/schema";
import { MAX_UNKNOWN_TITLES } from "@/lib/config";
import {
  EMPTY_TASTE, MAX_TITLE_LENGTH, tasteSchema, type Feedback, type Recommendation, type Taste,
} from "./schema";

export const STORAGE_KEY = "webtoon-taste:v1";

export function loadTaste(): Taste {
  try {
    const result = tasteSchema.safeParse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"));
    return result.success ? result.data : EMPTY_TASTE;
  } catch {
    return EMPTY_TASTE;
  }
}

export function saveTaste(t: Taste): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
    return true;
  } catch {
    return false;
  }
}

export function clearTaste(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 저장소가 막혀 있으면 지울 것도 없다.
  }
}

const without = (items: string[], item: string) => items.filter((i) => i !== item);
const withItem = (items: string[], item: string) => (items.includes(item) ? items : [...items, item]);

export function addLiked(t: Taste, title: string, catalog: PublicWebtoon[]): Taste {
  const id = matchTitle(title, catalog);
  if (id) return { ...t, liked: withItem(t.liked, id).slice(-100) };
  const name = title.trim().slice(0, MAX_TITLE_LENGTH);
  const key = normalizeTitle(name);
  if (!key || t.unknownTitles.some((u) => normalizeTitle(u) === key)) return t;
  return { ...t, unknownTitles: [...t.unknownTitles, name].slice(-MAX_UNKNOWN_TITLES) };
}

export function removeLiked(t: Taste, idOrTitle: string): Taste {
  return { ...t, liked: without(t.liked, idOrTitle), unknownTitles: without(t.unknownTitles, idOrTitle) };
}

export function addNotFun(t: Taste, title: string, catalog: PublicWebtoon[]): Taste {
  const id = matchTitle(title, catalog);
  return id ? { ...t, liked: without(t.liked, id), seen: withItem(t.seen, id) } : t;
}

export function setFeedback(t: Taste, f: Feedback): Taste {
  return { ...t, seen: without(t.seen, f.id), feedback: [...t.feedback.filter((x) => x.id !== f.id), f] };
}

export function markSeen(t: Taste, id: string): Taste {
  return { ...t, seen: withItem(t.seen, id), feedback: t.feedback.filter((f) => f.id !== id) };
}

export function applyResult(t: Taste, picks: Recommendation[]): Taste {
  return { ...t, last: picks, recommended: picks.reduce((acc, p) => withItem(acc, p.id), t.recommended) };
}
