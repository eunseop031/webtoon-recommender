import { z } from "zod";

// label은 내부 분류명이다. 화면에는 쓰지 않는다.
export const STYLES = [
  { id: "thin-romance", label: "얇은 선 순정풍" },
  { id: "ornate-rofan", label: "화려한 로맨스판타지풍" },
  { id: "rough-action", label: "거친 액션풍" },
  { id: "clean-shonen", label: "깔끔한 소년만화풍" },
  { id: "realistic-drama", label: "사실적인 극화풍" },
  { id: "dark-eerie", label: "어둡고 음산한 풍" },
  { id: "simple-gag", label: "단순한 개그풍" },
  { id: "round-cute", label: "둥글고 귀여운 풍" },
  { id: "watercolor-pastel", label: "수채화·파스텔풍" },
  { id: "bold-graphic", label: "강한 색과 그래픽풍" },
  { id: "eastern-ink", label: "동양풍·수묵풍" },
  { id: "plain-daily", label: "담백한 일상풍" },
] as const;

export const GENRES = [
  "로맨스", "로맨스판타지", "판타지", "액션", "무협", "드라마", "스릴러",
  "공포", "일상", "개그", "학원", "스포츠", "SF", "역사",
] as const;

export const MOODS = [
  "밝은", "따뜻한", "설레는", "웃긴", "잔잔한", "긴장감 있는",
  "어두운", "통쾌한", "슬픈", "신비로운", "잔혹한", "감동적인",
] as const;

export const PACES = ["느림", "보통", "빠름"] as const;

export type StyleId = (typeof STYLES)[number]["id"];
export type Genre = (typeof GENRES)[number];
export type Mood = (typeof MOODS)[number];
export type Pace = (typeof PACES)[number];

export const styleIdSchema = z.enum(STYLES.map((s) => s.id) as [StyleId, ...StyleId[]]);
export const genreSchema = z.enum(GENRES);

const EPISODE_HOSTS = {
  naver: ["comic.naver.com", "m.comic.naver.com"],
  "kakao-webtoon": ["webtoon.kakao.com"],
  "kakao-page": ["page.kakao.com"],
};
const TRAILER_HOSTS = ["www.youtube.com", "youtu.be"];

function isHttpsOn(url: string, hosts: string[]): boolean {
  if (!URL.canParse(url)) return false;
  const u = new URL(url);
  return u.protocol === "https:" && hosts.includes(u.host);
}

const text = z.string().trim().min(1);
const unique = (items: readonly string[]) => new Set(items).size === items.length;
const tags = <T extends z.ZodType<string>>(item: T, min: number, max: number) =>
  z.array(item).min(min).max(max).refine(unique, "같은 태그가 두 번 있습니다");

export const webtoonSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: text,
    aliases: z.array(text),
    writers: z.array(text).min(1),
    artists: z.array(text).min(1),
    platform: z.enum(["naver", "kakao-webtoon", "kakao-page"]),
    episode1Url: z.string(),
    status: z.enum(["ongoing", "completed"]),
    ageRating: z.enum(["all", "12", "15", "19"]),
    genres: tags(genreSchema, 1, GENRES.length),
    styles: tags(styleIdSchema, 0, 2),
    moods: tags(z.enum(MOODS), 0, 3),
    pace: z.enum(PACES),
    summary: text.max(200),
    trailerUrl: z
      .string()
      .refine((u) => isHttpsOn(u, TRAILER_HOSTS), "유튜브 https 주소여야 합니다")
      .optional(),
    licensedImage: z
      .strictObject({ path: z.string().regex(/^\/licensed\/[\w.-]+$/), permission: text })
      .optional(),
    popular: z.boolean(),
    verified: z.boolean(),
  })
  .refine((w) => !w.verified || w.styles.length > 0, {
    path: ["styles"],
    message: "확인된 작품은 그림체가 1개 이상 필요합니다",
  })
  .refine((w) => isHttpsOn(w.episode1Url, EPISODE_HOSTS[w.platform]), {
    path: ["episode1Url"],
    message: "플랫폼의 https 주소여야 합니다",
  });

export const catalogSchema = z
  .array(webtoonSchema)
  .refine((all) => unique(all.map((w) => w.id)), "id가 겹칩니다");

export type Webtoon = z.infer<typeof webtoonSchema>;
export type PublicWebtoon = Omit<Webtoon, "verified" | "popular" | "licensedImage"> & {
  imagePath?: string;
};
