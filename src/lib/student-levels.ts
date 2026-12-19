export const STUDENT_LEVELS = ['المستوى التمهيدي','المستوى الأول','المستوى الثاني','المستوى الثالث','المستوى الرابع','المستوى الخامس'] as const;
export const FINISHED_LEVELS = 'أتمت جميع المستويات';
const aliases: readonly (readonly string[])[] = [
  ['تمهيدي','التمهيدي','القاعدة النورانية','التمهيدي — القاعدة النورانية','المستوى التمهيدي — القاعدة النورانية','0','٠'],
  ['الأول','تلاوة 1','تلاوة ١','تلاوة الأولى','المستوى 1','المستوى ١','1','١'],
  ['الثاني','تلاوة 2','تلاوة ٢','المستوى 2','المستوى ٢','2','٢'],
  ['الثالث','المستوى 3','المستوى ٣','3','٣'],
  ['الرابع','المستوى 4','المستوى ٤','4','٤'],
  ['الخامس','المستوى 5','المستوى ٥','5','٥'],
];
export function studentLevelIndex(level: string | null | undefined): number {
  const value = level?.trim() ?? '';
  return STUDENT_LEVELS.findIndex((title,i) => title === value || (aliases[i]?.includes(value) ?? false));
}
export function promotionTargets(level: string | null | undefined) {
  const index = studentLevelIndex(level);
  if (index < 0) return [];
  return index === STUDENT_LEVELS.length - 1
    ? [{ index: STUDENT_LEVELS.length, label: FINISHED_LEVELS }]
    : STUDENT_LEVELS.flatMap((label,i) => i>index ? [{index:i,label}] : []);
}
export function parseCompletionScore(value: string) {
  if (!value.trim()) return null;
  const n = Number(value.replace(/[٠-٩]/g, d=>String(d.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-0x6f0)).replace('٫','.'));
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('الدرجة يجب أن تكون بين ٠ و١٠٠');
  return n;
}
