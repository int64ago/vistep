import {
  curriculumSectionId,
  curriculumSectionNumber,
  getCurriculumLessons,
  type Curriculum,
  type CurriculumContext,
} from '../../data/curricula';

/** Group a single canonical walk. The source order and deep-link IDs belong to the textbook. */
export function groupCurriculum(curriculum: Curriculum) {
  type Section = {
    id: string;
    number: string;
    section: CurriculumContext['section'];
    entries: CurriculumContext[];
  };
  type Chapter = { chapter: CurriculumContext['chapter']; sections: Section[] };
  const books: { book: CurriculumContext['book']; chapters: Chapter[]; count: number }[] = [];
  const lessons = getCurriculumLessons(curriculum);
  for (const context of lessons) {
    const { book, chapter, section } = context;
    if (books.at(-1)?.book !== book) books.push({ book, chapters: [], count: 0 });
    const volume = books.at(-1)!;
    volume.count++;
    if (volume.chapters.at(-1)?.chapter !== chapter)
      volume.chapters.push({ chapter, sections: [] });
    const sections = volume.chapters.at(-1)!.sections;
    if (sections.at(-1)?.section !== section) {
      sections.push({
        id: curriculumSectionId(context),
        number: curriculumSectionNumber(context),
        section,
        entries: [],
      });
    }
    sections.at(-1)!.entries.push(context);
  }
  return { books, count: lessons.length };
}
