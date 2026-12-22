import { makeWebtoon } from "@/test/fixtures";
import { toPublicCatalog } from "./index";

test("공개 목록은 미확인·성인 작품과 내부 정보를 뺀다", () => {
  const out = toPublicCatalog([
    makeWebtoon({ id: "ok", licensedImage: { path: "/licensed/ok.webp", permission: "메일 2027-01-01" } }),
    makeWebtoon({ id: "draft", verified: false }),
    makeWebtoon({ id: "adult", ageRating: "19" }),
  ]);
  expect(out.map((w) => w.id)).toEqual(["ok"]);
  expect(out[0].imagePath).toBe("/licensed/ok.webp");
  expect(JSON.stringify(out)).not.toContain("메일");
  expect(out[0]).not.toHaveProperty("verified");
  expect(out[0]).not.toHaveProperty("popular");
});
