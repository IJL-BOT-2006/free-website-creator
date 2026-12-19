import { describe, expect, it } from "vitest";
import { studentLevelIndex, promotionTargets, parseCompletionScore } from "./student-levels";
describe("student promotion",()=>{
 it("recognizes the school labels and legacy names",()=>{
  expect(studentLevelIndex("القاعدة النورانية")).toBe(0);
  expect(studentLevelIndex("تلاوة ١")).toBe(1);
  expect(studentLevelIndex("المستوى الثاني")).toBe(2);
 });
 it("only offers higher levels and permits the documented exceptional transfer",()=>{
  expect(promotionTargets("المستوى التمهيدي").map(x=>x.index)).toEqual([1,2,3,4,5]);
  expect(promotionTargets("المستوى الثاني").map(x=>x.index)).toEqual([3,4,5]);
  expect(promotionTargets("المستوى الخامس")).toEqual([{index:6,label:"أتمت جميع المستويات"}]);
  expect(promotionTargets("غير محدد")).toEqual([]);
 });
 it("validates optional results without assuming a pass mark",()=>{
  expect(parseCompletionScore("")).toBeNull();
  expect(parseCompletionScore("٩٤")).toBe(94);
  expect(()=>parseCompletionScore("101")).toThrow();
 });
});
