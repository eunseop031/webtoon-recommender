// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { PublicWebtoon } from "@/lib/catalog/schema";
import { makePublic } from "@/test/fixtures";
import { RecommendationCard } from "./RecommendationCard";

afterEach(cleanup);
const NOTICE = "그림체 예시이며 실제 작품 그림이 아닙니다";
const show = (over: Partial<PublicWebtoon> = {}) =>
  render(
    <RecommendationCard
      webtoon={makePublic({ title: "달빛 아래", genres: ["로맨스", "SF"], status: "completed", ageRating: "15", ...over })}
      reason="추천하는 이유" onFeedback={() => {}} onSeen={() => {}} seen={false}
    />,
  );

test("작품 정보와 이유, 새 탭으로 여는 1화 링크가 보인다", () => {
  show();
  const text = screen.getByRole("article").textContent;
  for (const t of ["달빛 아래", "글작가", "그림작가", "로맨스", "SF", "완결", "네이버웹툰", "15세", "추천하는 이유"]) {
    expect(text).toContain(t);
  }
  const link = screen.getByRole("link", { name: /1화 보러 가기/ });
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
  expect(link).toHaveAttribute("href", makePublic().episode1Url);
});
test("허락받은 그림이 없으면 예시 그림과 안내가 보인다", () => {
  const { container } = show();
  expect(container.querySelector("img")?.src).toContain("thin-romance");
  expect(screen.getByText(NOTICE)).toBeInTheDocument();
});
test("허락받은 그림이 있으면 실제 그림만 보인다", () => {
  show({ imagePath: "/licensed/moon.webp" });
  expect(screen.getByRole("img", { name: "달빛 아래 표지" })).toBeInTheDocument();
  expect(screen.queryByText(NOTICE)).toBeNull();
});
test("예고편은 있는 작품만, 누른 뒤에야 불러온다", async () => {
  const { container, unmount } = show();
  expect(screen.queryByRole("button", { name: "예고편 보기" })).toBeNull();
  expect(container.querySelector("iframe")).toBeNull();
  unmount();
  const second = show({ trailerUrl: "https://www.youtube.com/watch?v=abcdefghijk" });
  expect(second.container.querySelector("iframe")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "예고편 보기" }));
  expect(second.container.querySelector("iframe")?.src).toContain("https://www.youtube-nocookie.com/embed/abcdefghijk");
});
