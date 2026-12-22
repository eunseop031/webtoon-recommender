type Titled = { id: string; title: string; aliases: string[] };

const MIN_TRUNCATED_LENGTH = 4;

export function normalizeTitle(s: string): string {
  return s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

const namesOf = (w: Titled) => [w.title, ...w.aliases].map(normalizeTitle);

// 적힌 제목에 해당할 수 있는 작품 모두
export function findByTitle(raw: string, catalog: Titled[]): string[] {
  const key = normalizeTitle(raw);
  if (!key) return [];
  const ids = (hit: (name: string) => boolean) => catalog.filter((w) => namesOf(w).some(hit)).map((w) => w.id);

  // 목록 화면에서 "긴 제목…"처럼 잘린 경우
  if (/(…|\.{2,})\s*$/.test(raw)) {
    return key.length < MIN_TRUNCATED_LENGTH ? [] : ids((n) => n.startsWith(key));
  }
  return ids((n) => n === key);
}

// 하나로 특정될 때만 연결한다.
export function matchTitle(raw: string, catalog: Titled[]): string | null {
  const found = findByTitle(raw, catalog);
  return found.length === 1 ? found[0] : null;
}

export function searchTitles<T extends Titled>(q: string, catalog: T[], limit = 8): T[] {
  const key = normalizeTitle(q);
  if (!key) return [];
  const starts = catalog.filter((w) => namesOf(w).some((n) => n.startsWith(key)));
  const contains = catalog.filter((w) => !starts.includes(w) && namesOf(w).some((n) => n.includes(key)));
  return [...starts, ...contains].slice(0, limit);
}
