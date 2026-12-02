import { ArrowDownRight, ArrowUpRight, Minus, BookOpen, RotateCcw, ClipboardCheck, AudioLines } from 'lucide-react';
import { ProgressRing } from './mini-charts';
import { RECORD_AREAS, areaProgress, progressPercent, type LessonRow } from '@/lib/student-record';

const icons = [BookOpen, RotateCcw, ClipboardCheck, AudioLines];
export function StudentProgress({ rows, previous, month }: { rows: LessonRow[]; previous: LessonRow[]; month: string }) {
  const overall = progressPercent(rows), before = progressPercent(previous);
  const delta = overall != null && before != null ? overall - before : null;
  return <section className="space-y-6 border-y border-border py-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-xs font-semibold text-primary">رحلة الطالبة · {month}</p><h2 className="mt-1 font-display text-xl font-bold">تقدّمها، مقارنةً بنفسها</h2></div>
      <span className="flex items-center gap-2 text-sm text-muted-foreground"><BookOpen className="size-4" />{rows.length} درس مسجّل</span>
    </div>
    <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <div className="flex items-center gap-4 lg:border-l lg:border-border lg:pl-6">
        {overall != null ? <ProgressRing value={overall} size={86} stroke={6} tone="var(--primary)" /> : <div className="flex size-[86px] shrink-0 items-center justify-center rounded-full border-4 border-muted text-xl text-muted-foreground">—</div>}
        <div className="min-w-0"><p className="text-sm font-semibold">التقييم العام</p><p className="mt-1 text-xs leading-6 text-muted-foreground">{overall == null ? 'لم يُسجّل تقييم بعد' : `${rows.filter(r => r.score != null).length} درسًا مقيّمًا`}</p>{delta != null && <p className={`mt-1 text-xs font-medium ${delta > 0 ? 'text-success' : delta < 0 ? 'text-destructive' : 'text-muted-foreground'}`}>{delta > 0 ? `تحسّن ${delta} نقطة` : delta < 0 ? `انخفاض ${Math.abs(delta)} نقطة` : 'ثبات التقييم'}<span className="block font-normal text-muted-foreground">عن الشهر السابق</span></p>}</div>
      </div>
      <div className="grid gap-x-7 gap-y-5 sm:grid-cols-2">
        {RECORD_AREAS.map((area, index) => {
          const value = areaProgress(rows, area.score), old = areaProgress(previous, area.score);
          const diff = value != null && old != null ? value - old : null;
          const Icon = icons[index] ?? BookOpen;
          return <div key={area.key} className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-sm"><span className="flex items-center gap-2 font-semibold"><Icon className="size-4 text-muted-foreground" />{area.label}</span><span className="font-display font-bold">{value == null ? '—' : `${value}٪`}</span></div>
            <div className="relative h-2.5 overflow-hidden rounded-full bg-muted" role="meter" aria-label={`تقدم ${area.label}`} aria-valuemin={0} aria-valuemax={100} {...(value == null ? {} : { 'aria-valuenow': value })}>
              {value != null && <div className={`h-full rounded-full ${area.tone}`} style={{ width: `${value}%` }} />}
              {old != null && <span className="absolute inset-y-0 w-0.5 bg-foreground/50" style={{ right: `${old}%` }} />}
            </div>
            <p className={`flex min-h-5 items-center gap-1 text-xs ${diff != null && diff > 0 ? 'text-success' : diff != null && diff < 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
              {diff == null ? value == null ? 'لا تقييم لهذا المجال' : 'لا تقييم سابق للمقارنة' : <>{diff > 0 ? <ArrowUpRight className="size-3.5" /> : diff < 0 ? <ArrowDownRight className="size-3.5" /> : <Minus className="size-3.5" />}{diff > 0 ? `تحسّن ${diff}` : diff < 0 ? `انخفض ${Math.abs(diff)}` : 'ثابت'}{diff !== 0 ? ' نقطة عن الشهر السابق' : ''}</>}
            </p>
          </div>;
        })}
      </div>
    </div>
    {rows.some(r => r.note) && <div className="border-r-2 border-primary/40 pr-4"><p className="mb-1 text-xs font-semibold text-muted-foreground">آخر ملاحظة للمعلمة</p><p className="whitespace-pre-wrap text-sm leading-7">{[...rows].reverse().find(r => r.note)?.note}</p></div>}
  </section>;
}