import { useEffect, useRef, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Loader2, ArrowLeft, ArrowRight, Send } from 'lucide-react';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { ExamAnswer } from '@/components/exam-answer';
import { ReadingRound } from '@/components/reading-round';
import { publicExamLink, startExamAttempt, resumeExamAttempt, saveExamAttempt } from '@/lib/exam.functions';
import { LEVEL_TITLES, KIND_TITLES, type ExamAttempt } from '@/lib/exam-core';
export const Route = createFileRoute('/exam/$token')({
  ssr: false,
  head: () => ({ meta: [{ title: 'اختبار الطالبة — حبل الله المتين' }, { name: 'description', content: 'اختبار التجويد وتدريب القراءة لطالبات مقرأة حبل الله المتين.' }, { property: 'og:title', content: 'اختبار الطالبة — حبل الله المتين' }, { property: 'og:description', content: 'أسئلة التجويد والقاعدة النورانية لطالبات المقرأة.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: StudentExam,
});
function newSecret() { return Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join(''); }
type Saved = { id: string; secret: string; draft?: Record<string, string | string[]> };
function StudentExam() {
  const { token } = Route.useParams();
  return <StudentExamSession key={token} token={token}/>;
}
function StudentExamSession({token}:{token:string}) {
  const linkFn = useServerFn(publicExamLink), startFn = useServerFn(startExamAttempt), resumeFn = useServerFn(resumeExamAttempt), saveFn = useServerFn(saveExamAttempt);
  const link = useQuery({ queryKey: ['student-exam', token], queryFn: () => linkFn({ data: { token } }), retry: false });
  const [name, setName] = useState(''), [attempt, setAttempt] = useState<ExamAttempt | null>(null), [secret, setSecret] = useState(''), [responses, setResponses] = useState<Record<string, string | string[]>>({}), [index, setIndex] = useState(0), [busy, setBusy] = useState(false), [restoring, setRestoring] = useState(true), [confirm, setConfirm] = useState(false), [error, setError] = useState(''), [saveState, setSaveState] = useState('');
  const lastSaved = useRef('');
  const saveQueue=useRef<Promise<void>>(Promise.resolve());
  const savingVersion=useRef(0);
  const pendingSubmit=useRef(false);
  const operation=useRef(false);
  const [refreshing,setRefreshing]=useState(false);
  const [retrySave,setRetrySave]=useState(0);
  const storageKey = `maqraah:exam:${token}`;
  useEffect(() => {
    let cancelled = false;
    async function restore() {
      try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return;
        const saved: Saved = JSON.parse(raw);
        const a = await resumeFn({ data: { id: saved.id, secret: saved.secret } });
        if (cancelled) return;
        setSecret(saved.secret); setAttempt(a); const next = a.status === 'submitted' ? a.responses : saved.draft ?? a.responses; setResponses(next); lastSaved.current = JSON.stringify(a.responses);
      } catch { if (!cancelled) setError('تعذر استعادة المحاولة؛ أعيدي المحاولة قبل بدء اختبار جديد'); }
      finally { if (!cancelled) setRestoring(false); }
    }
    void restore();
    return () => { cancelled = true; };
  }, [storageKey]);
  useEffect(() => {
    if (!attempt || attempt.status === 'submitted' || !secret) return;
    const version=++savingVersion.current;
    const serialized = JSON.stringify(responses);
    try { localStorage.setItem(storageKey, JSON.stringify({ id: attempt.id, secret, draft: responses })); } catch { setError('تعذر حفظ الإجابات على الجهاز؛ لا تغلقي الصفحة قبل التسليم'); }
    if(pendingSubmit.current)return;
    setSaveState('جارٍ الحفظ…');
    const timer=setTimeout(()=>{
      saveQueue.current=saveQueue.current.catch(()=>{}).then(async()=>{
        if(pendingSubmit.current||version!==savingVersion.current)return;
        if(serialized===lastSaved.current){setSaveState('حُفظت الإجابات');return;}
        try{
          const saved=await saveFn({data:{id:attempt.id,secret,responses,submit:false}});
          lastSaved.current=JSON.stringify(saved.responses);
          if(version===savingVersion.current&&!pendingSubmit.current)setSaveState('حُفظت الإجابات');
        }catch{
          if(version===savingVersion.current&&!pendingSubmit.current)setSaveState('تعذر الحفظ؛ أعيدي المحاولة');
        }
      });
    },700);
    return ()=>{clearTimeout(timer);savingVersion.current++;};
  }, [responses, attempt?.id, attempt?.status, secret, storageKey,retrySave]);
  useEffect(() => { if (!attempt || attempt.status === 'submitted') return; const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [attempt?.status]);
  async function start() {
    if(operation.current)return;operation.current=true;
    setBusy(true);setError('');
    try{const s=newSecret();const a=await startFn({data:{token,name,secret:s}});setSecret(s);setAttempt(a);setResponses(a.responses);lastSaved.current=JSON.stringify(a.responses);try{localStorage.setItem(storageKey,JSON.stringify({id:a.id,secret:s}));}catch{setSaveState('التخزين على الجهاز غير متاح؛ لا تغلقي الصفحة');}}
    catch(e){setError(e instanceof Error?e.message:'تعذر البدء');}finally{operation.current=false;setBusy(false);}
  }
  async function submit() {
    if(!attempt||operation.current)return;
    operation.current=true;pendingSubmit.current=true;savingVersion.current++;
    setBusy(true);setError('');
    try{await saveQueue.current;const a=await saveFn({data:{id:attempt.id,secret,responses,submit:true}});setAttempt(a);setResponses(a.responses);setConfirm(false);try{localStorage.setItem(storageKey,JSON.stringify({id:a.id,secret}));}catch{/* submission succeeded even when local storage is unavailable */}}
    catch(e){setError(e instanceof Error?e.message:'تعذر التسليم؛ أعيدي المحاولة');setRetrySave(x=>x+1);}
    finally{operation.current=false;pendingSubmit.current=false;setBusy(false);}
  }
  async function refreshResult(){
    if(!attempt||refreshing)return;setRefreshing(true);
    try{const a=await resumeFn({data:{id:attempt.id,secret}});setAttempt(a);setError('');}
    catch(e){setError(e instanceof Error?e.message:'تعذر تحديث النتيجة');}
    finally{setRefreshing(false);}
  }
  const completed = (attempt?.snapshot ?? []).filter(question => {
    const v = responses[question.id];
    if (["matching", "classify", "table"].includes(question.kind)) return Array.isArray(v) && v.length === question.options?.length && v.every(x => x.trim().length > 0);
    return Array.isArray(v) ? v.some(x => x.trim().length > 0) : typeof v === "string" && !!v.trim();
  }).length + (attempt?.reading_items ?? []).filter(item => { const v = responses[item.id]; return typeof v === "string" && !!v.trim(); }).length;
  const totalItems = attempt ? attempt.snapshot.length + attempt.reading_items.length : 0;
  const q = attempt?.snapshot[index];
  return <main className="min-h-dvh min-w-0 bg-background px-3 py-6 sm:px-6 sm:py-10"><div className="mx-auto w-full min-w-0 max-w-3xl">
    <header className="mb-8 flex items-center gap-3 border-b pb-5"><Logo className="size-14 shrink-0" /><div><p className="font-display text-lg font-bold">مقرأة حبل الله المتين</p><h1 className="text-sm text-muted-foreground">الاختبار التجريبي</h1></div></header>
    {error && <div role="alert" className="mb-5 space-y-2 rounded-lg border border-destructive/30 p-4 text-sm text-destructive"><p>{error}</p><Button variant="outline" onClick={() => location.reload()}>إعادة المحاولة</Button></div>}
    {restoring || link.isPending ? <div className="flex justify-center py-16"><Loader2 className="size-7 animate-spin text-primary" /></div> : link.error && !attempt ? <div role="alert" className="py-10 text-center"><p className="font-bold">الرابط غير متاح</p><p className="mt-2 text-sm text-muted-foreground">{link.error.message}</p></div> : attempt?.status === 'submitted' ? <section className="space-y-5 py-10 text-center"><CheckCircle2 className="mx-auto size-14 text-success" /><h2 className="text-2xl font-bold">تم تسليم الاختبار</h2><p>{attempt.student_name}</p><p className="text-sm text-muted-foreground">{attempt.pending > 0 ? `${attempt.pending} إجابة بانتظار مراجعة المعلمة` : `النتيجة: ${attempt.score} من ${attempt.total}`}</p><div className="flex flex-wrap justify-center gap-2"><Button variant="outline" disabled={refreshing} onClick={()=>void refreshResult()}>{refreshing?'جارٍ تحديث النتيجة…':'تحديث النتيجة'}</Button><Button variant="outline" disabled={refreshing} onClick={() => { try{localStorage.removeItem(storageKey);}catch{} setAttempt(null); setResponses({}); setIndex(0); setSaveState('');setError(''); }}>محاولة جديدة</Button></div></section> : !attempt ? <form className="space-y-6" onSubmit={e => { e.preventDefault(); void start(); }}><h2 className="text-2xl font-bold">{LEVEL_TITLES[link.data?.level ?? 0]}</h2><div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">{link.data?.lessons.map(l => <span key={l.id}>{l.title}</span>)}</div><p className="text-sm">{link.data?.count} {link.data?.level === 0 ? 'عنصر قراءة' : 'سؤال'}</p><div className="space-y-2"><Label htmlFor="student-name">اسم الطالبة</Label><Input id="student-name" autoComplete="name" required minLength={2} maxLength={100} value={name} onChange={e => setName(e.target.value)} /></div><Button type="submit" disabled={busy || name.trim().length < 2 || !!error}>{busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowLeft className="size-4" />} بدء الاختبار</Button></form> : attempt.reading_items.length > 0 ? <ReadingRound items={attempt.reading_items} responses={responses} onChange={(id, value) => setResponses(v => ({ ...v, [id]: value }))} onFinish={() => setConfirm(true)} busy={busy} /> : <section className="space-y-6">
      <div className="space-y-3"><div className="flex justify-between text-sm"><span>{attempt.student_name}</span><span>{completed} / {attempt.snapshot.length}</span></div><Progress value={completed / attempt.snapshot.length * 100} /><p className="text-xs text-muted-foreground">المتبقي {attempt.snapshot.length - completed} · {saveState}</p></div>
      {q && <div className="space-y-5 py-3"><div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span>{q.lessonTitle}</span><span>{index + 1} · {KIND_TITLES[q.kind]} · {q.points} درجة</span></div><h2 className="break-words text-xl font-bold leading-9 sm:leading-10">{q.prompt}</h2><ExamAnswer question={q} value={responses[q.id]} disabled={busy} onChange={v => setResponses(current => ({ ...current, [q.id]: v }))} /></div>}
      <div className="flex flex-wrap items-center gap-3 border-t pt-5"><Button variant="outline" disabled={index === 0 || busy} onClick={() => setIndex(i => i - 1)}><ArrowRight className="size-4" /> السابق</Button><Button variant="outline" disabled={index >= attempt.snapshot.length - 1 || busy} onClick={() => setIndex(i => i + 1)}>التالي <ArrowLeft className="size-4" /></Button><Button className="mr-auto" disabled={busy} onClick={() => setConfirm(true)}><Send className="size-4" /> تسليم</Button></div>
    </section>}
    {saveState.includes('تعذر الحفظ')&&attempt?.status==='started'&&<Button variant="outline" disabled={busy} onClick={()=>setRetrySave(x=>x+1)}>إعادة حفظ الإجابات</Button>}
    <AlertDialog open={confirm} onOpenChange={v=>{if(!busy)setConfirm(v);}}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>تسليم الاختبار؟</AlertDialogTitle><AlertDialogDescription>لن تتمكني من تعديل الإجابات بعد التسليم.{attempt && completed < totalItems && ` بقي ${totalItems - completed} ${attempt.reading_items.length ? 'عنصر قراءة' : 'سؤالًا'} دون إجابة.`}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={busy}>العودة للاختبار</AlertDialogCancel><AlertDialogAction disabled={busy} onClick={e => { e.preventDefault(); void submit(); }}>{busy ? 'جارٍ التسليم…' : 'تأكيد التسليم'}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div></main>;
}
