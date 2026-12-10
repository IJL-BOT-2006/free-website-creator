import {describe,it,expect} from 'vitest';
import {normalizeBankQuestion} from './exam-bank-normalize';
import l2 from '../data/exam-bank/level-2.json';
import l3 from '../data/exam-bank/level-3.json';
import l4 from '../data/exam-bank/level-4.json';
import l5 from '../data/exam-bank/level-5.json';
describe('curriculum import',()=>{
 it('preserves all 365 source questions as renderable answers',()=>{const qs=[...l2,...l3,...l4,...l5].map((q,i)=>normalizeBankQuestion(q,`q-${i}`));expect(qs).toHaveLength(365);expect(qs.every(q=>typeof q.content.answer==='string'||Array.isArray(q.content.answer))).toBe(true);});
 it('aligns matching rows and answers',()=>{const q=normalizeBankQuestion({lesson:'a',kind:'matching',prompt:'ربط',options:['أ','ب','١','٢'],answer:{أ:'١',ب:'٢'},explanation:'مصدر',points:1},'q');expect(q.content.options).toEqual(['أ','ب']);expect(q.content.answer).toEqual(['١','٢']);});
 it('converts true to the student option',()=>{expect(normalizeBankQuestion({lesson:'a',kind:'boolean',prompt:'سؤال',answer:true,explanation:'مصدر',points:1},'q').content.answer).toBe('صحيح');});
});
