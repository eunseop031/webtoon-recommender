import { GENRES, STYLES, type Webtoon } from "../src/lib/catalog/schema";

export function checkRelease(
  all: Webtoon[],
  target: number,
  minPerTag: number, // 그림체와 장르마다 필요한 최소 편수
  styleFiles: string[],
): string[] {
  const usable = all.filter((w) => w.verified && w.ageRating !== "19");
  const problems: string[] = [];
  if (usable.length < target) problems.push(`확인된 작품이 부족합니다: ${usable.length} / ${target}`);
  for (const style of STYLES) {
    const count = usable.filter((w) => w.styles.includes(style.id)).length;
    if (count < minPerTag) problems.push(`그림체 편수가 부족합니다: ${style.label} ${count} / ${minPerTag}`);
    if (!styleFiles.includes(`${style.id}.webp`)) problems.push(`예시 그림이 없습니다: ${style.id}.webp`);
  }
  for (const genre of GENRES) {
    const count = usable.filter((w) => w.genres.includes(genre)).length;
    if (count < minPerTag) problems.push(`장르 편수가 부족합니다: ${genre} ${count} / ${minPerTag}`);
  }
  const popular = usable.filter((w) => w.popular).length / (usable.length || 1);
  if (popular < 0.4 || popular > 0.6) {
    problems.push(`인기작 비율이 40~60%가 아닙니다: ${Math.round(popular * 100)}%`);
  }
  return problems;
}
