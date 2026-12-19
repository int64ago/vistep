/** Small, deterministic catalog queries. This module contains no experiment engines. */
import { discoveryCategories } from '../data/discovery-metadata';

export type DiscoveryFilters = {
  query: string;
  category: string;
  age: number | null;
  length: 'any' | 'short' | 'long';
};
export type SearchableScene = {
  slug: string;
  category: string;
  minAge: number;
  duration: number;
  name: string;
  keywords: string;
  text: string;
};
export const emptyFilters = (): DiscoveryFilters => ({
  query: '',
  category: 'all',
  age: null,
  length: 'any',
});
export function normalizeSearch(value: string) {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase('en')
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
// A complete subject label denotes that subject. Segmenting 电与磁 into
// 电 / 与 / 磁 must not turn the label into an unrelated cross-subject match.
const categoryQueries = new Map(
  discoveryCategories.flatMap((category) =>
    Object.values(category.label).map((label) => [normalizeSearch(label), category.id] as const),
  ),
);
// Segment only the query: a Chinese compound such as 相机传感器 should find
// the separate everyday/technical aliases 相机 and 拜耳传感器. Keep Latin
// acronym boundaries intact (AI must still not match rainbow).
const chineseWords =
  typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
export function searchTokens(query: string): string[] {
  const normalized = normalizeSearch(query);
  return normalized
    .split(' ')
    .filter(Boolean)
    .flatMap((token) => {
      if (!/\p{Script=Han}/u.test(token) || !chineseWords) return [token];
      return [...chineseWords.segment(token)]
        .filter((part) => part.isWordLike)
        .map((part) => part.segment);
    });
}
export function readFilters(search: string, categories: readonly string[]): DiscoveryFilters {
  const params = new URLSearchParams(search);
  const category = params.get('category') ?? 'all';
  const age = Number(params.get('age'));
  const length = params.get('length');
  return {
    query: (params.get('q') ?? '').trim().slice(0, 160),
    category: categories.includes(category) ? category : 'all',
    age: [8, 10, 12, 14].includes(age) ? age : null,
    length: length === 'short' || length === 'long' ? length : 'any',
  };
}
export function writeFilters(url: URL, filters: DiscoveryFilters): URL {
  const next = new URL(url);
  const fields = {
    q: filters.query.trim(),
    category: filters.category === 'all' ? '' : filters.category,
    age: filters.age === null ? '' : String(filters.age),
    length: filters.length === 'any' ? '' : filters.length,
  };
  for (const [key, value] of Object.entries(fields)) {
    if (value) next.searchParams.set(key, value);
    else next.searchParams.delete(key);
  }
  return next;
}
function field(value: string) {
  const text = normalizeSearch(value);
  // Explicit word boundaries avoid matching AI inside "chain" or "rainbow".
  return { text, latin: ' ' + text.replace(/[^a-z0-9]+/g, ' ') + ' ' };
}
function indexScene(scene: SearchableScene) {
  return {
    name: field(scene.name),
    keywords: field(scene.keywords + ' ' + scene.slug),
    text: field(scene.text.replace(/https?:\/\/[^\s\u3400-\u9fff]+/gi, ' ')),
  };
}
function contains(value: ReturnType<typeof field>, token: string) {
  if (!/^[a-z0-9]+$/.test(token)) return value.text.includes(token);
  return value.latin.includes(' ' + token + (token.length <= 2 ? ' ' : ''));
}

/** Compile each query once. A catalog owns its cache, released with the page.
 * Browsing by category, age or duration alone never indexes the text. */
export function createSceneSearch<T extends SearchableScene>(scenes: readonly T[]) {
  const index = new Map<T, ReturnType<typeof indexScene>>();
  return (filters: DiscoveryFilters): T[] => {
    const subject = categoryQueries.get(normalizeSearch(filters.query));
    const candidates = scenes.filter(
      (scene) =>
        (filters.category === 'all' || scene.category === filters.category) &&
        (!subject || scene.category === subject) &&
        (filters.age === null || scene.minAge <= filters.age) &&
        (filters.length === 'any' ||
          (filters.length === 'short' ? scene.duration <= 180 : scene.duration > 180)),
    );
    if (!filters.query || subject) return candidates;
    const tokens = searchTokens(filters.query);
    const ranked: { scene: T; score: number }[] = [];
    for (const scene of candidates) {
      let fields = index.get(scene);
      if (!fields) {
        fields = indexScene(scene);
        index.set(scene, fields);
      }
      let score = 0;
      for (const token of tokens) {
        if (contains(fields.name, token)) score += 8;
        else if (contains(fields.keywords, token)) score += 4;
        else if (contains(fields.text, token)) score += 1;
        else {
          score = -1;
          break;
        }
      }
      if (score >= 0) ranked.push({ scene, score });
    }
    // Stable sort preserves the editorial order when relevance ties.
    return ranked.sort((a, b) => b.score - a.score).map(({ scene }) => scene);
  };
}
export function matchingScenes<T extends SearchableScene>(
  scenes: readonly T[],
  filters: DiscoveryFilters,
) {
  return createSceneSearch(scenes)(filters);
}
