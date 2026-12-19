import { describe, it, expect, vi, beforeEach } from "vitest";
const fake=vi.hoisted(()=>({
 lookup:vi.fn(), profileInsert:vi.fn(), roleInsert:vi.fn(), createUser:vi.fn(), deleteUser:vi.fn(), roleUpsert:vi.fn(), roleDelete:vi.fn()
}));
vi.mock("@/integrations/supabase/client.server",()=>({
 supabaseAdmin:{
  auth:{admin:{createUser:fake.createUser,deleteUser:fake.deleteUser}},
  from:(table:string)=>table==="profiles"
   ? {select:()=>({eq:()=>({maybeSingle:fake.lookup})}),insert:fake.profileInsert}
   : {insert:fake.roleInsert,upsert:fake.roleUpsert,delete:()=>({eq:()=>({neq:fake.roleDelete})})}
 }
}));
import { createStaff, replaceRole } from "./admin.server";
const data={fullName:"معلمة اختبار",username:"معلمة اختبار",password:"example-only-123",role:"teacher" as const};
describe("staff creation with mocked auth and database",()=>{
 beforeEach(()=>{
   vi.resetAllMocks();fake.lookup.mockResolvedValue({data:null,error:null});
   fake.createUser.mockResolvedValue({data:{user:{id:"synthetic-account"}},error:null});
   fake.profileInsert.mockResolvedValue({error:null});fake.roleInsert.mockResolvedValue({error:null});
   fake.deleteUser.mockResolvedValue({error:null});
 });
 it("creates auth, profile and role with Arabic display name",async()=>{
   const result=await createStaff(data);
   expect(result.display).toBe(data.username);
   expect(fake.createUser).toHaveBeenCalledOnce();
   expect(fake.profileInsert).toHaveBeenCalledWith(expect.objectContaining({id:"synthetic-account",full_name:data.fullName,username_display:data.username}));
   expect(fake.roleInsert).toHaveBeenCalledWith({user_id:"synthetic-account",role:"teacher"});
   expect(fake.deleteUser).not.toHaveBeenCalled();
 });
 it("cleans up auth user when profile insert fails",async()=>{
   fake.profileInsert.mockResolvedValue({error:{message:"profile failed"}});
   await expect(createStaff(data)).rejects.toThrow("profile failed");
   expect(fake.deleteUser).toHaveBeenCalledWith("synthetic-account");
   expect(fake.roleInsert).not.toHaveBeenCalled();
 });
 it("cleans up auth user when role insert fails",async()=>{
   fake.roleInsert.mockResolvedValue({error:{message:"role failed"}});
   await expect(createStaff(data)).rejects.toThrow("role failed");
   expect(fake.deleteUser).toHaveBeenCalledWith("synthetic-account");
 });
});

describe("role replacement safety",()=>{
 beforeEach(()=>{
   vi.resetAllMocks();fake.roleUpsert.mockResolvedValue({error:null});fake.roleDelete.mockResolvedValue({error:null});
 });
 it("does not delete old roles if granting the desired role fails",async()=>{
   fake.roleUpsert.mockResolvedValue({error:{message:"grant failed"}});
   await expect(replaceRole("synthetic-account","teacher")).rejects.toThrow("grant failed");
   expect(fake.roleDelete).not.toHaveBeenCalled();
 });
 it("reports cleanup failure instead of claiming success",async()=>{
   fake.roleDelete.mockResolvedValue({error:{message:"cleanup failed"}});
   await expect(replaceRole("synthetic-account","teacher")).rejects.toThrow("تعذر إكمال تغيير الرتبة");
 });
 it("adds the desired role before removing other roles",async()=>{
   await replaceRole("synthetic-account","teacher");
   expect(fake.roleUpsert).toHaveBeenCalledWith({user_id:"synthetic-account",role:"teacher"},{onConflict:"user_id,role",ignoreDuplicates:true});
   expect(fake.roleDelete).toHaveBeenCalledWith("role","teacher");
   expect(fake.roleUpsert.mock.invocationCallOrder[0]).toBeLessThan(fake.roleDelete.mock.invocationCallOrder[0]!);
 });
});
