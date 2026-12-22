import { catalogSchema, type Webtoon } from "../../src/lib/catalog/schema";

export function applyEdit(all: Webtoon[], id: string, patch: Partial<Webtoon>): Webtoon[] {
  if (!all.some((w) => w.id === id)) throw new Error(`없는 작품입니다: ${id}`);
  if (patch.id !== undefined && patch.id !== id) throw new Error("id는 바꿀 수 없습니다");
  const result = catalogSchema.safeParse(all.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  if (!result.success) {
    throw new Error(result.error.issues.map((i) => `${i.path.slice(1).join(".")}: ${i.message}`).join("\n"));
  }
  return result.data;
}
