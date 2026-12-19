import { z } from "zod";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { accountInput, bootstrapInput, passwordInput, resetPasswordInput, roleInput } from "./admin-input";

export const needsBootstrap = createServerFn({ method: "GET" }).handler(async () => {
  const { countStaff } = await import("./admin.server");
  return { needsSetup: (await countStaff()) === 0 };
});

export const bootstrapManager = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => bootstrapInput.parse(data))
  .handler(async ({ data }) => {
    const { countStaff, createStaff, logAction } = await import("./admin.server");
    if ((await countStaff()) > 0) {
      throw new Error("تم إعداد النظام مسبقًا");
    }
    const result = await createStaff({ ...data, role: "manager" });
    await logAction(result.id, "الإعدادات", "إنشاء حساب المديرة الأولى");
    return result;
  });

export const createAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => accountInput.parse(data))

  .handler(async ({ data, context }) => {
    const { assertAdmin, createStaff, logAction } = await import("./admin.server");
    const roles = await assertAdmin(context.userId);
    if (data.role === "manager" && !roles.includes("manager")) throw new Error("إنشاء حساب مديرة من صلاحيات المديرة فقط");
    const result = await createStaff(data);
    await logAction(context.userId, "الحسابات", `إنشاء حساب: ${data.fullName}`);
    return result;
  });

export const resetAccountPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => resetPasswordInput.parse(data))
  .handler(async ({ data, context }) => {
    const { assertAdmin, setPassword, logAction } = await import("./admin.server");
    const roles = await assertAdmin(context.userId);
    if (!roles.includes("manager")) {
      const target = await context.supabase.from("user_roles").select("role").eq("user_id", data.userId);
      if (target.error || !target.data?.length || target.data.some(r => r.role === "manager" || r.role === "deputy")) throw new Error("تعديل كلمة مرور الإدارة من صلاحيات المديرة فقط");
    }
    await setPassword(data.userId, data.password);
    await logAction(context.userId, "الحسابات", "إعادة تعيين كلمة المرور", {
      target: data.userId,
    });
    return { ok: true };
  });

export const changeMyPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => passwordInput.parse(data))
  .handler(async ({ data, context }) => {
    const { setPassword, logAction } = await import("./admin.server");
    await setPassword(context.userId, data.password);
    await logAction(context.userId, "الحسابات", "تغيير كلمة المرور الشخصية");
    return { ok: true };
  });

export const changeAccountRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => roleInput.parse(data))
  .handler(async ({ data, context }) => {
    const { assertManager, replaceRole, logAction } = await import("./admin.server");
    await assertManager(context.userId);
    if (context.userId === data.userId) throw new Error("لا يمكن تغيير رتبة حسابكِ الشخصي");
    const target = await context.supabase.from("user_roles").select("role").eq("user_id", data.userId);
    if (target.error || !target.data?.length || target.data.some(r => r.role === "manager")) throw new Error("لا يمكن تعديل رتبة المديرة أو حساب غير متاح");
    await replaceRole(data.userId, data.role);
    await logAction(context.userId, "الحسابات", "تغيير الرتبة", { target: data.userId });
    return { ok: true };
  });

export const loginDirectory = createServerFn({ method: "GET" }).handler(async () => {
  const { listDirectory } = await import("./admin.server");
  return listDirectory();
});

export const updateStaffDetails = createServerFn({method:"POST"}).middleware([requireSupabaseAuth])
.inputValidator((data:unknown)=>accountInput.omit({password:true,role:true,phoneCode:true}).extend({userId:z.string().uuid()}).parse(data))
.handler(async ({data,context})=>{
 const {assertAdmin,logAction}=await import("./admin.server");
 const roles=await assertAdmin(context.userId);
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 const target=await supabaseAdmin.from("user_roles").select("role").eq("user_id",data.userId);
 if(target.error||!target.data?.length||(!roles.includes("manager")&&target.data.some(x=>x.role==="manager"||x.role==="deputy")))throw new Error("لا تملكين صلاحية تعديل هذا الحساب");
 const display=data.username.trim()||data.fullName;
 const existing=await supabaseAdmin.from("profiles").select("id").eq("username_display",display).neq("id",data.userId).limit(1);
 if(existing.error||existing.data?.length)throw new Error("اسم الدخول مستخدم أو تعذر التحقق منه");
 const result=await supabaseAdmin.from("profiles").update({full_name:data.fullName,username_display:display,phone:data.phone||null,birth_date:data.birthDate||null,education_level:data.educationLevel||null,occupation:data.occupation||null,origin_country:data.originCountry||null,residence_country:data.residenceCountry||null,notes:data.notes||null}).eq("id",data.userId).select("id").single();
 if(result.error||!result.data)throw new Error(result.error?.message??"تعذر حفظ البيانات");
 await logAction(context.userId,"الحسابات","تعديل بيانات حساب",{target:data.userId});
 return {ok:true};
});
