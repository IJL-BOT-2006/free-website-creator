import { z } from "zod";
const optionalText = z.string().trim().max(500).optional();
const validDate = z.string().refine(value => {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
}, "تاريخ غير صالح").optional();
export const accountInput = z.object({
  fullName: z.string().trim().min(2, "الاسم الكامل مطلوب").max(150),
  username: z.string().trim().max(150),
  password: z.string().min(6, "كلمة المرور يجب ألا تقل عن ٦ أحرف").max(128),
  role: z.enum(["manager","deputy","supervisor","teacher"]),
  phone: optionalText, phoneCode: optionalText, notes: z.string().trim().max(3000).optional(),
  birthDate: validDate, educationLevel: optionalText, occupation: optionalText,
  originCountry: optionalText, residenceCountry: optionalText,
});
export const bootstrapInput = accountInput.pick({fullName:true,username:true,password:true});
export const passwordInput = accountInput.pick({password:true});
export const resetPasswordInput = passwordInput.extend({userId:z.string().uuid()});
export const roleInput = accountInput.pick({role:true}).extend({userId:z.string().uuid()});
