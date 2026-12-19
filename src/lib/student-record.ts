export type LessonRow = {
  id: string; student_id: string; lesson_date: string;
  recitation: string | null; revision: string | null; homework: string | null;
  tajweed: string | null; note: string | null; score: number | null;
  recitation_score?: number | null; revision_score?: number | null;
  homework_score?: number | null; tajweed_score?: number | null;
};

export const RECORD_AREAS = [
  { key: 'recitation', score: 'recitation_score', label: 'التسميع', tone: 'bg-primary' },
  { key: 'revision', score: 'revision_score', label: 'المراجعة', tone: 'bg-info' },
  { key: 'homework', score: 'homework_score', label: 'الواجب', tone: 'bg-warning' },
  { key: 'tajweed', score: 'tajweed_score', label: 'التجويد', tone: 'bg-chart-5' },
] as const;

export function areaProgress(rows: LessonRow[], score: typeof RECORD_AREAS[number]['score']) {
  return progressPercent(rows.map(r => ({ score: r[score] ?? null })));
}

export function validateLesson(row: LessonRow | Omit<LessonRow, 'id' | 'student_id'>, month: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.lesson_date) || Number.isNaN(Date.parse(`${row.lesson_date}T12:00:00Z`)) || new Date(`${row.lesson_date}T12:00:00Z`).toISOString().slice(0, 10) !== row.lesson_date) throw new Error('أدخلي تاريخًا صحيحًا');
  if (monthKey(row.lesson_date) !== month) throw new Error('تاريخ الدرس يجب أن يكون ضمن الشهر المحدد');
  for (const value of [row.score, ...RECORD_AREAS.map(a => row[a.score])]) {
    if (value != null && (!Number.isFinite(value) || value < 0 || value > 10)) throw new Error('التقييم بين ٠ و١٠');
  }
}

export function recordYear(date = new Date()) {
  return Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Riyadh' }).format(date));
}

export function isArchiveYear(year: number, date = new Date()) {
  return Number.isInteger(year) && year < recordYear(date);
}

export const monthKey = (d: string) => d.slice(0, 7);

/** متوسط التقييم من ١٠ كنسبة مئوية؛ الدروس بلا تقييم لا تُحسب */
export function progressPercent(rows: Pick<LessonRow, "score">[]): number | null {
  const s = rows.map((r) => r.score).filter((v): v is number => v != null && Number.isFinite(Number(v)));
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

export const ATTENDANCE_STATES = ["present", "excused", "unexcused"] as const;
export type RecordAttendanceStatus = (typeof ATTENDANCE_STATES)[number];
export type RecordAttendance = { session_date: string; circle_id: string; status: RecordAttendanceStatus };
export const STUDENT_ATTENDANCE_CONFLICT = "session_date,circle_id,student_id";

/** Attendance from a previous circle stays visible but cannot be edited from the current circle's record. */
export function attendanceForDate(rows: readonly RecordAttendance[], date: string, circleId: string | null) {
  const matches = rows.filter(r => r.session_date === date);
  const current = matches.find(r => r.circle_id === circleId);
  const entry = current ?? (matches.length === 1 ? matches[0] : undefined);
  return { status: entry?.status, editable: !!circleId && (matches.length === 0 || !!current), ambiguous: matches.length > 1 && !current };
}

export function recordAttendanceChanges(
  rows: readonly { lesson_date: string; _attendance?: RecordAttendanceStatus; _del?: boolean }[],
  existing: readonly RecordAttendance[],
  circleId: string | null,
) {
  const updates = new Map<string, RecordAttendanceStatus>();
  for (const row of rows) {
    if (row._del || !row._attendance) continue;
    if (!ATTENDANCE_STATES.includes(row._attendance) || !attendanceForDate(existing, row.lesson_date, circleId).editable) {
      throw new Error("تعذر تسجيل حضور هذا التاريخ في الحلقة الحالية");
    }
    const previous = updates.get(row.lesson_date);
    if (previous && previous !== row._attendance) throw new Error("اختاري حالة حضور واحدة لكل تاريخ");
    updates.set(row.lesson_date, row._attendance);
  }
  return [...updates].map(([session_date, status]) => ({ session_date, status }));
}

/** A successful HTTP response alone is not proof that RLS allowed all writes. */
export function verifySavedKeys(expected: readonly string[], actual: readonly string[] | null | undefined, label: string) {
  const wanted = new Set(expected), received = new Set(actual ?? []);
  if (!actual || actual.length !== received.size || wanted.size !== expected.length || received.size !== wanted.size || [...wanted].some(key => !received.has(key))) {
    throw new Error(`تعذر التحقق من حفظ ${label} بالكامل؛ أعيدي المحاولة أو تواصلي مع الإدارة`);
  }
}
