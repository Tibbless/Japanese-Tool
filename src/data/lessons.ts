// Explanatory lessons, each attached to the path unit where it is first needed.
import type { Lesson } from './lessons/types';
import { FOUNDATIONS } from './lessons/foundations';
import { N5_LESSONS } from './lessons/n5';
import { N4_LESSONS, N3_LESSONS } from './lessons/n4n3';
import { N2_LESSONS, N1_LESSONS } from './lessons/n2n1';

export type { Lesson };
export const LESSON_GROUPS: { level: number; lessons: Lesson[] }[] = [
  { level: 6, lessons: FOUNDATIONS }, { level: 5, lessons: N5_LESSONS }, { level: 4, lessons: N4_LESSONS },
  { level: 3, lessons: N3_LESSONS }, { level: 2, lessons: N2_LESSONS }, { level: 1, lessons: N1_LESSONS },
];
export const LESSONS: Lesson[] = LESSON_GROUPS.flatMap((g) => g.lessons);
export const lessonById = new Map(LESSONS.map((l) => [l.id, l]));
export const lessonsForUnit = (unitId: string) => LESSONS.filter((l) => l.unit === unitId);
