import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, ChevronDown, NotebookPen, Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useCircles, useStudents } from "@/lib/queries";
import { ATTENDANCE_LABELS, formatDate } from "@/lib/constants";
import { useAuth } from "@/lib/auth";
import { dayName, groupByMonth, monthKey, progressPercent, validateLesson, attendanceForDate, recordAttendanceChanges, verifySavedKeys, ATTENDANCE_STATES, STUDENT_ATTENDANCE_CONFLICT, type RecordAttendanceStatus, type RecordAttendance, type LessonRow } from "@/lib/student-record";
import { EmptyState, PageHeader } from "@/components/page-parts";
import { StudentProgress } from "@/components/student-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_app/records")({
  head: () => ({ meta: [
    { title: "سجل الطالبات — مقرأة حبل الله المتين" },
    { name: "description", content: "سجل شهري لدروس الطالبة وتقدمها في التسميع والمراجعة والواجب والتجويد." },
    { property: "og:title", content: "سجل الطالبات — مقرأة حبل الله المتين" },
    { property: "og:description", content: "متابعة دروس الطالبة ومقارنة تقدمها بنفسها شهرًا بشهر." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: RecordsPage,
});

function ageOf(d?: string | null) {
  if (!d) return "—";
  return `${Math.floor((Date.now() - new Date(d).getTime()) / 3.15576e10)} سنة`;
}
const monthLabel = (k: string) => new Date(`${k}-15T12:00:00`).toLocaleDateString("ar", { month: "long", year: "numeric" });

function RecordsPage() {
  const { data: students = [] } = useStudents();
  const { data: circles = [] } = useCircles(true);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const list = students.filter((s) => s.full_name.includes(q.trim()));
  const student = students.find((s) => s.id === sel);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="سجل الطالبات" description="كل درس في مكانه، وكل تحسّن يظهر بوضوح؛ مقارنة الطالبة تكون بنفسها فقط." />
      {!student ? (
        <div className="mx-auto max-w-2xl">
          <section className="card-luxe relative overflow-hidden p-5 sm:p-7">
            <div aria-hidden className="pattern-arabesque absolute inset-x-0 top-0 h-20 opacity-40" />
            <div className="relative">
              <div className="mb-5 flex items-center gap-3">
                <span className="accent-chip flex size-11 items-center justify-center rounded-2xl"><NotebookPen className="size-5" /></span>
                <div><h2 className="font-display text-lg font-bold">اختاري ملف الطالبة</h2><p className="text-xs text-muted-foreground">ابحثي بالاسم الكامل لفتح رحلتها الدراسية.</p></div>
              </div>
              <div className="relative">
                <Search className="absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input aria-label="البحث باسم الطالبة" value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم الطالبة الكامل" className="h-12 rounded-xl bg-background pr-11" />
              </div>
            </div>
          </section>
          <div className="card-panel mt-4 divide-y divide-border overflow-hidden">
            {list.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">لا توجد طالبة بهذا الاسم.</p>}
            {list.slice(0, 50).map((s) => (
              <button key={s.id} type="button" onClick={() => setSel(s.id)} className="group flex w-full items-center gap-3 px-4 py-4 text-right transition-colors hover:bg-accent/40 sm:px-5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary font-display text-sm font-bold text-secondary-foreground">{s.full_name.trim().charAt(0)}</span>
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{s.full_name}</span><span className="block text-xs text-muted-foreground">{circles.find((c) => c.id === s.circle_id)?.name ?? "بدون حلقة"}</span></span>
                <ArrowRight className="size-4 rotate-180 text-muted-foreground transition-transform group-hover:-translate-x-1" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <StudentRecord student={student} circleName={circles.find((c) => c.id === student.circle_id)?.name ?? "—"} onBack={() => setSel(null)} />
      )}
    </div>
  );
}

type Student = ReturnType<typeof useStudents>["data"] extends (infer T)[] | undefined ? T : never;

function StudentRecord({ student, circleName, onBack }: { student: Student; circleName: string; onBack: () => void }) {
  const qc = useQueryClient();
  const key = ["student_lessons", student.id];
  const { data: rows = [], isLoading, error, refetch } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("student_lessons").select("*").eq("student_id", student.id).order("lesson_date");
      if (error) throw error;
      return data as LessonRow[];
    },
  });
  const attendance = useQuery({
    queryKey: ["record-attendance", student.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("student_attendance")
        .select("session_date, circle_id, status").eq("student_id", student.id);
      if (error) throw error;
      return data as RecordAttendance[];
    },
  });
  const attendanceProps = { attendance: attendance.data ?? [], attendanceReady: attendance.isSuccess && !attendance.isError, circleId: student.circle_id };
  const months = groupByMonth(rows);
  const current = monthKey(new Date().toISOString().slice(0, 10));
  const prevKey = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return monthKey(d.toISOString().slice(0, 10)); })();
  const older = [...months.keys()].filter((k) => k !== current).reverse();

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={onBack} className="-mr-2 text-muted-foreground"><ArrowRight className="size-4" />كل الطالبات</Button>
      <section className="card-luxe relative overflow-hidden p-5 sm:p-7">
        <div aria-hidden className="pattern-arabesque absolute inset-y-0 left-0 w-40 opacity-40" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="gold-ring flex size-16 shrink-0 items-center justify-center rounded-3xl bg-primary font-display text-2xl font-bold text-primary-foreground">{student.full_name.trim().charAt(0)}</div>
          <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-primary">ملف المتابعة الفردية</p><h2 className="mt-1 font-display text-2xl font-extrabold">{student.full_name}</h2><p className="mt-1 text-sm text-muted-foreground">{student.level ?? "المستوى غير محدد"} · {circleName}</p></div>
          <div className="flex items-center gap-2 rounded-xl bg-background/70 px-3 py-2 text-xs text-muted-foreground"><CalendarDays className="size-4 text-primary" />بدأت في {formatDate(student.enrolled_at)}</div>
        </div>
        <dl className="relative mt-6 grid grid-cols-2 gap-3 border-t border-border/70 pt-5 sm:grid-cols-4">
          {[["العمر", ageOf(student.birth_date)], ["تاريخ الميلاد", formatDate(student.birth_date)], ["الحلقة", circleName], ["إجمالي الدروس", String(rows.length)]].map(([l, v]) => <div key={l}><dt className="text-xs text-muted-foreground">{l}</dt><dd className="mt-1 truncate text-sm font-semibold">{v}</dd></div>)}
        </dl>
      </section>

      <StudentProgress rows={months.get(current) ?? []} previous={months.get(prevKey) ?? []} month={monthLabel(current)} />

      {error && <div role="alert" className="flex items-center gap-3 border border-destructive/30 p-4 text-sm text-destructive"><span>تعذر تحميل السجل؛ لا تعدّلي البيانات قبل إعادة المحاولة.</span><Button variant="outline" onClick={() => void refetch()}>إعادة المحاولة</Button></div>}

      {attendance.isError && <p role="alert" className="text-sm text-destructive">تعذر تحميل الحضور، يمكنك <button className="underline" onClick={() => void attendance.refetch()}>إعادة المحاولة</button>.</p>}
      {isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">جارٍ تحميل الدروس…</p> : !error && <MonthTable month={current} title={`${monthLabel(current)} — الشهر الحالي`} rows={months.get(current) ?? []} studentId={student.id} {...attendanceProps} onSaved={() => qc.invalidateQueries({ queryKey: key })} open />}
      {older.map((k) => <MonthTable key={k} month={k} title={monthLabel(k)} rows={months.get(k) ?? []} studentId={student.id} {...attendanceProps} onSaved={() => qc.invalidateQueries({ queryKey: key })} />)}
      {!isLoading && older.length === 0 && <p className="text-center text-xs text-muted-foreground">تُحفظ السنوات المنتهية تلقائيًا في «السجلات القديمة».</p>}
    </div>
  );
}

type Draft = Omit<LessonRow, "id" | "student_id"> & { id?: string; _del?: boolean; _attendance?: RecordAttendanceStatus };
type AreaKey = "recitation" | "revision" | "homework" | "tajweed";
const FIELDS: [AreaKey, string][] = [["recitation", "التسميع"], ["revision", "المراجعة"], ["homework", "الواجب"], ["tajweed", "التجويد"]];
const scoreKey = (k: AreaKey) => `${k}_score` as const;
const emptyDraft = (month: string): Draft => ({ id: crypto.randomUUID(), lesson_date: month === monthKey(new Date().toISOString().slice(0, 10)) ? new Date().toISOString().slice(0, 10) : `${month}-01`, recitation: null, revision: null, homework: null, tajweed: null, note: null, score: null, recitation_score: null, revision_score: null, homework_score: null, tajweed_score: null });

function MonthTable({ month, title, rows, studentId, circleId, attendance, attendanceReady, onSaved, open: initOpen = false }: { month: string; title: string; rows: LessonRow[]; studentId: string; circleId: string | null; attendance: RecordAttendance[]; attendanceReady: boolean; onSaved: () => void; open?: boolean }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(initOpen);
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState<Draft[]>([]);
  const pct = progressPercent(rows);
  const start = () => { setDraft(rows.map((r) => ({ ...r }))); setEdit(true); setOpen(true); };
  const set = (i: number, k: keyof Draft, v: string) => setDraft((d) => d.map((r, j) => {
    if (j !== i) return r;
    const next = { ...r, [k]: String(k).endsWith("score") ? (v === "" ? null : Number(v)) : v || null };
    if (k === "lesson_date") delete next._attendance;
    return next;
  }));

  const save = useMutation({
    mutationFn: async () => {
      for (const r of draft.filter((r) => !r._del)) validateLesson({ ...r, id: r.id ?? "", student_id: studentId }, month);
      const changes = recordAttendanceChanges(draft, attendance, circleId);
      if (changes.length) {
        if (!attendanceReady || !circleId || !profile?.id) throw new Error("تعذر التحقق من التحضير أو الحلقة");
        const { data, error } = await supabase.from("student_attendance").upsert(
          changes.map(change => ({ ...change, circle_id: circleId, student_id: studentId, recorded_by: profile.id })),
          { onConflict: STUDENT_ATTENDANCE_CONFLICT },
        ).select('session_date');
        if (error) throw new Error("تعذر حفظ الحضور: " + error.message);
        verifySavedKeys(changes.map(r => r.session_date), data?.map(r => r.session_date), "الحضور");
        void qc.invalidateQueries({ queryKey: ["record-attendance", studentId] });
        void qc.invalidateQueries({ queryKey: ["attendance"] });
        void qc.invalidateQueries({ queryKey: ["attendance-history"] });
        void qc.invalidateQueries({ queryKey: ["student-attendance-rates"] });
      }
      try {
      const dels = draft.flatMap((r) => r._del && r.id && rows.some(old => old.id === r.id) ? [r.id] : []);
      const keep = draft.filter((r) => !r._del).map(r => ({
        id: r.id!, student_id: studentId, lesson_date: r.lesson_date,
        recitation: r.recitation, revision: r.revision, homework: r.homework, tajweed: r.tajweed,
        note: r.note, score: r.score,
        recitation_score: r.recitation_score ?? null, revision_score: r.revision_score ?? null,
        homework_score: r.homework_score ?? null, tajweed_score: r.tajweed_score ?? null,
      }));
      // A new draft has a stable UUID, so a failed network response can be retried without duplicate inserts.
      if (keep.length) {
        const { data, error } = await supabase.from("student_lessons").upsert(keep, { onConflict: "id" }).select("id");
        if (error) throw error;
        verifySavedKeys(keep.map(r => r.id), data?.map(r => r.id), "الدروس");
      }
      // Delete last; scope to this student and only rows previously loaded.
      if (dels.length) {
        const { data, error } = await supabase.from("student_lessons").delete().eq("student_id", studentId).in("id", dels).select("id");
        if (error) throw error;
        verifySavedKeys(dels, data?.map(r => r.id), "حذف الدروس");
      }
      } catch (error) {
        if (changes.length) throw new Error("حُفظ التحضير، لكن تعذر حفظ سجل الدروس؛ أعيدي المحاولة.");
        throw error;
      }
    },
    onSuccess: () => { toast.success("حُفظ سجل الشهر"); setEdit(false); onSaved(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const shown: Draft[] = useMemo(() => (edit ? draft : rows), [edit, draft, rows]);
  const visible = shown.filter((r) => !r._del);
  const attendanceField = (r: Draft, i: number) => {
    const info = attendanceForDate(attendance, r.lesson_date, circleId);
    const value = r._attendance ?? info.status ?? "";
    if (!attendanceReady) return <span className="text-xs text-muted-foreground">تعذر عرض الحالة أو جارٍ تحميلها</span>;
    if (edit && info.editable && profile?.id) return (
      <select aria-label="الحضور والغياب" className="h-9 w-full min-w-[135px] rounded-md border border-input bg-background px-2 text-sm" value={value}
        disabled={save.isPending} onChange={(e) => {
          const status = e.target.value as RecordAttendanceStatus;
          setDraft(d => d.map((row, j) => j === i ? { ...row, _attendance: status } : row));
        }}>
        <option value="" disabled>غير مسجّل</option>
        {ATTENDANCE_STATES.map(status => <option key={status} value={status}>{ATTENDANCE_LABELS[status]}</option>)}
      </select>
    );
    return <span className={value === "present" ? "text-success font-semibold" : value === "excused" ? "text-warning font-semibold" : value === "unexcused" ? "text-destructive font-semibold" : "text-muted-foreground"}>
      {info.ambiguous ? "أكثر من حلقة" : value ? ATTENDANCE_LABELS[value] : "غير مسجّل"}
      {!info.editable && info.status && <small className="block text-muted-foreground">حلقة سابقة</small>}
    </span>;
  };

  return (
    <section className="card-panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-secondary/35 px-4 py-3">
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex min-w-0 flex-1 items-center gap-2 text-right">
          <ChevronDown className={`size-4 shrink-0 text-primary transition-transform ${open ? "" : "-rotate-90"}`} />
          <span className="truncate font-display font-bold">{title}</span>
          <span className="rounded-full bg-background px-2.5 py-1 text-[11px] text-muted-foreground shadow-sm">{rows.length} دروس{pct !== null ? ` · ${pct}٪` : ""}</span>
        </button>
        {edit ? <><Button size="sm" variant="ghost" disabled={save.isPending} onClick={() => setEdit(false)}><X className="size-4" />إلغاء</Button><Button size="sm" onClick={() => save.mutate()} disabled={save.isPending}><Save className="size-4" />{save.isPending ? "جارٍ الحفظ" : "حفظ"}</Button></> : <Button size="sm" variant="outline" onClick={start}><Pencil className="size-4" />تعديل</Button>}
      </div>
      {open && <>
        <div className="hidden overflow-x-auto lg:block">
          <table className="table-elegant w-full min-w-[1220px] text-sm">
            <thead><tr><th className="w-36">الحضور والغياب</th><th className="w-32">التاريخ</th><th className="w-20">اليوم</th>{FIELDS.map(([, l]) => <th key={l}>{l}</th>)}<th className="w-20">التقييم /١٠</th><th>الملاحظة</th>{edit && <th className="w-10" />}</tr></thead>
            <tbody>
              {visible.length === 0 && <tr><td colSpan={edit ? 10 : 9}><EmptyState title="لا دروس مسجّلة" description="اضغطي «تعديل» ثم «درس جديد»." /></td></tr>}
              {shown.map((r, i) => r._del ? null : <tr key={r.id ?? `n${i}`}>
                <td>{attendanceField(r, i)}</td>
                <td>{edit ? <Input aria-label="تاريخ الدرس" type="date" value={r.lesson_date} onChange={(e) => set(i, "lesson_date", e.target.value)} className="h-9" /> : formatDate(r.lesson_date)}</td>
                <td className="text-muted-foreground">{r.lesson_date ? dayName(r.lesson_date) : ""}</td>
                {FIELDS.map(([k]) => <td key={k}>{edit ? <div className="flex gap-1"><Input aria-label={k} value={(r[k] as string) ?? ""} onChange={(e) => set(i, k, e.target.value)} className="h-9 min-w-0" placeholder="ما أُنجز" /><Input type="number" min={0} max={10} step={0.5} aria-label={`تقييم ${k}`} value={r[scoreKey(k)] ?? ""} onChange={(e) => set(i, scoreKey(k), e.target.value)} className="h-9 w-16 shrink-0" placeholder="/١٠" /></div> : <div className="flex items-center justify-between gap-2"><span>{(r[k] as string) || "—"}</span>{r[scoreKey(k)] != null && <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{r[scoreKey(k)]}/١٠</span>}</div>}</td>)}
                <td>{edit ? <Input aria-label="التقييم العام" type="number" min={0} max={10} step={0.5} value={r.score ?? ""} onChange={(e) => set(i, "score", e.target.value)} className="h-9" /> : r.score ?? "—"}</td>
                <td>{edit ? <Input aria-label="الملاحظة" value={r.note ?? ""} onChange={(e) => set(i, "note", e.target.value)} className="h-9" /> : r.note || "—"}</td>
                {edit && <td><Button type="button" variant="ghost" size="icon" aria-label="حذف الدرس" onClick={() => setDraft((d) => d.map((x, j) => (j === i ? { ...x, _del: true } : x)))}><Trash2 className="size-4 text-destructive" /></Button></td>}
              </tr>)}
            </tbody>
          </table>
        </div>

        <div className="divide-y divide-border lg:hidden">
          {visible.length === 0 && <div className="p-4"><EmptyState title="لا دروس مسجّلة" description="اضغطي «تعديل» ثم «درس جديد»." /></div>}
          {shown.map((r, i) => r._del ? null : <article key={r.id ?? `m${i}`} className="space-y-4 p-4">
            <div className="rounded-xl bg-muted/45 p-3"><p className="mb-1 text-xs font-semibold text-muted-foreground">الحضور والغياب</p>{attendanceField(r, i)}</div>
            <div className="flex items-center gap-3">
              <span className="accent-chip flex size-10 shrink-0 items-center justify-center rounded-xl"><CalendarDays className="size-4" /></span>
              <div className="min-w-0 flex-1">{edit ? <Input aria-label="تاريخ الدرس" type="date" value={r.lesson_date} onChange={(e) => set(i, "lesson_date", e.target.value)} /> : <><p className="font-semibold">{formatDate(r.lesson_date)}</p><p className="text-xs text-muted-foreground">{dayName(r.lesson_date)}</p></>}</div>
              {!edit && r.score != null && <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{r.score}/١٠</span>}
              {edit && <Button variant="ghost" size="icon" aria-label="حذف الدرس" onClick={() => setDraft((d) => d.map((x, j) => (j === i ? { ...x, _del: true } : x)))}><Trash2 className="size-4 text-destructive" /></Button>}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {FIELDS.map(([k, label]) => <div key={k} className="rounded-xl bg-muted/45 p-3"><div className="mb-2 flex items-center justify-between gap-2"><p className="text-xs font-semibold text-muted-foreground">{label}</p>{!edit && r[scoreKey(k)] != null && <span className="text-xs font-bold text-primary">{r[scoreKey(k)]}/١٠</span>}</div>{edit ? <div className="space-y-2"><Input aria-label={label} value={(r[k]) ?? ""} onChange={(e) => set(i, k, e.target.value)} placeholder="ما أُنجز" className="bg-background" /><Input type="number" min={0} max={10} step={0.5} aria-label={`تقييم ${label}`} value={r[scoreKey(k)] ?? ""} onChange={(e) => set(i, scoreKey(k), e.target.value)} placeholder="التقييم من ١٠" className="bg-background" /></div> : <p className="text-sm leading-6">{r[k] || "—"}</p>}</div>)}
            </div>
            <div className="grid gap-3 sm:grid-cols-2"><div><p className="mb-1 text-xs font-semibold text-muted-foreground">التقييم العام</p>{edit ? <Input aria-label="التقييم العام" type="number" min={0} max={10} step={0.5} value={r.score ?? ""} onChange={(e) => set(i, "score", e.target.value)} placeholder="من ١٠" /> : <p className="text-sm">{r.score ?? "—"}</p>}</div><div><p className="mb-1 text-xs font-semibold text-muted-foreground">الملاحظة</p>{edit ? <Input aria-label="الملاحظة" value={r.note ?? ""} onChange={(e) => set(i, "note", e.target.value)} /> : <p className="text-sm leading-6">{r.note || "—"}</p>}</div></div>
          </article>)}
        </div>
        {edit && <button type="button" disabled={save.isPending} onClick={() => setDraft((d) => [...d, emptyDraft(month)])} className="flex w-full items-center justify-center gap-2 border-t border-dashed border-border bg-accent/20 py-4 text-sm font-semibold text-primary transition-colors hover:bg-accent/40"><Plus className="size-4" />إضافة درس في {monthLabel(month)}</button>}
      </>}
    </section>
  );
}
