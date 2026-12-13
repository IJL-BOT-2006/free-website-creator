import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./fixture.css";
import { PageHeader, StatCard } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectContent, SelectValue, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogClose, DialogDescription } from "@/components/ui/dialog";
import { ExamAnswer } from "@/components/exam-answer";
import { FocusStats } from "@/components/focus-stats";
import { ReadingRound } from "@/components/reading-round";
import type { ExamQuestion } from "@/lib/exam-core";

function Fixture() {
 const [answer,setAnswer]=useState<string|string[]>();
 const [mode,setMode]=useState("light");
 const [reading,setReading]=useState<Record<string,string>>({});
 const [finished,setFinished]=useState(false);
 const q={id:"fixture",lessonId:"fixture",lessonTitle:"درس تجريبي",kind:"single",prompt:"ما المقصود بالحكم التجريبي؟",points:1,options:["الإجابة الأولى","الإجابة الثانية ذات النص الطويل للتأكد من التفاف النص داخل مساحة الإجابة بشكل صحيح"]} as ExamQuestion;
 return <div className="app-shell min-h-dvh bg-background"><aside className="fixed inset-y-0 right-0 hidden w-72 bg-sidebar px-4 py-6 text-sidebar-foreground xl:block"><h2 className="font-display text-xl font-bold">حبل الله المتين</h2><p className="my-4 text-sm">معاينة المكونات — بيانات وهمية</p>{["لوحة التحكم","الحلقات","الطالبات","الحضور والغياب","الاختبار التجريبي","المساعد الذكي"].map(x=><div key={x} className="rounded-xl px-3 py-3 text-sm">{x}</div>)}</aside><div className="min-w-0 xl:pr-72"><header className="sticky top-0 flex flex-wrap items-center justify-between gap-2 border-b bg-background px-4 py-3"><span>معاينة مكونات الموقع</span><Button variant="outline" onClick={()=>{const n=mode==="light"?"dark":"light";setMode(n);document.documentElement.classList.toggle("dark",n==="dark")}}>تبديل المظهر</Button></header><main className="app-content mx-auto w-full min-w-0 max-w-[1600px] space-y-5 px-3 py-5 sm:px-5 xl:px-10">
 <PageHeader title="لوحة المقرأة" description="بيانات تجريبية لا تخص أي طالبة أو معلمة" actions={<Dialog><DialogTrigger asChild><Button>فتح نافذة التسجيل</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>نموذج تسجيل تجريبي</DialogTitle><DialogDescription>اختبار مساحة النافذة والحقول والتمرير</DialogDescription></DialogHeader>{Array.from({length:12},(_,i)=><label key={i} className="space-y-1 text-sm">الحقل {i+1}<Input placeholder="بيانات تجريبية"/></label>)}<DialogFooter><DialogClose asChild><Button>إغلاق النموذج</Button></DialogClose></DialogFooter></DialogContent></Dialog>}/>
 <div className="grid min-w-0 gap-3 sm:grid-cols-2 2xl:grid-cols-4">{["الطالبات","الحلقات","المعلمات","الاختبارات"].map((x,i)=><StatCard key={x} label={x} value={12+i} hint="مثال تجريبي"/>)}</div>
 <FocusStats items={[{id:"one",label:"الإجمالي",value:12},{id:"two",label:"نشطات",value:10},{id:"three",label:"التنبيهات",value:2},{id:"four",label:"التنبيه الثالث",value:0}]}/>
 <section className="card-panel space-y-3 p-4"><h2 className="font-bold">جدول تجريبي</h2><div className="flex flex-wrap gap-2"><Input className="max-w-64" placeholder="البحث"/><Select dir="rtl" defaultValue="a"><SelectTrigger className="max-w-64"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="a">الحلقة الأولى</SelectItem><SelectItem value="b">الحلقة الثانية بعنوان طويل</SelectItem></SelectContent></Select></div><div data-testid="table-scroll" className="overflow-x-auto"><table className="table-elegant min-w-[840px]"><thead><tr>{["الاسم","الحلقة","المستوى","التاريخ","الحضور","الحالة","إجراءات"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{[1,2,3].map(i=><tr key={i}><td>اسم تجريبي {i}</td><td>الحلقة الأولى</td><td>المستوى الثاني</td><td>٢٠٢٦/١٢/١٠</td><td>٩٠٪</td><td>نشطة</td><td><Button variant="secondary" size="sm">تعديل</Button></td></tr>)}</tbody></table></div></section>
 <section className="card-panel space-y-4 p-4"><h2 className="font-bold">اختبار تجريبي</h2><ExamAnswer question={q} value={answer} onChange={setAnswer}/><p data-testid="answer">{answer ?? "لم يتم الاختيار"}</p></section>
 <section data-testid="reading-test" className="card-panel p-4"><h2 className="font-bold">اختبار مسار القراءة</h2><ReadingRound items={[{id:"a",text:"بسم الله"},{id:"b",text:"الحمد لله"}]} responses={reading} onChange={(id,v)=>setReading(old=>({...old,[id]:v}))} onFinish={()=>setFinished(true)} busy={false}/><p data-testid="reading-finished">{finished?"تم الإنهاء":"لم ينته"}</p></section>
 </main></div></div>
}
createRoot(document.getElementById("root")!).render(<Fixture/>);