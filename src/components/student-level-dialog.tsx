import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/constants";
import { studentLevelIndex, STUDENT_LEVELS, promotionTargets, parseCompletionScore } from "@/lib/student-levels";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Student = { id: string; full_name: string; level: string | null; status: string };
type Circle = { id: string; name: string; level: string | null; status: string; archived: boolean };

export function StudentLevelDialog({ student, circles, canApprove, onClose }: { student: Student; circles: Circle[]; canApprove: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const targets = promotionTargets(student.level);
  const [next, setNext] = useState(String(targets[0]?.index ?? ""));
  const [circle, setCircle] = useState("none");
  const [score, setScore] = useState("");
  const [confirm, setConfirm] = useState(false);
  const target = targets.find(t => String(t.index) === next);
  const choices = circles.filter(c => !c.archived && c.status === "active" && studentLevelIndex(c.level) === Number(next));
  const history = useQuery({
    queryKey: ["student-level-completions", student.id],
    queryFn: async () => {
      const { data,error } = await supabase.from("student_level_completions").select("*").eq("student_id",student.id).order("level_index");
      if (error) throw error;
      return data;
    },
  });
  const approve = useMutation({
    mutationFn: async () => {
      if (!canApprove || !target || !student.level || !history.isSuccess) throw new Error("تعذر التحقق من مستوى الطالبة");
      const { error } = await supabase.rpc("promote_student_level", {
        _student_id:student.id, _expected_level:student.level, _next_index:target.index, _circle_id:circle==="none"?null:circle, _score:parseCompletionScore(score)
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({queryKey:["students"]}),qc.invalidateQueries({queryKey:["student-level-completions",student.id]})]);
      toast.success("تم اعتماد إنجاز المستوى وتحديث بيانات الطالبة");
      onClose();
    },
    onError: (e:Error) => { setConfirm(false); toast.error(e.message); },
  });
  return <Dialog open onOpenChange={open=>{if(!open&&!approve.isPending)onClose()}}>
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader><DialogTitle>المسيرة الدراسية — {student.full_name}</DialogTitle><DialogDescription>المستوى الحالي والمستويات المنجزة المعتمدة</DialogDescription></DialogHeader>
      <section className="rounded-xl border bg-primary/5 p-4"><p className="text-xs text-muted-foreground">المستوى الحالي</p><p className="mt-1 font-bold text-primary">{STUDENT_LEVELS[studentLevelIndex(student.level)] ?? student.level ?? "لم يُحدّد"}</p></section>
      <section className="space-y-2">
        <h3 className="font-bold">المستويات المنجزة</h3>
        {history.isPending ? <p className="text-sm text-muted-foreground">جارٍ تحميل السجل…</p> : history.isError ? <div role="alert" className="space-y-2 text-sm text-destructive"><p>تعذر تحميل سجل الإنجازات.</p><Button variant="outline" onClick={()=>void history.refetch()}>إعادة المحاولة</Button></div> : history.data.length===0 ? <p className="text-sm text-muted-foreground">لا توجد مستويات منجزة مسجّلة بعد.</p> : history.data.map(row=><div key={row.id} className="flex items-start gap-3 rounded-xl border p-3"><CheckCircle2 className="mt-1 size-5 shrink-0 text-success"/><div><p className="font-semibold">{row.completed_level}</p><p className="text-xs text-muted-foreground">{formatDate(row.completed_at)}{row.score!=null?` · ${row.score}٪`:""}</p><p className="mt-1 text-xs">انتقلت إلى: {row.next_level}</p></div></div>)}
      </section>
      {canApprove&&student.status!=="expelled"&&target&&history.isSuccess&&<section className="space-y-3 rounded-xl border p-4">
        <h3 className="font-bold">اعتماد الإنجاز والانتقال</h3>
        <div className="space-y-1"><Label>المستوى الجديد</Label><Select value={next} onValueChange={v=>{setNext(v);setCircle("none");setConfirm(false)}} disabled={approve.isPending}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{targets.map(t=><SelectItem key={t.index} value={String(t.index)}>{t.label}</SelectItem>)}</SelectContent></Select></div>
        {Number(next)<STUDENT_LEVELS.length&&<div className="space-y-1"><Label>الحلقة الجديدة</Label><Select value={circle} onValueChange={v=>{setCircle(v);setConfirm(false)}} disabled={approve.isPending}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="none">بدون حلقة مؤقتًا</SelectItem>{choices.map(c=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">تُزال الطالبة من الحلقة السابقة عند الانتقال؛ تبقى السجلات محفوظة.</p></div>}
        <div className="space-y-1"><Label htmlFor="completion-score">درجة الإنجاز من ١٠٠ (اختيارية)</Label><Input id="completion-score" type="number" min={0} max={100} step="any" value={score} onChange={e=>{setScore(e.target.value);setConfirm(false)}} disabled={approve.isPending}/></div>
        {confirm?<div role="alert" className="space-y-2 rounded-lg border p-3 text-sm"><p>تأكيد إنجاز {student.level} والانتقال إلى {target.label}؟</p><div className="flex flex-wrap gap-2"><Button disabled={approve.isPending} onClick={()=>approve.mutate()}>{approve.isPending?"جارٍ الاعتماد…":"تأكيد الاعتماد"}</Button><Button variant="outline" disabled={approve.isPending} onClick={()=>setConfirm(false)}>إلغاء</Button></div></div>:<Button onClick={()=>setConfirm(true)}>اعتماد الإنجاز والانتقال</Button>}
      </section>}
      {canApprove&&student.status!=="expelled"&&!targets.length&&student.level!=="أتمت جميع المستويات"&&<p className="text-sm text-muted-foreground">حدّدي المستوى الحالي من تعديل بيانات الطالبة قبل اعتماد الإنجاز.</p>}
    </DialogContent>
  </Dialog>;
}
