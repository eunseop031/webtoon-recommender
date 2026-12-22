import { readdirSync, readFileSync } from "node:fs";
import { catalogSchema } from "../src/lib/catalog/schema";
import { checkRelease } from "./release-rules";

const [target, minPerStyle] = process.argv.slice(2).map(Number);
if (!target || !minPerStyle) {
  console.error("사용법: npm run check:release -- <목표 편수> <그림체별 최소 편수>");
  process.exit(2);
}
const catalog = catalogSchema.parse(JSON.parse(readFileSync("data/webtoons.json", "utf8")));
const problems = checkRelease(catalog, target, minPerStyle, readdirSync("public/styles"));
for (const p of problems) console.error(p);
console.log(problems.length ? `문제 ${problems.length}개` : "공개 조건을 만족합니다");
process.exitCode = problems.length ? 1 : 0;
