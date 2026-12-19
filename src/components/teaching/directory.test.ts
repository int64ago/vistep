import { describe, expect, it } from 'vitest';
import {
  curricula,
  curriculumLessonPath,
  curriculumSectionId,
  getCurriculumLessons,
} from '../../data/curricula';
import { groupCurriculum } from './directory';
import { guideQuery, normalizeText } from './guide-search';

describe('teaching guide', () => {
  for (const curriculum of curricula) {
    it(`preserves every ${curriculum.subjectKey} title, printed page, section and localized lesson link in textbook order`, () => {
      const { books, count } = groupCurriculum(curriculum);
      const canonical = getCurriculumLessons(curriculum);
      expect(count).toEqual(canonical.length);
      const ids = new Set<string>();
      const entries = books.flatMap((book) => {
        const sections = book.chapters.flatMap((chapter) => chapter.sections);
        const grouped = sections.flatMap(({ id, entries }) => {
          expect(ids.has(id)).toBe(false);
          ids.add(id);
          expect(entries.length).toBeGreaterThan(0);
          expect(entries.every((item) => curriculumSectionId(item) === id)).toBe(true);
          return entries;
        });
        expect(book.count).toBe(grouped.length);
        return grouped;
      });
      // Reference identity also protects variant selections and the corrected page number.
      for (const [index, item] of entries.entries()) {
        expect(item.lesson).toBe(canonical[index].lesson);
        for (const locale of ['zh', 'en'] as const) {
          expect(curriculumLessonPath(item, locale)).toBe(
            curriculumLessonPath(canonical[index], locale),
          );
        }
      }
    });
  }
  it('matches an exact printed page across books, including full-width digits', () => {
    for (const term of ['53', '第 ５３ 页', '  p. 53  ', 'Page 53']) {
      const query = guideQuery(term);
      expect(query.matches('', 53)).toBe(true);
      expect(query.matches('53', 153)).toBe(false);
    }
  });
  it('matches sections, multiple terms in any order, and typographic punctuation', () => {
    const terms = normalizeText('物理 4.2 加速度 Newton’s second law');
    for (const term of ['', '４.２', ' 加速度 物理 ', "LAW Newton's"])
      expect(guideQuery(term).matches(terms, 88)).toBe(true);
    expect(guideQuery('物理 生物').matches(terms, 88)).toBe(false);
  });
});
