import { z } from 'zod';
import type { ExamQuestion } from './exam-core';
const schema = z.object({ lesson: z.string().min(1), kind: z.enum(['single','multi','boolean','written','fill','matching','order','classify','correction','table']), prompt: z.string().min(1), options: z.unknown().optional(), answer: z.unknown(), explanation: z.string(), points: z.number().positive() });
function text(v: unknown): string { if (typeof v === 'string') return v; if (Array.isArray(v)) return v.map(text).join(' / '); throw new Error('إجابة غير قابلة للتحويل'); }
export function normalizeBankQuestion(input: unknown, id: string) {
 const q = schema.parse(input); let options = Array.isArray(q.options) ? q.options.map(text) : []; let answer: string | string[];
 if (['matching','table','classify'].includes(q.kind)) {
  let pairs: [string,string][];
  if (Array.isArray(q.answer)) pairs = q.answer.map(row => { const values = Object.values(z.record(z.unknown()).parse(row)); if(values.length !== 2) throw new Error('صف غير مكتمل'); return [text(values[0]),text(values[1])]; });
  else pairs = Object.entries(z.record(z.unknown()).parse(q.answer)).map(([k,v])=>[k,text(v)]);
  options = pairs.map(([k])=>k); answer = pairs.map(([,v])=>v);
 } else if(q.kind === 'boolean') { options=['صحيح','خطأ']; if(q.answer===true || q.answer==='صحيح') answer='صحيح'; else if(q.answer===false || q.answer==='خطأ') answer='خطأ'; else throw new Error('إجابة غير معروفة'); }
 else if(q.kind==='written' && typeof q.answer==='object' && q.answer!==null && !Array.isArray(q.answer)) { const model = z.object({model:z.string().optional(), 'عناصر_الإجابة':z.array(z.string()).optional()}).parse(q.answer); answer = model.model ?? model['عناصر_الإجابة']?.join('؛ ') ?? ''; if(!answer) throw new Error('إجابة كتابية فارغة'); }
 else answer=Array.isArray(q.answer)?q.answer.map(text):text(q.answer);
 if(q.kind==='single' && !options.includes(text(answer))) throw new Error('الإجابة ليست ضمن الخيارات');
 if(q.kind==='multi' && (!Array.isArray(answer) || answer.some(a=>!options.includes(a)))) throw new Error('خيارات غير متوافقة');
 const content: ExamQuestion={id,kind:q.kind,prompt:q.prompt,options,answer,explanation:q.explanation,points:q.points};
 return {id,lesson_id:q.lesson,content,active:true};
}
