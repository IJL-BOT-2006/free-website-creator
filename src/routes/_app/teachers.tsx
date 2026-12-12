import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye, KeyRound, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useStaff, useTeacherAttendanceRates } from "@/lib/queries";
import { RateBadge } from "@/components/mini-charts";
import { TeacherMonthlyDialog } from "@/components/monthly-attendance-dialog";
import { StaffDetailsDialog } from "@/components/staff-details-dialog";
import { changeAccountRole, createAccount, resetAccountPassword } from "@/lib/admin.functions";
import {
  ACCOUNT_STATUS_LABELS,
  EDUCATION_LEVELS,
  ROLE_LABELS,
  ROLE_ORDER,
  type AppRole,
} from "@/lib/constants";
import { CountrySelect, PhoneInput } from "@/components/phone-input";
import { EmptyState, PageHeader, StatusPill } from "@/components/page-parts";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_app/teachers")({
  head: () => ({
    meta: [
      { title: "المعلمات والمشرفات — مقرأة حبل الله المتين" },
      { name: "description", content: "إدارة حسابات الكادر: المعلمات والمشرفات والرتب وكلمات المرور." },
      { property: "og:title", content: "المعلمات والمشرفات — مقرأة حبل الله المتين" },
      { property: "og:description", content: "إدارة حسابات الكادر والرتب." },
    ],
  }),
  component: TeachersPage,
});

function TrendChip({ current, previous }: { current?: number | undefined; previous?: number | undefined }) {
  if (current == null || previous == null) return null;
  const diff = current - previous;
  if (diff === 0) return null;
  const up = diff > 0;
  return (
    <span className={`text-[10px] font-medium ${up ? "text-success" : "text-destructive"}`}>
      {up ? "▲" : "▼"} {Math.abs(diff)}٪ عن الشهر الماضي
    </span>
  );
}

const EMPTY_FORM = {
  fullName: "",
  username: "",
  password: "",
  phoneCode: "",
  phone: "",
  birthDate: "",
  educationLevel: "",
  occupation: "",
  originCountry: "",
  residenceCountry: "",
  role: "teacher" as AppRole,
  notes: "",
};

function TeachersPage() {
  const { isAdmin, isManager, profile } = useAuth();
  const [archived,setArchived]=useState(false);
  const [archiveFor,setArchiveFor]=useState<{id:string;name:string}|null>(null);
  const qc = useQueryClient();
  const staff = useStaff();
  const rates = useTeacherAttendanceRates();
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const prevD = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonth = `${prevD.getFullYear()}-${String(prevD.getMonth() + 1).padStart(2, "0")}`;
  const ratesThisMonth = useTeacherAttendanceRates(thisMonth);
  const ratesPrevMonth = useTeacherAttendanceRates(prevMonth);
  const createFn = useServerFn(createAccount);
  const resetFn = useServerFn(resetAccountPassword);
  const roleFn = useServerFn(changeAccountRole);

  const [open, setOpen] = useState(false);
  const [monthlyId, setMonthlyId] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [newPass, setNewPass] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);

  const create = useMutation({
    mutationFn: async () =>
      createFn({ data: { ...form, phone: form.phone ? `${form.phoneCode}${form.phone}` : "" } }),
    onSuccess: () => {
      toast.success("تم إنشاء الحساب");
      setOpen(false);
      setForm(EMPTY_FORM);
      qc.invalidateQueries({ queryKey: ["staff"] });
      qc.invalidateQueries({ queryKey: ["login-directory"] });
      qc.invalidateQueries({ queryKey: ["staff-detail"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reset = useMutation({
    mutationFn: async () => resetFn({ data: { userId: resetFor!, password: newPass } }),
    onSuccess: () => {
      toast.success("تم تحديث كلمة المرور");
      setResetFor(null);
      setNewPass("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const changeRole = useMutation({
    mutationFn: async (v: { userId: string; role: AppRole }) => roleFn({ data: v }),
    onSuccess: () => {
      toast.success("تم تغيير الرتبة");
      qc.invalidateQueries({ queryKey: ["staff"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const setStatus = useMutation({
    mutationFn: async (v: { id: string; status: string }) => {
      const { data, error } = await supabase
        .from("profiles")
        .update({ status: v.status as "active" | "suspended" | "archived" })
        .eq("id", v.id).select("id").maybeSingle();
      if (error || !data) throw new Error(error?.message ?? "تعذر تحديث حالة الحساب");
    },
    onSuccess: () => {
      toast.success("تم تحديث الحالة");
      qc.invalidateQueries({ queryKey: ["staff"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const visible=(staff.data??[]).filter(s=>archived?s.status==="archived":s.status!=="archived");
  const canManage=(s:NonNullable<typeof staff.data>[number])=>isAdmin&&s.id!==profile?.id&&s.role!=="manager"&&(isManager||s.role!=="deputy");
  return (
    <div>
      <PageHeader
        title="المعلمات والمشرفات"
        description="حسابات الكادر مع الرتب والحالة وإدارة كلمات المرور."
        actions={
          isAdmin && (
            <Button onClick={() => setOpen(true)}>
              <UserPlus className="size-4" /> حساب جديد
            </Button>
          )
        }
      />

      {staff.isError&&<div role="alert" className="mb-4 rounded-lg border p-3 text-sm text-destructive">تعذر تحميل بيانات الكادر <Button variant="outline" size="sm" onClick={()=>void staff.refetch()}>إعادة المحاولة</Button></div>}
      {staff.isPending&&<p role="status" className="mb-4 text-sm text-muted-foreground">جارٍ تحميل حسابات الكادر…</p>}
      <div className="mb-4 flex flex-wrap gap-2"><Button variant={archived?"outline":"secondary"} onClick={()=>setArchived(false)}>الحسابات الحالية</Button><Button variant={archived?"secondary":"outline"} onClick={()=>setArchived(true)}>المؤرشفة</Button></div>
      <div className="space-y-3 md:hidden">{visible.map(s=><article key={s.id} className="rounded-xl border bg-card p-4"><div className="flex items-start justify-between gap-2"><div><p className="font-bold">{s.full_name}</p><p className="text-xs text-muted-foreground">{s.role?ROLE_LABELS[s.role]:"—"} · {s.username_display??s.full_name}</p></div><StatusPill label={ACCOUNT_STATUS_LABELS[s.status]??s.status} tone={s.status==="active"?"success":"warning"}/></div><div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={()=>setDetailsId(s.id)}>البيانات {isAdmin?"والتعديل":""}</Button><Button variant="ghost" size="sm" onClick={()=>setMonthlyId(s.id)}>الحضور</Button>{canManage(s)&&<><Button variant="ghost" size="sm" onClick={()=>setResetFor(s.id)}>كلمة المرور</Button><Button variant="secondary" size="sm" onClick={()=>setStatus.mutate({id:s.id,status:s.status==="active"?"suspended":"active"})}>{s.status==="active"?"إيقاف":"تفعيل"}</Button>{s.status!=="archived"&&<Button variant="ghost" size="sm" className="text-destructive" onClick={()=>setArchiveFor({id:s.id,name:s.full_name})}>إزالة الحساب</Button>}</>}</div>{isManager&&canManage(s)&&s.status!=="archived"&&<Select value={s.role??"teacher"} onValueChange={v=>changeRole.mutate({userId:s.id,role:v as AppRole})}><SelectTrigger className="mt-3"><SelectValue/></SelectTrigger><SelectContent>{ROLE_ORDER.map(r=><SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}</SelectContent></Select>}</article>)}</div>
      {visible.length ? (
        <div className="card-panel hidden overflow-x-auto md:block">
          <table className="table-elegant w-full text-right text-sm">
            <thead className="bg-muted/60 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">الاسم</th>
                <th className="px-4 py-3 font-medium">اسم الدخول</th>
                <th className="px-4 py-3 font-medium">نسبة الحضور</th>
                <th className="px-4 py-3 font-medium">الرتبة</th>
                <th className="px-4 py-3 font-medium">الحالة</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {visible.map((s) => (
                <tr key={s.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setMonthlyId(s.id)}
                      className="font-medium text-primary underline-offset-2 hover:underline"
                    >
                      {s.full_name}
                    </button>
                    <p className="text-xs text-muted-foreground">{s.phone ?? "—"}</p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {s.username_display ?? s.full_name}
                  </td>
                  <td className="px-4 py-3">
                    {rates.data?.[s.id] ? (
                      <div className="flex flex-col gap-0.5">
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <RateBadge value={rates.data[s.id]!.rate} />
                          <span>
                            ({rates.data[s.id]!.present}/{rates.data[s.id]!.total})
                          </span>
                        </span>
                        <TrendChip
                          current={ratesThisMonth.data?.[s.id]?.rate}
                          previous={ratesPrevMonth.data?.[s.id]?.rate}
                        />
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {isManager && canManage(s) ? (
                      <Select
                        value={s.role ?? "teacher"}
                        onValueChange={(v) => changeRole.mutate({ userId: s.id, role: v as AppRole })}
                      >
                        <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {ROLE_ORDER.map((r) => (
                            <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <StatusPill label={s.role ? ROLE_LABELS[s.role] : "—"} tone="info" />
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      label={ACCOUNT_STATUS_LABELS[s.status] ?? s.status}
                      tone={s.status === "active" ? "success" : "warning"}
                    />
                  </td>
                  <td className="px-4 py-3">
                    {isAdmin && (
                      <div className="flex flex-wrap justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setDetailsId(s.id)}>
                          <Eye className="size-3.5" /> البيانات والتعديل
                        </Button>
                        {canManage(s)&&<><Button size="sm" variant="ghost" onClick={() => setResetFor(s.id)}>
                          <KeyRound className="size-3.5" /> كلمة المرور
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setStatus.mutate({
                              id: s.id,
                              status: s.status === "active" ? "suspended" : "active",
                            })
                          }
                        >
                          {s.status === "active" ? "إيقاف" : "تفعيل"}
                        </Button>{s.status!=="archived"&&<Button size="sm" variant="ghost" className="text-destructive" onClick={()=>setArchiveFor({id:s.id,name:s.full_name})}>إزالة الحساب</Button>}</>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="لا توجد حسابات" description="أنشئي أول حساب للكادر." />
      )}

      <Dialog open={!!archiveFor} onOpenChange={v=>!v&&setArchiveFor(null)}><DialogContent><DialogHeader><DialogTitle>إزالة حساب {archiveFor?.name}؟</DialogTitle></DialogHeader><p className="text-sm">سيُمنع تسجيل الدخول ويحفظ الحساب في الأرشيف مع سجلاته. يمكن استعادته لاحقًا.</p><DialogFooter><Button variant="outline" onClick={()=>setArchiveFor(null)}>إلغاء</Button><Button disabled={setStatus.isPending} onClick={()=>{if(archiveFor)setStatus.mutate({id:archiveFor.id,status:"archived"},{onSuccess:()=>setArchiveFor(null)});}}>تأكيد الإزالة</Button></DialogFooter></DialogContent></Dialog>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" /> إنشاء حساب جديد
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>الاسم الكامل</Label>
              <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>اسم الدخول (بالعربية)</Label>
              <Input
                value={form.username}
                placeholder="مثال: أم عبدالله"
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>كلمة المرور</Label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>الجوال</Label>
              <PhoneInput
                code={form.phoneCode}
                phone={form.phone}
                onCode={(v) => setForm({ ...form, phoneCode: v })}
                onPhone={(v) => setForm({ ...form, phone: v })}
              />
            </div>
            <div className="space-y-2">
              <Label>تاريخ الميلاد</Label>
              <Input
                type="date"
                value={form.birthDate}
                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>المستوى التعليمي والتخصص</Label>
              <Input
                list="education-options"
                value={form.educationLevel}
                placeholder="مثال: بكالوريوس — تخصص الشريعة"
                onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
              />
              <datalist id="education-options">
                {EDUCATION_LEVELS.map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>
            </div>
            <div className="space-y-2">
              <Label>المهنة</Label>
              <Input
                value={form.occupation}
                onChange={(e) => setForm({ ...form, occupation: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>الدولة الأصلية</Label>
                            <CountrySelect
                multiple
                value={form.originCountry}
                onChange={(v) => setForm({ ...form, originCountry: v })}
              />
            </div>
            <div className="space-y-2">
              <Label>دولة الإقامة</Label>
              <CountrySelect
                value={form.residenceCountry}
                onChange={(v) => setForm({ ...form, residenceCountry: v })}
              />
            </div>
            <div className="space-y-2">
              <Label>الرتبة</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as AppRole })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROLE_ORDER.map((r) => (
                    <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>ملاحظات</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => create.mutate()} disabled={create.isPending}>إنشاء</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!resetFor} onOpenChange={(o) => !o && setResetFor(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>إعادة تعيين كلمة المرور</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>كلمة المرور الجديدة</Label>
            <Input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
          </div>
          <DialogFooter>
            <Button onClick={() => reset.mutate()} disabled={reset.isPending || newPass.length < 6}>
              حفظ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <StaffDetailsDialog
        userId={detailsId}
        open={!!detailsId}
        onOpenChange={(o) => !o && setDetailsId(null)}
      />

      <TeacherMonthlyDialog
        teacherId={monthlyId}
        open={!!monthlyId}
        onOpenChange={(o) => !o && setMonthlyId(null)}
      />
    </div>
  );
}
