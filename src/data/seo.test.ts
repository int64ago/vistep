import { describe, expect, it } from 'vitest';
import { pageSchema, siteOrigin } from './seo';
import { curricula, curriculumLessonPath, getCurriculumLessons } from './curricula';
import { getTopic } from './topics';
import { films } from './films';
import tracks from './audio-tracks.json';
import narration from './narration.json';
import { localizedTopic, type Locale } from '../i18n';

function lessonSchema(path: string, locale: Locale, slug: string) {
  const graph = pageSchema(path, locale, getTopic(slug))['@graph'];
  for (const node of graph) {
    if (node['@type'] === 'LearningResource' && 'hasPart' in node && node.hasPart) return node;
  }
  throw new Error('Missing lesson schema for ' + path);
}

describe('learning resource metadata', () => {
  for (const locale of ['zh', 'en'] as const) {
    it(`publishes the selected chapters and the full recording separately in ${locale}`, () => {
      for (const context of curricula.flatMap(getCurriculumLessons)) {
        const { lesson } = context;
        const slug = lesson.sceneSlug;
        const path = curriculumLessonPath(context, locale);
        const resource = lessonSchema(path, locale, slug);
        const film = films[slug];
        // Determine the expected range from the authored IDs without using filmWindow.
        const ids = lesson.chapterIds;
        const chapters = ids?.length
          ? film.chapters.filter((c) => ids.includes(c.id))
          : film.chapters;
        const next = film.chapters.indexOf(chapters.at(-1)!) + 1;
        const end = film.chapters[next]?.at ?? film.duration;
        expect(resource.name, path).toBe(lesson.name[locale]);
        expect(resource.headline, path).toBe(
          lesson.explanation?.question[locale] ?? lesson.name[locale],
        );
        expect(resource.description, path).toBe(
          lesson.explanation?.lead[locale] ?? lesson.goal[locale],
        );
        expect(resource.timeRequired, path).toBe(`PT${end - chapters[0].at}S`);
        expect(
          resource.hasPart.map((c) => c.url),
          path,
        ).toEqual(chapters.map((c) => `${siteOrigin}${path}#t=${c.at}`));
        const audio = tracks[slug as keyof typeof tracks][locale];
        expect(resource.audio?.duration, path).toBe(`PT${audio.duration}S`);
        expect(resource.audio?.contentUrl, path).toBe(new URL(audio.src, siteOrigin).href);
        expect(resource.audio?.transcript, path).toBe(
          narration[slug as keyof typeof narration].cues.map((c) => c[locale]).join('\n\n'),
        );
      }
    });
    it(`keeps the same scene complete on its standalone ${locale} page`, () => {
      const slug = 'ticker-tape-lab';
      const path = `${locale === 'en' ? '/en' : ''}/explore/${slug}/`;
      const topic = localizedTopic(getTopic(slug), locale);
      const resource = lessonSchema(path, locale, slug);
      expect(resource.name).toBe(topic.name);
      expect(resource.headline).toBe(topic.title);
      expect(resource.description).toBe(topic.description);
      expect(resource.timeRequired).toBe(`PT${films[slug].duration}S`);
      expect(resource.hasPart.map((c) => c.url)).toEqual(
        films[slug].chapters.map((c) => `${siteOrigin}${path}#t=${c.at}`),
      );
    });
  }
});
