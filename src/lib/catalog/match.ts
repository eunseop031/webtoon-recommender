type Titled = { id: string; title: string; aliases: string[] };

const MIN_TRUNCATED_LENGTH = 4;

export function normalizeTitle(s: string): string {
  return s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

const namesOf = (w: Titled) => [w.title, ...w.aliases].map(normalizeTitle);

export function matchTitle(raw: string, catalog: Titled[]): string | null {
  const key = normalizeTitle(raw);
  if (!key) return null;
  const only = (found: Titled[]) => (found.length === 1 ? found[0].id : null);

  // 목록 화면에서 "긴 제목…"처럼 잘린 경우
  if (/(…|\.{2,})\s*$/.test(raw)) {
    if (key.length < MIN_TRUNCATED_LENGTH) return null;
    return only(catalog.filter((w) => namesOf(w).some((n) => n.startsWith(key))));
  }
  return only(catalog.filter((w) => namesOf(w).includes(key)));
}

export function searchTitles<T extends Titled>(q: string, catalog: T[], limit = 8): T[] {
  const key = normalizeTitle(q);
  if (!key) return [];
  const starts = catalog.filter((w) => namesOf(w).some((n) => n.startsWith(key)));
  const contains = catalog.filter((w) => !starts.includes(w) && namesOf(w).some((n) => n.includes(key)));
  return [...starts, ...contains].slice(0, limit);
}
