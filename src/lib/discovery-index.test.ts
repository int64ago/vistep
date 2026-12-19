import { describe, expect, it } from 'vitest';
import { discoveryMetadata } from '../data/discovery-metadata';
import { topics } from '../data/topics';
import { films } from '../data/films';
import { localizedTopic } from '../i18n';
import { GET } from '../pages/catalog.json';
import { createSceneSearch, emptyFilters } from './discovery';

describe('progressive catalog search', () => {
  it('keeps the optional index in sync with the visible catalog and both languages', async () => {
    const response = GET();
    expect(response.headers.get('Content-Type')).toContain('application/json');
    const extra: Record<string, [string, string]> = await response.json();
    expect(Object.keys(extra).sort()).toEqual(topics.map(({ slug }) => slug).sort());
    const minimal = topics.map((topic) => {
      const { slug } = topic;
      const en = localizedTopic(topic, 'en');
      const { category, minAge } = discoveryMetadata[slug];
      const [keywords, text] = extra[slug];
      for (const version of [topic, en]) {
        expect(keywords.toLowerCase()).toContain(version.name.toLowerCase());
        expect(text).toContain(version.title);
        expect(text).toContain(version.question);
        expect(text).toContain(version.description);
      }
      return {
        slug,
        category,
        minAge,
        duration: films[slug].duration,
        name: topic.name + ' ' + en.name,
        keywords: '',
        text: topic.title,
      };
    });
    const local = createSceneSearch(minimal);
    const full = createSceneSearch(
      minimal.map((scene) => ({
        ...scene,
        keywords: extra[scene.slug][0],
        text: extra[scene.slug][1],
      })),
    );
    const filters = {
      ...emptyFilters(),
      age: 12,
      category: 'light-sound',
      length: 'long' as const,
    };
    for (const search of [local, full]) {
      for (const query of ['拜耳传感器', 'Bayer sensor', 'Bayer 拜耳']) {
        expect(search({ ...filters, query }).map((item) => item.slug)).toContain('bayer-sensor');
      }
      expect(
        search({ ...filters, query: 'Bayer', length: 'short' }).map((item) => item.slug),
      ).not.toContain('bayer-sensor');
    }
    expect(full({ ...filters, query: '相机传感器' }).map((item) => item.slug)).toContain(
      'bayer-sensor',
    );
  });

  it('does no text indexing for unfiltered browsing and reuses fields for later searches', () => {
    let reads = 0;
    const search = createSceneSearch([
      {
        slug: 'bike',
        category: 'mechanisms',
        minAge: 10,
        duration: 140,
        name: 'Bicycle gear',
        keywords: '自行车',
        get text() {
          reads++;
          return 'How gear ratios work';
        },
      },
    ]);
    expect(search(emptyFilters())).toHaveLength(1);
    expect(search({ ...emptyFilters(), query: 'gear', age: 8 })).toHaveLength(0);
    expect(reads).toBe(0);
    expect(search({ ...emptyFilters(), query: 'gear 自行车' })).toHaveLength(1);
    expect(search({ ...emptyFilters(), query: 'ratios' })).toHaveLength(1);
    expect(reads).toBe(1);
  });
});
