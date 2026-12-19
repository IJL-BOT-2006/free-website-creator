import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ArrowLeft, RotateCcw, Mic, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { isReadingMatch, type ReadingItem } from '@/lib/exam-core';
type SpeechResult = { results: { [key: number]: { [key: number]: { transcript: string }; isFinal: boolean }; length: number }; resultIndex: number };
type SpeechRecognition = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((event: SpeechResult) => void) | null; onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void; abort: () => void };
export function ReadingRound({ items, responses, onChange, onFinish, busy }: { items: ReadingItem[]; responses: Record<string, string | string[]>; onChange: (id: string, value: string) => void; onFinish: () => void; busy: boolean }) {
  const [queue, setQueue] = useState(() => items.filter(i => !String(responses[i.id] ?? '').startsWith('مطابقة مبدئية:')).map(i => i.id)), [round, setRound] = useState(1), [listening, setListening] = useState(false), [heard, setHeard] = useState(''), [message, setMessage] = useState(''), [matched, setMatched] = useState(false), [supported, setSupported] = useState(true), [micFailed, setMicFailed] = useState(false);
  const recognition = useRef<SpeechRecognition | null>(null);
  const remainingInRound = useRef(queue.length);
  function cancelRecognition() {
    const rec = recognition.current;
    recognition.current = null;
    if (rec) { rec.onresult = null; rec.onerror = null; rec.onend = null; try { rec.abort(); } catch { /* already stopped */ } }
  }
  const item = items.find(i => i.id === queue[0]);
  const passed = items.filter(i => String(responses[i.id] ?? '').startsWith('مطابقة مبدئية:')).length;
  useEffect(() => { const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognition; webkitSpeechRecognition?: new () => SpeechRecognition }; setSupported(!!(w.SpeechRecognition || w.webkitSpeechRecognition)); return cancelRecognition; }, []);
  function listen() {
    if (!item || busy || listening) return;
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognition; webkitSpeechRecognition?: new () => SpeechRecognition };
    const Constructor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Constructor) { setSupported(false); setMicFailed(true); setMessage('التعرف على القراءة غير متاح في هذا المتصفح'); return; }
    cancelRecognition();
    let rec: SpeechRecognition;
    try { rec = new Constructor(); } catch { setMicFailed(true); setMessage('تعذر تشغيل المايكروفون'); return; }
    recognition.current = rec; rec.lang = 'ar-SA'; rec.continuous = false; rec.interimResults = false;
    setHeard(''); setMessage(''); setMatched(false); setMicFailed(false);
    rec.onresult = e => { if (recognition.current !== rec) return; const text = e.results[0]?.[0]?.transcript ?? ''; const ok = isReadingMatch(item.text, text); setHeard(text); setMatched(ok); setMessage(ok ? 'الكلمات مطابقة مبدئيًا؛ المراجعة النهائية للمعلمة' : 'لم تتأكد مطابقة القراءة؛ حاولي مرة أخرى'); onChange(item.id, `${ok ? 'مطابقة مبدئية' : 'تحتاج مراجعة'}: ${text}`); };
    rec.onerror = e => { if (recognition.current !== rec) return; setListening(false); setMicFailed(true); setMessage(e.error === 'not-allowed' ? 'لم يُسمح بالمايكروفون؛ اسمحي به ثم أعيدي المحاولة' : 'تعذر سماع قراءة واضحة؛ أعيدي المحاولة'); };
    rec.onend = () => { if (recognition.current === rec) setListening(false); };
    try { rec.start(); setListening(true); } catch { cancelRecognition(); setListening(false); setMicFailed(true); setMessage('تعذر تشغيل المايكروفون'); }
  }
  function next() {
    cancelRecognition(); setListening(false);
    const remaining = queue.slice(1);
    const nextQueue = matched ? remaining : [...remaining, ...(item ? [item.id] : [])];
    setQueue(nextQueue); setMatched(false); setHeard(''); setMessage('');
    remainingInRound.current -= 1;
    if (remainingInRound.current <= 0 && nextQueue.length) { remainingInRound.current = nextQueue.length; setRound(r => r + 1); }
  }
  return <section className="space-y-6"><div className="flex justify-between text-sm"><span>جولة {round}</span><span>{passed} / {items.length}</span></div><Progress value={passed / items.length * 100} />{!item ? <div className="space-y-5 py-10 text-center"><CheckCircle2 className="mx-auto size-12 text-success" /><h2 className="text-xl font-bold">اكتملت جولة القراءة</h2><Button onClick={onFinish} disabled={busy}>تسليم للمعلمة</Button></div> : <><div className="py-8 text-center"><p className="mb-6 text-sm text-muted-foreground">{item.lessonTitle}</p><h2 className="break-words font-display text-3xl font-bold leading-loose sm:text-5xl">{item.text}</h2></div><div className="flex justify-center"><Button size="icon" className="size-20 rounded-full" aria-label={listening ? 'إيقاف الاستماع' : 'بدء القراءة بالمايكروفون'} disabled={!supported || busy} onClick={() => { if (listening) recognition.current?.stop(); else listen(); }}>{listening ? <Square className="size-7" /> : <Mic className="size-8" />}</Button></div>{listening && <p role="status" className="text-center text-sm text-primary">أستمع لقراءتك…</p>}{heard && <p className="text-center text-sm">{heard}</p>}{message && <p role="status" className={`text-center text-sm ${matched ? 'text-success' : 'text-muted-foreground'}`}>{message}</p>}{!supported && <p role="alert" className="text-center text-sm text-destructive">القراءة الصوتية غير متاحة في هذا المتصفح؛ يمكنكِ إرسال المحاولة للمراجعة أو تجربة متصفح آخر.</p>}<div className="flex flex-wrap justify-center gap-3 border-t pt-5"><Button variant="outline" onClick={listen} disabled={!supported || listening || busy}><RotateCcw className="size-4" /> إعادة المحاولة</Button><Button onClick={next} disabled={listening || busy}>{matched ? 'التالي' : 'تجاوز الآن'} <ArrowLeft className="size-4" /></Button></div><p className="text-center text-xs text-muted-foreground">{queue.length} عناصر متبقية · تعود العناصر المتجاوزة إلى نهاية الجولة.</p>{(round > 1 || !supported || micFailed) && <div className="space-y-2 rounded-2xl border bg-muted/30 p-4 text-center"><p className="text-sm text-muted-foreground">إذا لم يتعرّف المتصفح على قراءتك، يمكنكِ إنهاء الجولة وإرسالها للمراجعة. المطابقة النصية لا تثبت صحة النطق أو التجويد. لا تُحفظ تسجيلات صوتية؛ إن تعذرت المطابقة تحتاج المعلمة إلى سماع القراءة مباشرة.</p><Button variant="outline" disabled={busy || listening} onClick={onFinish}>إنهاء وإرسال للمراجعة</Button></div>}</>}</section>;
}
