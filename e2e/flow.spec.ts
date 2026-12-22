import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true });
const cards = (page: Page) => page.getByRole("article");
const titles = (page: Page) => cards(page).getByRole("heading").allTextContents();

async function noSideScroll(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(extra).toBeLessThanOrEqual(0);
}
async function toLiked(page: Page) {
  await page.goto("/");
  await noSideScroll(page);
  await button(page, "그림체 예시 1").click();
  await button(page, "그림체 예시 4").click();
  await button(page, "다음").click();
  await noSideScroll(page);
  await button(page, "로맨스").click();
  await button(page, "드라마").click();
  await button(page, "다음").click();
  await noSideScroll(page);
}

test("취향 입력부터 피드백, 다음 추천, 재방문까지", async ({ page }) => {
  await toLiked(page);
  await button(page, "건너뛰기").click();
  await expect(cards(page)).toHaveCount(3);
  await noSideScroll(page);
  const first = await titles(page);

  await cards(page).first().getByRole("button", { name: "별로" }).click();
  await cards(page).first().getByRole("button", { name: "그림체" }).click();
  await noSideScroll(page);
  await button(page, "다른 추천 받기").click();
  await expect(cards(page).getByRole("heading").first()).not.toHaveText(first[0]);
  await expect(cards(page)).toHaveCount(3);
  const second = await titles(page);
  expect(second.filter((t) => first.includes(t))).toEqual([]);

  await page.reload();
  await expect(cards(page)).toHaveCount(3);
  expect(await titles(page)).toEqual(second);
});

test("그림체 예시 그림이 모두 열린다", async ({ page }) => {
  await page.goto("/");
  const images = page.locator("button img");
  await expect(images).toHaveCount(12);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  }
});

test("캡처를 줄여 보내고 확인한 뒤 추천받는다", async ({ page }) => {
  let sent: { type?: string; head?: string } = {};
  await page.route("**/api/capture", async (route) => {
    const body = route.request().postDataBuffer();
    sent = { type: route.request().headers()["content-type"], head: body?.subarray(0, 3).toString("hex") };
    await route.fulfill({ json: { titles: ["처음 보는 작품", "잘못 읽은 글자"] } });
  });
  await toLiked(page);
  await page.getByLabel("캡처 올리기").setInputFiles({
    name: "list.png", mimeType: "image/png", buffer: await page.screenshot(),
  });
  await page.getByRole("group", { name: "잘못 읽은 글자" }).getByLabel("잘못 읽었어요").check();
  await noSideScroll(page);
  await button(page, "확인").click();
  await expect(button(page, "처음 보는 작품 빼기")).toBeVisible();
  await expect(button(page, "잘못 읽은 글자 빼기")).toHaveCount(0);
  expect(sent).toEqual({ type: "image/jpeg", head: "ffd8ff" });
  await button(page, "추천 받기").click();
  await expect(cards(page)).toHaveCount(3);
});

test("요청 제한에 걸려도 추천 3편이 나온다", async ({ page }) => {
  await page.route("**/api/recommend", (route) => route.fulfill({ status: 429, body: "" }));
  await toLiked(page);
  await button(page, "건너뛰기").click();
  await expect(cards(page)).toHaveCount(3);
});
