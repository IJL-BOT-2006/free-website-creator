import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Archive, FileText, Search } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { PageHeader, EmptyState } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_app/old-records")({
  head: () => ({ meta: [{ title: "السجلات القديمة — مقرأة حبل الله المتين" }, { name: "description", content: "ملفات المتابعة السنوية المحفوظة لطالبات المقرأة." }, { property: "og:title", content: "السجلات القديمة — مقرأة حبل الله المتين" }, { property: "og:description", content: "أرشيف سنوي خاص لدروس الطالبات وتقييماتهن." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: OldRecords,
});

type ArchiveRow = { id: string; student_id: string; year: number; student_name: string; lesson_count: number; file_path: string; file_size: number; generated_at: string };

function OldRecords() {
  const [q, setQ] = useState("");
  const { data = [], isLoading, error, refetch } = useQuery({
    queryKey: ["student_archives"],
    queryFn: async () => {
      const { data, error } = await supabase.from("student_archives").select("*").order("year", { ascending: false }).order("student_name");
      if (error) throw error;
      return data as unknown as ArchiveRow[];
    },
  });
  const years = useMemo(() => {
    const m = new Map<number, ArchiveRow[]>();
    for (const r of data.filter((r) => r.student_name.includes(q.trim()))) m.set(r.year, [...(m.get(r.year) ?? []), r]);
    return [...m.entries()];
  }, [data, q]);

  async function open(r: ArchiveRow) {
    const { data: s, error } = await supabase.storage.from("student-archives").createSignedUrl(r.file_path, 300);
    if (error || !s) { toast.error("تعذر فتح الملف"); return; }
    window.open(s.signedUrl, "_blank", "noopener");
  }

  return (
    <div>
      <PageHeader title="السجلات القديمة" description="عند انتهاء كل سنة يُحفظ سجل كل طالبة تلقائيًا كملف PDF هنا، بلا أي متابعة منكِ." />
      {error && <div role="alert" className="mb-5 flex items-center gap-3 text-sm text-destructive"><span>تعذر تحميل الملفات المحفوظة</span><Button variant="outline" onClick={() => void refetch()}>إعادة المحاولة</Button></div>}
      <div className="relative mb-5 max-w-md">
        <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="البحث في السجلات القديمة" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحثي باسم الطالبة" className="pr-9" />
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground">جارٍ التحميل…</p> : years.length === 0 ? (
        <EmptyState title="لا سجلات محفوظة بعد" description="تظهر هنا سجلات السنوات المنتهية تلقائيًا." />
      ) : years.map(([year, rows]) => (
        <section key={year} className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><Archive className="size-5 text-primary" />سجلات {year}<span className="rounded-full bg-accent px-2 py-0.5 text-xs font-normal">{rows.length} طالبة</span></h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((r) => (
              <div key={r.id} className="card-elegant grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-4">
                <FileText className="size-7 text-primary" />
                <div className="min-w-0"><p className="truncate font-semibold">{r.student_name}</p><p className="text-xs text-muted-foreground">{r.lesson_count} درس · {Math.max(1, Math.round(r.file_size / 1024))} ك.ب</p></div>
                <Button size="sm" variant="outline" onClick={() => open(r)}>فتح</Button>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
