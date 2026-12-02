import { describe, expect, it } from "vitest";
import { progressPercent, areaProgress, validateLesson, isArchiveYear, type LessonRow } from "./student-record";
describe("progressPercent", () => {
  it("averages scores out of 10 as percent, ignoring unscored", () => {
    expect(progressPercent([{ score: 8 }, { score: 7 }, { score: null }])).toBe(75);
  });
  it("is null with no scores", () => expect(progressPercent([{ score: null }])).toBeNull());
});

const lesson: LessonRow = { id: 'a', student_id: 's', lesson_date: '2026-12-02', recitation: 'سورة الملك', revision: null, homework: null, tajweed: null, note: null, score: 8, recitation_score: 9, tajweed_score: 6 };
describe('student record rules', () => {
  it('evaluates eight actual lessons, not thirty calendar days', () => {
    expect(progressPercent(Array.from({ length: 8 }, () => ({ score: 8 })))).toBe(80);
  });
  it('keeps area scores distinct from the overall score', () => {
    expect(areaProgress([lesson], 'recitation_score')).toBe(90);
    expect(areaProgress([lesson], 'tajweed_score')).toBe(60);
    expect(areaProgress([lesson], 'revision_score')).toBeNull();
  });
  it('archives completed years only, using the school timezone', () => {
    const date = new Date('2026-12-31T21:01:00Z');
    expect(isArchiveYear(2026, date)).toBe(true);
    expect(isArchiveYear(2027, date)).toBe(false);
  });
  it('rejects scores outside zero to ten', () => {
    expect(() => validateLesson({ ...lesson, tajweed_score: 11 }, '2026-12')).toThrow();
    expect(() => validateLesson({ ...lesson, score: -1 }, '2026-12')).toThrow();
    expect(() => validateLesson({ ...lesson, score: NaN }, '2026-12')).toThrow();
  });
  it('keeps lessons in the edited month and rejects nonexistent dates', () => {
    expect(() => validateLesson(lesson, '2026-11')).toThrow();
    expect(() => validateLesson({ ...lesson, lesson_date: '2026-02-30' }, '2026-02')).toThrow();
    expect(() => validateLesson(lesson, '2026-12')).not.toThrow();
  });
});
