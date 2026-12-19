import '../i18n/english';
import { localizedTopic } from '../i18n';
import { topics } from '../data/topics';
import { discoverySearchKeywords } from '../data/discovery-metadata';

/** Optional full-text search. The page already has names and all navigation data. */
export function GET() {
  const index = topics.map((topic) => {
    const en = localizedTopic(topic, 'en');
    return [
      topic.slug,
      [
        discoverySearchKeywords(topic.slug),
        [
          topic.title,
          topic.question,
          topic.description,
          en.title,
          en.question,
          en.description,
        ].join(' '),
      ],
    ] as const;
  });
  return Response.json(Object.fromEntries(index));
}
