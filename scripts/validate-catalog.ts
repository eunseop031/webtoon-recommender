import { readFileSync } from "node:fs";
import { catalogSchema } from "../src/lib/catalog/schema";

const raw: unknown = JSON.parse(readFileSync("data/webtoons.json", "utf8"));
const result = catalogSchema.safeParse(raw);

if (result.success) {
  console.log(`작품 ${result.data.length}편 형식 확인 완료`);
} else {
  for (const issue of result.error.issues) {
    const [index, ...field] = issue.path;
    const item = Array.isArray(raw) && typeof index === "number" ? raw[index] : undefined;
    console.error(`${item?.id ?? `${String(index ?? "전체")}번째`} ${field.join(".")}: ${issue.message}`);
  }
  process.exitCode = 1;
}
