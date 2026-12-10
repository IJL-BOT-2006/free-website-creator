import { describe,it,expect } from 'vitest';
import { createArchivePdf, type ArchiveSource } from './student-archive-pdf';
const source: ArchiveSource={student_id:'synthetic',year:2025,student_name:'طالبة تجريبية',birth_date:null,level:'الثاني',enrolled_at:null,circle_name:'حلقة تجريبية',source_hash:'fixture',rows:[{id:'one',student_id:'synthetic',lesson_date:'2025-12-01',recitation:'تسميع',revision:'مراجعة',homework:'واجب',tajweed:'تجويد',note:'ملاحظة تجريبية '.repeat(400),score:9,recitation_score:10,revision_score:8,homework_score:9,tajweed_score:10}]};
describe('Arabic annual archive PDF',()=>{
 it('generates a valid PDF with long notes split across pages',()=>{
   const bytes=createArchivePdf(source);
   const text=new TextDecoder('latin1').decode(bytes);
   expect(text.startsWith('%PDF-')).toBe(true);
   expect(text.includes('%%EOF')).toBe(true);
   expect((text.match(/\/Type \/Page\b/g)??[]).length).toBeGreaterThan(1);
   expect(bytes.length).toBeGreaterThan(1000);
 });
});
