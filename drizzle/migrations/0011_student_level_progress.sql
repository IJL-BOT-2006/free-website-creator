-- Completion is an explicit academic decision, not an ordinary personal-data correction.
CREATE TABLE public.student_level_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  level_index integer NOT NULL CHECK (level_index BETWEEN 0 AND 5),
  completed_level text NOT NULL,
  next_level text NOT NULL,
  score numeric CHECK (score BETWEEN 0 AND 100),
  completed_at timestamptz NOT NULL DEFAULT now(),
  approved_by uuid NOT NULL,
  UNIQUE (student_id,level_index)
);
ALTER TABLE public.student_level_completions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.student_level_completions FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.student_level_completions TO authenticated;
GRANT ALL ON public.student_level_completions TO service_role;
CREATE POLICY "staff read completed levels" ON public.student_level_completions FOR SELECT TO authenticated
 USING (public.can_view_student(auth.uid(),student_id));

CREATE FUNCTION public.student_level_index(_level text) RETURNS integer
LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT CASE
 WHEN trim(_level) IN ('المستوى التمهيدي','تمهيدي','التمهيدي','القاعدة النورانية','التمهيدي — القاعدة النورانية','المستوى التمهيدي — القاعدة النورانية','0','٠') THEN 0
 WHEN trim(_level) IN ('المستوى الأول','الأول','تلاوة 1','تلاوة ١','تلاوة الأولى','المستوى 1','المستوى ١','1','١') THEN 1
 WHEN trim(_level) IN ('المستوى الثاني','الثاني','تلاوة 2','تلاوة ٢','المستوى 2','المستوى ٢','2','٢') THEN 2
 WHEN trim(_level) IN ('المستوى الثالث','الثالث','المستوى 3','المستوى ٣','3','٣') THEN 3
 WHEN trim(_level) IN ('المستوى الرابع','الرابع','المستوى 4','المستوى ٤','4','٤') THEN 4
 WHEN trim(_level) IN ('المستوى الخامس','الخامس','المستوى 5','المستوى ٥','5','٥') THEN 5
 ELSE -1 END
$$;
REVOKE ALL ON FUNCTION public.student_level_index(text) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.promote_student_level(_student_id uuid,_expected_level text,_next_index integer,_circle_id uuid DEFAULT NULL,_score numeric DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
 s public.students;
 target public.circles;
 actor uuid:=auth.uid();
 old_index integer;
 names text[]:=ARRAY['المستوى التمهيدي','المستوى الأول','المستوى الثاني','المستوى الثالث','المستوى الرابع','المستوى الخامس','أتمت جميع المستويات'];
BEGIN
 IF actor IS NULL OR NOT public.is_admin(actor) THEN RAISE EXCEPTION 'اعتماد إنجاز المستوى من صلاحيات الإدارة'; END IF;
 SELECT * INTO s FROM public.students WHERE id=_student_id FOR UPDATE;
 IF NOT FOUND OR s.status='expelled' THEN RAISE EXCEPTION 'الطالبة غير متاحة'; END IF;
 IF s.level IS DISTINCT FROM _expected_level THEN RAISE EXCEPTION 'تغير مستوى الطالبة؛ حدّثي البيانات وأعيدي المحاولة'; END IF;
 old_index:=public.student_level_index(s.level);
 IF old_index<0 OR _next_index IS NULL OR _next_index<=old_index OR _next_index>6 OR (_next_index=6 AND old_index<>5) THEN
   RAISE EXCEPTION 'اختاري انتقالًا صحيحًا بعد المستوى الحالي';
 END IF;
 IF _score IS NOT NULL AND NOT (_score BETWEEN 0 AND 100) THEN RAISE EXCEPTION 'درجة غير صالحة'; END IF;
 IF _circle_id IS NOT NULL THEN
   SELECT * INTO target FROM public.circles WHERE id=_circle_id FOR SHARE;
   IF NOT FOUND OR target.archived OR target.status<>'active' OR public.student_level_index(target.level)<>_next_index THEN RAISE EXCEPTION 'الحلقة غير متاحة أو لا تطابق المستوى الجديد'; END IF;
 END IF;
 INSERT INTO public.student_level_completions(student_id,level_index,completed_level,next_level,score,approved_by)
 VALUES(s.id,old_index,names[old_index+1],names[_next_index+1],_score,actor);
 UPDATE public.students SET level=names[_next_index+1],circle_id=_circle_id WHERE id=s.id;
END
$$;
REVOKE ALL ON FUNCTION public.promote_student_level(uuid,text,integer,uuid,numeric) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.promote_student_level(uuid,text,integer,uuid,numeric) TO authenticated;
