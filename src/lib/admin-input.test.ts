import { describe, it, expect } from "vitest";
import { accountInput, resetPasswordInput, roleInput } from "./admin-input";
const sample={ fullName:"معلمة تجريبية",username:"معلمة تجريبية",password:"example-only-123",role:"teacher" };
describe("account input validation",()=>{
 it("accepts Arabic display names and optional details",()=>{expect(accountInput.parse({...sample,birthDate:""}).fullName).toBe("معلمة تجريبية");});
 it("rejects empty names, invalid roles and short passwords",()=>{
   for (const patch of [{fullName:" "},{role:"other"},{password:"123"}]) expect(accountInput.safeParse({...sample,...patch}).success).toBe(false);
 });
 it("validates calendar dates",()=>{
   expect(accountInput.safeParse({...sample,birthDate:"2024-02-29"}).success).toBe(true);
   expect(accountInput.safeParse({...sample,birthDate:"2026-02-29"}).success).toBe(false);
 });
 it("rejects malformed account identifiers",()=>{
   expect(resetPasswordInput.safeParse({userId:"bad",password:"example-only-123"}).success).toBe(false);
   expect(roleInput.safeParse({userId:"bad",role:"teacher"}).success).toBe(false);
 });
});
