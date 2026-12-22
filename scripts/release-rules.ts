import { STYLES, type Webtoon } from "../src/lib/catalog/schema";

export function checkRelease(
  all: Webtoon[],
  target: number,
  minPerStyle: number,
  styleFiles: string[],
): string[] {
  const usable = all.filter((w) => w.verified && w.ageRating !== "19");
  const problems: string[] = [];
  if (usable.length < target) problems.push(`확인된 작품이 부족합니다: ${usable.length} / ${target}`);
  for (const style of STYLES) {
    const count = usable.filter((w) => w.styles.includes(style.id)).length;
    if (count < minPerStyle) problems.push(`그림체 편수가 부족합니다: ${style.label} ${count} / ${minPerStyle}`);
    if (!styleFiles.includes(`${style.id}.webp`)) problems.push(`예시 그림이 없습니다: ${style.id}.webp`);
  }
  const popular = usable.filter((w) => w.popular).length / (usable.length || 1);
  if (popular < 0.4 || popular > 0.6) {
    problems.push(`인기작 비율이 40~60%가 아닙니다: ${Math.round(popular * 100)}%`);
  }
  return problems;
}
