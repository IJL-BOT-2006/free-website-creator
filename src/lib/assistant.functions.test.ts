import { describe,it,expect,vi,afterEach } from "vitest";
vi.mock("@tanstack/react-start",()=>({createServerFn:()=>{const builder={middleware:()=>builder,inputValidator:()=>builder,handler:(fn:unknown)=>fn};return builder;}}));
vi.mock("@/integrations/supabase/auth-middleware",()=>({requireSupabaseAuth:{}}));
const mock=vi.hoisted(()=>({logAction:vi.fn(async()=>undefined)}));
vi.mock("./admin.server",()=>({logAction:mock.logAction}));
import { askAssistant,executeAssistantAction } from "./assistant.functions";
function db(role="manager",status="active",fail=false){
 const writes=vi.fn(async()=>({error:null}));
 const rows:Record<string,{data:unknown;error:unknown;count?:number}>={
  user_roles:{data:[{role}],error:null},profiles:{data:{status},error:null},
  students:{data:[{status:"active"},{status:"active"}],error:fail?{message:"offline"}:null},
  circles:{data:[{id:"circle"}],error:null},requests:{data:[],count:0,error:null},
  tasks:{data:[],count:0,error:null},student_attendance:{data:[{status:"present"},{status:"excused"}],error:null},
 };
 const supabase={from:(table:string)=>{
  const result=rows[table]??{data:[],error:null};
  const q={select:()=>q,eq:()=>q,neq:()=>q,gte:()=>q,maybeSingle:async()=>result,insert:writes,then:(resolve:(v:unknown)=>unknown)=>Promise.resolve(result).then(resolve)};
  return q;
 }};
 return {context:{userId:"test-only",supabase},writes};
}
const ask=askAssistant as unknown as (v:unknown)=>Promise<{answer:string;pendingAction?:unknown}>;
const execute=executeAssistantAction as unknown as (v:unknown)=>Promise<{ok:boolean}>;
const message=(content:string)=>({messages:[{role:"user",content}]});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();vi.clearAllMocks();});
describe("assistant handler with synthetic services",()=>{
 it("returns direct database overview without calling AI",async()=>{
  vi.stubEnv("LOVABLE_API_KEY","");const fetcher=vi.fn();vi.stubGlobal("fetch",fetcher);
  const {context}=db();const r=await ask({context,data:message("أعطيني ملخصًا عامًا عن المقرأة")});
  expect(r.answer).toContain("الطالبات الظاهرات: 2");expect(r.answer).toContain("50٪");expect(fetcher).not.toHaveBeenCalled();
 });
 it("does not present failed reads as zero",async()=>{
  const {context}=db("manager","active",true);
  expect((await ask({context,data:message("أعطيني ملخصًا عامًا عن المقرأة")})).answer).toContain("تعذر قراءة");
 });
 it("handles credit exhaustion",async()=>{
  vi.stubEnv("LOVABLE_API_KEY","synthetic-key");vi.stubGlobal("fetch",vi.fn(async()=>new Response("",{status:402})));
  const {context}=db();expect((await ask({context,data:message("طلب حر تجريبي")})).answer).toContain("انتهى رصيد");
 });
 it("prepares a proposal without writing until explicit execution",async()=>{
  vi.stubEnv("LOVABLE_API_KEY","synthetic-key");
  vi.stubGlobal("fetch",vi.fn(async()=>Response.json({choices:[{message:{tool_calls:[{id:"fake",function:{name:"propose_announcement",arguments:JSON.stringify({title:"تجربة",content:"محتوى تجريبي"})}}]}}]})));
  const {context,writes}=db();const r=await ask({context,data:message("جهزي إعلانًا")});expect(r.pendingAction).toBeDefined();expect(writes).not.toHaveBeenCalled();
  expect((await execute({context,data:{action:r.pendingAction}})).ok).toBe(true);expect(writes).toHaveBeenCalledOnce();
 });
 it("denies administrative action for teacher and suspended staff",async()=>{
  for(const [role,status] of [["teacher","active"],["manager","suspended"]]){
   const {context,writes}=db(role,status);
   await expect(execute({context,data:{action:{type:"create_announcement",title:"تجربة",content:"اختبار"}}})).rejects.toThrow();
   expect(writes).not.toHaveBeenCalled();
  }
 });
});
