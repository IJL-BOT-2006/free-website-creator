export type LessonRow = {
  id: string; student_id: string; lesson_date: string;
  recitation: string | null; revision: string | null; homework: string | null;
  tajweed: string | null; note: string | null; score: number | null;
};

export const monthKey = (d: string) => d.slice(0, 7);

/** متوسط التقييم من ١٠ كنسبة مئوية؛ الدروس بلا تقييم لا تُحسب */
export function progressPercent(rows: Pick<LessonRow, "score">[]): number | null {
  const s = rows.map((r) => r.score).filter((v): v is number => v !== null && v !== undefined);
  if (!s.length) return null;
  return Math.round((s.reduce((a, b) => a + Number(b), 0) / s.length) * 10);
}

export function groupByMonth(rows: LessonRow[]) {
  const m = new Map<string, LessonRow[]>();
  for (const r of [...rows].sort((a, b) => a.lesson_date.localeCompare(b.lesson_date))) {
    const k = monthKey(r.lesson_date);
    m.set(k, [...(m.get(k) ?? []), r]);
  }
  return m;
}

const COLS = ["التاريخ", "اليوم", "التسميع", "المراجعة", "الواجب", "التجويد", "التقييم", "الملاحظة"];
export function toCsv(rows: LessonRow[]) {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((r) => [r.lesson_date, dayName(r.lesson_date), r.recitation, r.revision, r.homework, r.tajweed, r.score, r.note].map(esc).join(","));
  return "\uFEFF" + [COLS.join(","), ...lines].join("\n");
}

export function dayName(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString("ar", { weekday: "long" });
}
