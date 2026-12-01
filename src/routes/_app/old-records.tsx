import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Archive, Download } from "lucide-react";
import { toast } from "sonner";
import JSZip from "jszip";

import { supabase } from "@/integrations/supabase/client";
import { useStudents } from "@/lib/queries";
import { toCsv, type LessonRow } from "@/lib/student-record";
import { PageHeader } from "@/components/page-parts";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/old-records")({
  head: () => ({ meta: [{ title: "السجلات القديمة — مقرأة حبل الله المتين" }] }),
  component: OldRecords,
});

function OldRecords() {
  const { data: students = [] } = useStudents();
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 6 }, (_, i) => thisYear - 1 - i);
  const [busy, setBusy] = useState<number | null>(null);

  async function download(year: number) {
    setBusy(year);
    try {
      const { data, error } = await supabase.from("student_lessons").select("*")
        .gte("lesson_date", `${year}-01-01`).lte("lesson_date", `${year}-12-31`).order("lesson_date");
      if (error) throw error;
      if (!data?.length) { toast.info(`لا توجد سجلات لعام ${year}`); return; }
      const zip = new JSZip();
      const by = new Map<string, LessonRow[]>();
      for (const r of data as LessonRow[]) by.set(r.student_id, [...(by.get(r.student_id) ?? []), r]);
      for (const [id, rows] of by) {
        const name = students.find((s) => s.id === id)?.full_name ?? id;
        zip.file(`${name.replace(/[\\/:*?"<>|]/g, "-")}.csv`, toCsv(rows));
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `سجلات-${year}.zip`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(null); }
  }

  return (
    <div>
      <PageHeader title="السجلات القديمة" description="كل سنة منتهية تُجمع سجلات طالباتها في ملف مضغوط، ملف لكل طالبة يفتح في Excel." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {years.map((y) => (
          <div key={y} className="card-elegant flex items-center gap-4 rounded-2xl p-5">
            <Archive className="size-8 shrink-0 text-primary" />
            <div className="min-w-0 flex-1"><p className="font-display text-lg font-bold">سجلات {y}</p></div>
            <Button size="sm" variant="outline" disabled={busy === y} onClick={() => download(y)}>
              <Download className="size-4" />{busy === y ? "جارٍ…" : "تنزيل"}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
