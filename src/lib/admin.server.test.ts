import { describe, it, expect, vi, beforeEach } from "vitest";
const fake=vi.hoisted(()=>({
 lookup:vi.fn(), profileInsert:vi.fn(), roleInsert:vi.fn(), createUser:vi.fn(), deleteUser:vi.fn()
}));
vi.mock("@/integrations/supabase/client.server",()=>({
 supabaseAdmin:{
  auth:{admin:{createUser:fake.createUser,deleteUser:fake.deleteUser}},
  from:(table:string)=>table==="profiles"
   ? {select:()=>({eq:()=>({maybeSingle:fake.lookup})}),insert:fake.profileInsert}
   : {insert:fake.roleInsert}
 }
}));
import { createStaff } from "./admin.server";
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
