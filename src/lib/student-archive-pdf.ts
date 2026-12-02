import { jsPDF } from 'jspdf';
import { amiriFont } from './fonts/amiri';
import { groupByMonth, progressPercent, areaProgress, RECORD_AREAS, dayName, type LessonRow } from './student-record';

export type ArchiveSource = {
  student_id: string; year: number; student_name: string; birth_date: string | null;
  level: string | null; enrolled_at: string | null; circle_name: string | null;
  rows: LessonRow[]; source_hash: string;
};

// Document palette is kept here, independently of the user's screen theme.
const ink = '#213d35', accent = '#287358', muted = '#65756e', line = '#dce6df';
export function createArchivePdf(source: ArchiveSource): Uint8Array {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
  pdf.addFileToVFS('Amiri.ttf', amiriFont);
  pdf.addFont('Amiri.ttf', 'Amiri', 'normal');
  pdf.setFont('Amiri');
  pdf.setR2L(true);
  pdf.setProperties({ title: `سجل ${source.student_name} — ${source.year}`, author: 'مقرأة حبل الله المتين' });
  let y = 0;
  const text = (value: string, x: number, top: number, size = 11) => {
    pdf.setFontSize(size); pdf.setTextColor(ink); pdf.text(value, x, top, { align: 'right' });
  };
  const heading = () => {
    pdf.setDrawColor(line); pdf.line(12, 28, 285, 28);
    text('مقرأة حبل الله المتين', 285, 15, 18);
    text(`السجل السنوي ${source.year} · ${source.student_name}`, 285, 24, 13);
    text(`الحلقة: ${source.circle_name ?? '—'}     المستوى: ${source.level ?? '—'}`, 285, 37);
    text(`الميلاد: ${source.birth_date ?? '—'}     بدء الدراسة: ${source.enrolled_at ?? '—'}`, 285, 44);
    y = 54;
  };
  const nextPage = () => { pdf.addPage(); heading(); };
  const ensure = (height: number) => { if (y + height > 190) nextPage(); };
  heading();
  const cols = [
    { title: 'التاريخ / اليوم', key: 'date', width: 34 },
    { title: 'التسميع', key: 'recitation', width: 43 },
    { title: 'المراجعة', key: 'revision', width: 43 },
    { title: 'الواجب', key: 'homework', width: 43 },
    { title: 'التجويد', key: 'tajweed', width: 43 },
    { title: 'التقييم', key: 'score', width: 19 },
    { title: 'الملاحظة', key: 'note', width: 48 },
  ] as const;
  const tableHead = () => {
    let right = 285;
    pdf.setFillColor(accent); pdf.rect(12, y, 273, 10, 'F');
    for (const col of cols) { pdf.setFontSize(11); pdf.setTextColor('#ffffff'); pdf.text(col.title, right - 2, y + 6.5, { align: 'right' }); right -= col.width; }
    y += 10;
  };
  for (const [month, rows] of groupByMonth(source.rows)) {
    ensure(35);
    const label = new Date(`${month}-15T12:00:00Z`).toLocaleDateString('ar', { month: 'long', year: 'numeric', timeZone: 'Asia/Riyadh' });
    const pct = progressPercent(rows);
    text(`${label} · ${rows.length} درس · ${pct == null ? 'دون تقييم عام' : `التقييم العام ${pct}٪`}`, 285, y, 14);
    y += 8;
    const areas = RECORD_AREAS.map(a => { const value = areaProgress(rows, a.score); return `${a.label}: ${value == null ? 'لم يقيّم' : `${value}٪`}`; });
    text(areas.join('     '), 285, y, 10); y += 5;
    tableHead();
    for (const row of rows) {
      const cells = cols.map(col => {
        const value = col.key === 'date' ? `${row.lesson_date}\n${dayName(row.lesson_date)}` : col.key === 'score' ? row.score == null ? '—' : `${row.score} / 10` : row[col.key] || '—';
        const area = RECORD_AREAS.find(a => a.key === col.key);
        const score = area ? row[area.score] : null;
        pdf.setFontSize(10);
        return pdf.splitTextToSize(`${value}${score == null ? '' : `\nالتقييم: ${score} / 10`}`, col.width - 4) as string[];
      });
      // Split long notes across continued table rows instead of truncating them.
      const maxLines = Math.max(...cells.map(c => c.length));
      for (let offset = 0; offset < maxLines; offset += 14) {
        const count = Math.min(14, maxLines - offset), height = count * 5 + 5;
        if (y + height > 190) { nextPage(); text(`${label} — تابع`, 285, y, 13); y += 7; tableHead(); }
        let right = 285;
        cols.forEach((col, i) => {
          pdf.setDrawColor(line); pdf.rect(right - col.width, y, col.width, height);
          const visible = cells[i]?.slice(offset, offset + count) ?? [];
          visible.forEach((part, j) => text(part, right - 2, y + 5 + j * 5, 10));
          right -= col.width;
        });
        y += height;
      }
    }
    y += 11;
  }
  for (let page = 1; page <= pdf.getNumberOfPages(); page++) {
    pdf.setPage(page); pdf.setTextColor(muted); pdf.setFontSize(9);
    pdf.text(`سجل محفوظ · ${page} / ${pdf.getNumberOfPages()}`, 285, 201, { align: 'right' });
  }
  return new Uint8Array(pdf.output('arraybuffer'));
}