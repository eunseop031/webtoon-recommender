import type { PublicWebtoon, Webtoon } from "@/lib/catalog/schema";

export function makeWebtoon(over: Partial<Webtoon> = {}): Webtoon {
  return {
    id: "sample",
    title: "시험 작품",
    aliases: [],
    writers: ["글작가"],
    artists: ["그림작가"],
    platform: "naver",
    episode1Url: "https://comic.naver.com/webtoon/detail?titleId=1&no=1",
    status: "ongoing",
    ageRating: "all",
    genres: ["로맨스"],
    styles: ["thin-romance"],
    moods: [],
    pace: "보통",
    summary: "시험용 소개입니다.",
    popular: false,
    verified: true,
    ...over,
  };
}

export function makePublic(over: Partial<PublicWebtoon> = {}): PublicWebtoon {
  const { verified: _v, popular: _p, licensedImage: _l, ...rest } = makeWebtoon();
  return { ...rest, ...over };
}
