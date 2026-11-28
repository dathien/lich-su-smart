import { GRADE_10_LESSONS } from './grade10';
import { GRADE_11_LESSONS } from './grade11';
import { GRADE_12_LESSONS_PART1 } from './grade12a';
import { GRADE_12_LESSONS_PART2 } from './grade12b';
import type { GradeLevel, LessonData } from '../types/history';

export const GRADE_12_LESSONS: LessonData[] = [
  ...GRADE_12_LESSONS_PART1,
  ...GRADE_12_LESSONS_PART2,
];

export const ALL_LESSONS: LessonData[] = [
  ...GRADE_10_LESSONS,
  ...GRADE_11_LESSONS,
  ...GRADE_12_LESSONS,
];

export const CurriculumRegistry = {
  getAllLessons(): LessonData[] {
    return ALL_LESSONS;
  },

  getLessonsByGrade(grade: GradeLevel, includeTopics = false): LessonData[] {
    return ALL_LESSONS.filter(
      (l) => l.grade === grade && (includeTopics ? true : !l.isTopicSpecial),
    );
  },

  getSpecialTopics(grade?: GradeLevel): LessonData[] {
    return ALL_LESSONS.filter(
      (l) => l.isTopicSpecial && (grade ? l.grade === grade : true),
    );
  },

  getLessonById(id: string): LessonData | undefined {
    return ALL_LESSONS.find((l) => l.id === id);
  },

  getThemesByGrade(grade: GradeLevel): Array<{ themeNumber: number; themeTitle: string; lessons: LessonData[] }> {
    const lessons = this.getLessonsByGrade(grade, false);
    const map = new Map<number, { themeNumber: number; themeTitle: string; lessons: LessonData[] }>();
    for (const lesson of lessons) {
      if (!map.has(lesson.themeNumber)) {
        map.set(lesson.themeNumber, {
          themeNumber: lesson.themeNumber,
          themeTitle: lesson.themeTitle,
          lessons: [],
        });
      }
      map.get(lesson.themeNumber)!.lessons.push(lesson);
    }
    return Array.from(map.values()).sort((a, b) => a.themeNumber - b.themeNumber);
  },

  searchLessons(query: string): LessonData[] {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_LESSONS;
    return ALL_LESSONS.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.themeTitle.toLowerCase().includes(q) ||
        l.keyKnowledge.some(
          (k) =>
            k.heading.toLowerCase().includes(q) ||
            k.points.some((p) => p.toLowerCase().includes(q)),
        ),
    );
  },

  getStats() {
    return {
      total: ALL_LESSONS.length,
      grade10Core: GRADE_10_LESSONS.filter((l) => !l.isTopicSpecial).length,
      grade11Core: GRADE_11_LESSONS.filter((l) => !l.isTopicSpecial).length,
      grade12Core: GRADE_12_LESSONS.filter((l) => !l.isTopicSpecial).length,
      specialTopics: ALL_LESSONS.filter((l) => l.isTopicSpecial).length,
    };
  },
};
