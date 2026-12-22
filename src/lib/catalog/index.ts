import raw from "../../../data/webtoons.json";
import { catalogSchema, type PublicWebtoon, type Webtoon } from "./schema";

export function toPublicCatalog(all: Webtoon[]): PublicWebtoon[] {
  return all
    .filter((w) => w.verified && w.ageRating !== "19")
    .map(({ verified: _v, popular: _p, licensedImage, ...rest }) =>
      licensedImage ? { ...rest, imagePath: licensedImage.path } : rest,
    );
}

let cached: PublicWebtoon[] | undefined;

export function getPublicCatalog(): PublicWebtoon[] {
  return (cached ??= toPublicCatalog(catalogSchema.parse(raw)));
}
