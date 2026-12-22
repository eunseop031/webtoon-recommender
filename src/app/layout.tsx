import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "그림체로 찾는 웹툰 추천",
  description: "끌리는 그림을 고르면 취향에 맞는 웹툰 3편을 추천해 드려요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
