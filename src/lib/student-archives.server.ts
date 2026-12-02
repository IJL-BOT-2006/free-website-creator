import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { createArchivePdf, type ArchiveSource } from './student-archive-pdf';

export async function generateStudentArchives() {
  let generated = 0;
  const errors: string[] = [];
  // Bound each daily run; unfinished years remain pending for the next run.
  for (let batch = 0; batch < 4; batch++) {
    const result = await supabaseAdmin.rpc('student_archive_pending');
    if (result.error) throw new Error('تعذر قراءة السجلات المطلوب حفظها');
    const sources = result.data as unknown as ArchiveSource[];
    if (!sources.length) break;
    for (const source of sources) {
      try {
        const path = `${source.student_id}/${source.year}/${source.source_hash}.pdf`;
        const bytes = createArchivePdf(source);
        const upload = await supabaseAdmin.storage.from('student-archives').upload(path, bytes, { contentType: 'application/pdf', upsert: true });
        if (upload.error) throw upload.error;
        const saved = await supabaseAdmin.from('student_archives').upsert({ student_id: source.student_id, year: source.year, student_name: source.student_name, lesson_count: source.rows.length, source_hash: source.source_hash, file_path: path, file_size: bytes.length, generated_at: new Date().toISOString() }, { onConflict: 'student_id,year' });
        if (saved.error) throw saved.error;
        generated++;
      } catch { errors.push(`${source.student_id}:${source.year}`); }
    }
    if (errors.length) break;
  }
  if (errors.length) console.error('Student archive generation failed', { failed: errors.length });
  return { generated, failed: errors.length };
}