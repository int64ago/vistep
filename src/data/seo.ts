import { films } from './films';
import { filmWindow } from '../lib/film';
import narration from './narration.json';
import tracks from './audio-tracks.json';
import { topics, type Topic } from './topics';
import { localPath, localizedTopic, type Locale } from '../i18n';
import {
  curricula,
  curriculumFilmSelection,
  curriculumLessonPath,
  curriculumPath,
  getCurriculum,
  getCurriculumLessons,
} from './curricula';
export const siteOrigin = 'https://vistep.ai';
const url = (path: string) => new URL(path, siteOrigin).href;
export const structuredJSON = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
export function pageSchema(path: string, locale: Locale, source?: Topic) {
  const language = locale === 'zh' ? 'zh-CN' : 'en';
  const teachingRoute = /^\/(?:en\/)?teaching\/(?:([a-z0-9-]+)\/(?:([a-z0-9-]+)\/)?)?$/.exec(path);
  const curriculum = teachingRoute?.[1] ? getCurriculum(teachingRoute[1]) : undefined;
  const website = {
    '@type': 'WebSite',
    '@id': url('/#website'),
    name: 'vistep.ai',
    alternateName: 'Visualize Every Step with AI',
    url: siteOrigin,
    inLanguage: ['en', 'zh-CN'],
  };
  const publisher = {
    '@type': 'Organization',
    '@id': url('/#publisher'),
    name: 'vistep.ai',
    url: siteOrigin,
  };
  if (!source) {
    const collection = teachingRoute
      ? curriculum
        ? getCurriculumLessons(curriculum).map((item) => ({
            name: item.lesson.name[locale],
            url: url(curriculumLessonPath(item, locale)),
          }))
        : curricula.map((item) => ({
            name: item.title[locale],
            url: url(curriculumPath(item.id, locale)),
          }))
      : topics.map((topic) => ({
          name: localizedTopic(topic, locale).name,
          url: url(localPath(`/explore/${topic.slug}/`, locale)),
        }));
    return {
      '@context': 'https://schema.org',
      '@graph': [
        website,
        publisher,
        {
          '@type': 'CollectionPage',
          '@id': url(path),
          url: url(path),
          name: teachingRoute
            ? (curriculum?.title[locale] ?? (locale === 'en' ? 'Learn with textbooks' : '教学专区'))
            : locale === 'en'
              ? 'Visual explanations — vistep.ai'
              : '原理可视化 — vistep.ai',
          inLanguage: language,
          isPartOf: { '@id': url('/#website') },
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: collection.map((item, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              ...item,
            })),
          },
        },
      ],
    };
  }
  const context = curriculum
    ? getCurriculumLessons(curriculum).find((item) => item.lesson.id === teachingRoute?.[2])
    : undefined;
  const topic = localizedTopic(source, locale),
    film = films[topic.slug];
  const lesson = context?.lesson;
  const name = lesson?.name[locale] ?? topic.name;
  const selection = filmWindow(film, curriculumFilmSelection(lesson));
  const script = narration[topic.slug as keyof typeof narration],
    audio = tracks[topic.slug as keyof typeof tracks]?.[locale];
  // The local director reviews the silent causal shot before recording speech.
  // A production build must still reject any topic without its authored track.
  if (!audio && !import.meta.env.DEV)
    throw new Error(`${topic.slug}/${locale}: recorded narration is required before publishing`);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      website,
      publisher,
      {
        '@type': 'LearningResource',
        '@id': url(path + '#resource'),
        url: url(path),
        name,
        headline: lesson ? (lesson.explanation?.question[locale] ?? name) : topic.title,
        description: lesson
          ? (lesson.explanation?.lead[locale] ?? lesson.goal[locale])
          : topic.description,
        inLanguage: language,
        learningResourceType: 'Interactive visual explanation',
        educationalUse: context ? 'Classroom demonstration' : 'Self-directed learning',
        teaches: context?.lesson.goal[locale],
        isAccessibleForFree: true,
        timeRequired: `PT${selection.end - selection.start}S`,
        image: url(`/social/${topic.slug}.png`),
        publisher: { '@id': url('/#publisher') },
        isPartOf: context
          ? {
              '@type': 'Course',
              name: context.curriculum.title[locale],
              url: url(curriculumPath(context.curriculum.id, locale)),
            }
          : { '@id': url('/#website') },
        citation: topic.sources.map((s) => s.url),
        // The linked MP3 contains the entire recording, even for a textbook excerpt.
        audio: audio
          ? {
              '@type': 'AudioObject',
              name: topic.name,
              contentUrl: url(audio.src),
              encodingFormat: 'audio/mpeg',
              duration: `PT${audio.duration}S`,
              inLanguage: language,
              transcript: script.cues.map((c) => c[locale]).join('\n\n'),
            }
          : undefined,
        // The player and transcript use absolute timestamps within that recording.
        hasPart: selection.chapters.map((c) => ({
          '@type': 'CreativeWork',
          name: locale === 'zh' ? c.title : c.titleEn,
          description: locale === 'zh' ? c.caption : c.captionEn,
          url: url(`${path}#t=${c.at}`),
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'vistep.ai',
            item: url(localPath('/', locale)),
          },
          ...(context
            ? [
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: locale === 'en' ? 'Learn' : '教学专区',
                  item: url(localPath('/teaching/', locale)),
                },
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: context.curriculum.title[locale],
                  item: url(curriculumPath(context.curriculum.id, locale)),
                },
              ]
            : []),
          { '@type': 'ListItem', position: context ? 4 : 2, name, item: url(path) },
        ],
      },
    ],
  };
}
