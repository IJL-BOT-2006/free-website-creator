import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { ExamAttempt, ExamAttemptSummary, ExamLesson, ExamLink } from './exam-core';
import type { Json } from '@/integrations/supabase/types';
const token = z.string().regex(/^[a-f0-9]{48}$/);
const capability = z.object({ id: z.string().uuid(), secret: token });
export const examCatalog = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [catalog, positions] = await Promise.all([context.supabase.rpc('exam_catalog'),context.supabase.from('exam_lessons').select('id,position')]);
  if (catalog.error || positions.error) throw new Error(catalog.error?.message ?? positions.error?.message ?? 'تعذر تحميل الدروس');
  const order=new Map((positions.data??[]).map(l=>[l.id,l.position]));
  return (catalog.data as unknown as ExamLesson[]).map(l=>({...l,position:order.get(l.id)??0})).sort((a,b)=>a.level-b.level||a.position-b.position||a.id.localeCompare(b.id));
});
export const copyExamLink = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ level: z.number().int().min(0).max(5), lessons: z.array(z.string().min(1)).min(1).max(200), count: z.number().int().positive(), recipient: z.string().trim().min(2).max(100).optional() }).parse(v))
  .handler(async ({ data: v, context }) => {
    const args={_level:v.level,_lessons:v.lessons,_count:v.count};
    const { data,error }=v.recipient?await context.supabase.rpc('exam_copy_named_link',{...args,_recipient:v.recipient}):await context.supabase.rpc('exam_copy_link',args);
    if (error) throw new Error(error.message);
    return data as unknown as ExamLink;
  });
export const examResults = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [attempts, links, notes] = await Promise.all([
    context.supabase.from('exam_attempts').select('id,link_id,student_name,status,pending,score,total,started_at,submitted_at').order('started_at', { ascending: false }).limit(200),
    context.supabase.from('exam_links').select('*').order('created_at', { ascending: false }).limit(200),
    context.supabase.from('exam_notifications').select('*').order('created_at', { ascending: false }).limit(100),
  ]);
  const err = attempts.error || links.error || notes.error;
  if (err) throw new Error(err.message);
  return { attempts: attempts.data as unknown as ExamAttemptSummary[], links: links.data as ExamLink[], notifications: notes.data ?? [] };
});
export const gradeExamAnswer = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ id: z.string().uuid(), qid: z.string().min(1), score: z.number().min(0).max(100) }).parse(v))
  .handler(async ({ data: v, context }) => {
    const { error } = await context.supabase.rpc('exam_grade', { _id: v.id, _qid: v.qid, _score: v.score });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
export const toggleExamLink = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ id: z.string().uuid(), active: z.boolean() }).parse(v))
  .handler(async ({ data: v, context }) => {
    const { data, error } = await context.supabase.from('exam_links').update({ active: v.active }).eq('id', v.id).select('id').single();
    if (error || !data) throw new Error('غير مسموح بتعديل الرابط');
    return { ok: true };
  });
export const readExamNotification = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ id: z.string().uuid() }).parse(v)).handler(async ({ data, context }) => {
    const { error } = await context.supabase.from('exam_notifications').update({ seen: true }).eq('id', data.id).eq('user_id', context.userId);
    if (error) throw new Error(error.message);
  });
export const publicExamLink = createServerFn({ method: 'POST' }).inputValidator((v: unknown) => z.object({ token }).parse(v)).handler(async ({ data: v }) => {
  const { publicExamClient } = await import('./exam.server');
  const { data, error } = await publicExamClient().rpc('exam_public_link', { _token: v.token });
  if (error) throw new Error(error.message);
  if (!data) throw new Error('الرابط غير متاح أو تم تعطيله');
  return data as { level: number; count: number; lessons: { id: string; title: string }[] };
});
export const startExamAttempt = createServerFn({ method: 'POST' }).inputValidator((v: unknown) => z.object({ token, name: z.string().trim().min(2).max(100), secret: token }).parse(v)).handler(async ({ data: v }) => {
  const { publicExamClient } = await import('./exam.server');
  const { data, error } = await publicExamClient().rpc('exam_start', { _token: v.token, _name: v.name, _secret: v.secret });
  if (error) throw new Error(error.message);
  return data as ExamAttempt;
});
export const resumeExamAttempt = createServerFn({ method: 'POST' }).inputValidator((v: unknown) => capability.parse(v)).handler(async ({ data: v }) => {
  const { publicExamClient } = await import('./exam.server');
  const { data, error } = await publicExamClient().rpc('exam_public_attempt', { _id: v.id, _secret: v.secret });
  if (error) throw new Error(error.message);
  return data as ExamAttempt;
});
export const saveExamAttempt = createServerFn({ method: 'POST' }).inputValidator((v: unknown) => capability.extend({ responses: z.record(z.union([z.string().max(5000), z.array(z.string().max(5000)).max(100)])).refine(x => Object.keys(x).length <= 1000), submit: z.boolean() }).parse(v)).handler(async ({ data: v }) => {
  const { publicExamClient } = await import('./exam.server');
  const { data, error } = await publicExamClient().rpc('exam_save', { _id: v.id, _secret: v.secret, _responses: v.responses as Json, _submit: v.submit });
  if (error) throw new Error(error.message);
  return data as ExamAttempt;
});
export const importCuratedExamBank = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const check = await context.supabase.rpc('is_admin', { _user_id: context.userId });
  if (check.error || !check.data) throw new Error('استيراد المحتوى متاح للإدارة فقط');
  const { normalizeBankQuestion } = await import('./exam-bank-normalize');
  const sources = await Promise.all([import('../data/exam-bank/level-2.json'), import('../data/exam-bank/level-3.json'), import('../data/exam-bank/level-4.json'), import('../data/exam-bank/level-5.json')]);
  const questions = sources.flatMap((source, i) => source.default.map((q, n) => normalizeBankQuestion(q, `bank-l${i + 2}-${String(n + 1).padStart(3, '0')}`)));
  const { default: reading } = await import('../data/exam-bank/noorani-items.json');
  const lessons = await context.supabase.from('exam_lessons').select('id').limit(200);
  if (lessons.error) throw new Error(lessons.error.message);
  const ids = new Set(lessons.data.map(l => l.id));
  if (questions.some(q => !ids.has(q.lesson_id)) || reading.some(q => !ids.has(q.lesson_id))) throw new Error('بعض الدروس غير موجودة؛ لم يتم الاستيراد');
  for (let i = 0; i < questions.length; i += 100) {
    const result = await context.supabase.from('exam_questions').upsert(questions.slice(i, i + 100).map(q => ({ ...q, content: JSON.parse(JSON.stringify(q.content)) as NonNullable<Json> })), { onConflict: 'id', ignoreDuplicates: true });
    if (result.error) throw new Error(result.error.message);
  }
  const admin = await import('@/integrations/supabase/client.server');
  for (const id of new Set(reading.map(i => i.lesson_id))) {
    const result = await admin.supabaseAdmin.from('exam_lessons').update({ reading_items: reading.filter(i => i.lesson_id === id) as unknown as NonNullable<Json> }).eq('id', id).filter('reading_items','eq','[]');
    if (result.error) throw new Error(result.error.message);
  }
  return { questions: questions.length, reading: reading.length };
});

export const examAttemptDetails = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>z.object({id:z.string().uuid()}).parse(v)).handler(async({data,context})=>{const r=await context.supabase.from('exam_attempts').select('id,link_id,student_name,snapshot,reading_items,responses,grades,status,pending,score,total,started_at,submitted_at').eq('id',data.id).eq('status','submitted').single();if(r.error||!r.data)throw new Error('النتيجة غير متاحة');return r.data as unknown as ExamAttempt;});
