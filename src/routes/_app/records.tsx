import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Pencil, Plus, Save, Search, Trash2, TrendingDown, TrendingUp, X } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useCircles, useStudents } from "@/lib/queries";
import { formatDate } from "@/lib/constants";
import { dayName, groupByMonth, monthKey, progressPercent, type LessonRow } from "@/lib/student-record";
import { EmptyState, PageHeader } from "@/components/page-parts";
import { ProgressRing } from "@/components/mini-charts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_app/records")({
  head: () => ({ meta: [{ title: "سجل الطالبات — مقرأة حبل الله المتين" }] }),
  component: RecordsPage,
});

function ageOf(d?: string | null) {
  if (!d) return "—";
  return `${Math.floor((Date.now() - new Date(d).getTime()) / 3.15576e10)} سنة`;
}
const monthLabel = (k: string) => new Date(`${k}-15`).toLocaleDateString("ar", { month: "long", year: "numeric" });

function RecordsPage() {
  const { data: students = [] } = useStudents();
  const { data: circles = [] } = useCircles(true);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const list = students.filter((s) => s.full_name.includes(q.trim()));
  const student = students.find((s) => s.id === sel);

  return (
    <div>
      <PageHeader title="سجل الطالبات" description="متابعة دروس كل طالبة شهرًا بشهر، ونسبة تقدّمها مقارنة بالشهر الماضي." />
      {!student ? (
        <div className="mx-auto max-w-xl">
          <div className="relative mb-3">
            <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اكتبي اسم الطالبة" className="pr-9" />
          </div>
          <div className="card-elegant divide-y divide-border overflow-hidden rounded-2xl">
            {list.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">لا توجد نتائج</p>}
            {list.map((s) => (
              <button key={s.id} type="button" onClick={() => setSel(s.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-right transition-colors hover:bg-accent/50">
                <span className="font-medium">{s.full_name}</span>
                <span className="text-xs text-muted-foreground">{circles.find((c) => c.id === s.circle_id)?.name ?? "بدون حلقة"}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <StudentRecord
          student={student}
          circleName={circles.find((c) => c.id === student.circle_id)?.name ?? "—"}
          onBack={() => setSel(null)}
        />
      )}
    </div>
  );
}

type Student = ReturnType<typeof useStudents>["data"] extends (infer T)[] | undefined ? T : never;

function StudentRecord({ student, circleName, onBack }: { student: Student; circleName: string; onBack: () => void }) {
  const qc = useQueryClient();
  const since = new Date(); since.setFullYear(since.getFullYear() - 1); since.setDate(1);
  const key = ["student_lessons", student.id];
  const { data: rows = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("student_lessons").select("*")
        .eq("student_id", student.id).gte("lesson_date", since.toISOString().slice(0, 10)).order("lesson_date");
      if (error) throw error;
      return data as LessonRow[];
    },
  });
  const months = groupByMonth(rows);
  const current = monthKey(new Date().toISOString().slice(0, 10));
  const prevKey = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return monthKey(d.toISOString().slice(0, 10)); })();
  const cur = progressPercent(months.get(current) ?? []);
  const prev = progressPercent(months.get(prevKey) ?? []);
  const older = [...months.keys()].filter((k) => k !== current).reverse();

  return (
    <div className="space-y-6">
      <button type="button" onClick={onBack} className="text-sm text-primary hover:underline">← كل الطالبات</button>
      <section className="card-elegant grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border sm:grid-cols-4">
        {[["اسم الطالبة", student.full_name], ["العمر", ageOf(student.birth_date)], ["الميلاد", formatDate(student.birth_date)],
          ["المستوى", student.level ?? "—"], ["الحلقة", circleName], ["تاريخ البدء", formatDate(student.enrolled_at)]].map(([l, v]) => (
          <div key={l} className="bg-card px-4 py-3">
            <p className="text-xs text-muted-foreground">{l}</p>
            <p className="mt-0.5 truncate font-semibold">{v}</p>
          </div>
        ))}
      </section>

      <section className="card-elegant flex flex-wrap items-center gap-6 rounded-2xl p-5">
        <ProgressRing value={cur ?? 0} size={84} />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">نسبة تقدّم هذا الشهر</p>
          <p className="font-display text-2xl font-extrabold">{cur === null ? "لا تقييم بعد" : `${cur}٪`}</p>
          {cur !== null && prev !== null && (
            <p className={`mt-1 flex items-center gap-1 text-sm ${cur >= prev ? "text-success" : "text-destructive"}`}>
              {cur >= prev ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
              {cur >= prev ? "تحسّنت" : "تراجعت"} {Math.abs(cur - prev)}٪ عن الشهر الماضي ({prev}٪)
            </p>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{(months.get(current) ?? []).length} درس هذا الشهر</p>
      </section>

      {isLoading ? <p className="text-sm text-muted-foreground">جارٍ التحميل…</p> : (
        <MonthTable title={`${monthLabel(current)} — الشهر الحالي`} rows={months.get(current) ?? []} studentId={student.id}
          onSaved={() => qc.invalidateQueries({ queryKey: key })} open />
      )}
      {older.map((k) => (
        <MonthTable key={k} title={monthLabel(k)} rows={months.get(k) ?? []} studentId={student.id}
          onSaved={() => qc.invalidateQueries({ queryKey: key })} />
      ))}
      {!isLoading && older.length === 0 && <p className="text-center text-xs text-muted-foreground">السجلات الأقدم من سنة تُحفظ في «السجلات القديمة».</p>}
    </div>
  );
}

type Draft = Omit<LessonRow, "id" | "student_id"> & { id?: string; _del?: boolean };
const FIELDS: ["recitation" | "revision" | "homework" | "tajweed", string][] = [["recitation", "التسميع"], ["revision", "المراجعة"], ["homework", "الواجب"], ["tajweed", "التجويد"]];

function MonthTable({ title, rows, studentId, onSaved, open: initOpen = false }:
  { title: string; rows: LessonRow[]; studentId: string; onSaved: () => void; open?: boolean }) {
  const [open, setOpen] = useState(initOpen);
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState<Draft[]>([]);
  const pct = progressPercent(rows);
  const start = () => { setDraft(rows.map((r) => ({ ...r }))); setEdit(true); setOpen(true); };
  const set = (i: number, k: keyof Draft, v: string) =>
    setDraft((d) => d.map((r, j) => (j === i ? { ...r, [k]: k === "score" ? (v === "" ? null : Number(v)) : v || null } : r)));

  const save = useMutation({
    mutationFn: async () => {
      for (const r of draft) {
        if (r.score !== null && (r.score < 0 || r.score > 10)) throw new Error("التقييم بين ٠ و١٠");
        if (!r.lesson_date) throw new Error("التاريخ مطلوب");
      }
      const dels = draft.filter((r) => r._del && r.id).map((r) => r.id!);
      if (dels.length) { const { error } = await supabase.from("student_lessons").delete().in("id", dels); if (error) throw error; }
      const keep = draft.filter((r) => !r._del).map(({ _del, ...r }) => ({ ...r, student_id: studentId }));
      const upd = keep.filter((r) => r.id), ins = keep.filter((r) => !r.id).map(({ id, ...r }) => r);
      if (upd.length) { const { error } = await supabase.from("student_lessons").upsert(upd); if (error) throw error; }
      if (ins.length) { const { error } = await supabase.from("student_lessons").insert(ins); if (error) throw error; }
    },
    onSuccess: () => { toast.success("تم حفظ السجل"); setEdit(false); onSaved(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const shown: Draft[] = useMemo(() => (edit ? draft : rows), [edit, draft, rows]);

  return (
    <section className="card-elegant overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex min-w-0 flex-1 items-center gap-2 text-right">
          <ChevronDown className={`size-4 shrink-0 transition-transform ${open ? "" : "-rotate-90"}`} />
          <span className="truncate font-display font-bold">{title}</span>
          <span className="rounded-full bg-accent px-2 py-0.5 text-xs">{rows.length} درس{pct !== null ? ` · ${pct}٪` : ""}</span>
        </button>
        {edit ? (
          <>
            <Button size="sm" variant="ghost" onClick={() => setEdit(false)}><X className="size-4" />إلغاء</Button>
            <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending}><Save className="size-4" />حفظ</Button>
          </>
        ) : (
          <Button size="sm" variant="outline" onClick={start}><Pencil className="size-4" />تعديل</Button>
        )}
      </div>
      {open && (
        <div className="overflow-x-auto">
          <table className="table-elegant w-full min-w-[820px] text-sm">
            <thead><tr>
              <th className="w-32">التاريخ</th><th className="w-20">اليوم</th>
              {FIELDS.map(([, l]) => <th key={l}>{l}</th>)}
              <th className="w-20">التقييم /١٠</th><th>الملاحظة</th>{edit && <th className="w-10" />}
            </tr></thead>
            <tbody>
              {shown.length === 0 && !edit && (
                <tr><td colSpan={8}><EmptyState title="لا دروس مسجّلة" description="اضغطي «تعديل» ثم «درس جديد»." /></td></tr>
              )}
              {shown.map((r, i) => (r as Draft)._del ? null : (
                <tr key={r.id ?? `n${i}`}>
                  <td>{edit ? <Input type="date" value={r.lesson_date} onChange={(e) => set(i, "lesson_date", e.target.value)} className="h-8" /> : formatDate(r.lesson_date)}</td>
                  <td className="text-muted-foreground">{r.lesson_date ? dayName(r.lesson_date) : ""}</td>
                  {FIELDS.map(([k]) => (
                    <td key={k}>{edit ? <Input value={(r[k] as string) ?? ""} onChange={(e) => set(i, k, e.target.value)} className="h-8" /> : (r[k] as string) || "—"}</td>
                  ))}
                  <td>{edit ? <Input type="number" min={0} max={10} step={0.5} value={r.score ?? ""} onChange={(e) => set(i, "score", e.target.value)} className="h-8" /> : r.score ?? "—"}</td>
                  <td>{edit ? <Input value={r.note ?? ""} onChange={(e) => set(i, "note", e.target.value)} className="h-8" /> : r.note || "—"}</td>
                  {edit && <td><button type="button" aria-label="حذف الدرس" onClick={() => setDraft((d) => d.map((x, j) => (j === i ? { ...x, _del: true } : x)))}><Trash2 className="size-4 text-destructive" /></button></td>}
                </tr>
              ))}
            </tbody>
          </table>
          {edit && (
            <button type="button" onClick={() => setDraft((d) => [...d, { lesson_date: new Date().toISOString().slice(0, 10), recitation: null, revision: null, homework: null, tajweed: null, note: null, score: null }])}
              className="flex w-full items-center justify-center gap-2 border-t border-dashed border-border py-3 text-sm text-primary hover:bg-accent/40">
              <Plus className="size-4" />درس جديد
            </button>
          )}
        </div>
      )}
    </section>
  );
}
