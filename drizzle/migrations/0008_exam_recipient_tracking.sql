-- Optional per-recipient exam links. The recipient label is visible only to authorized staff.
BEGIN;
ALTER TABLE public.exam_links ADD COLUMN IF NOT EXISTS recipient_name text;
CREATE OR REPLACE FUNCTION public.exam_copy_named_link(_level integer,_lessons text[],_count integer,_recipient text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ids text[]; available integer; result public.exam_links;
BEGIN
 IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'غير مسموح'; END IF;
 IF _recipient IS NULL OR length(trim(_recipient)) NOT BETWEEN 2 AND 100 THEN RAISE EXCEPTION 'أدخلي اسم الطالبة'; END IF;
 SELECT array_agg(DISTINCT a ORDER BY a) INTO ids FROM unnest(_lessons) a;
 IF ids IS NULL OR cardinality(ids)=0 OR cardinality(ids)>200 THEN RAISE EXCEPTION 'اختاري درسًا واحدًا على الأقل'; END IF;
 IF (SELECT count(*) FROM public.exam_lessons WHERE id=ANY(ids) AND level=_level AND active)<>cardinality(ids) THEN RAISE EXCEPTION 'الدروس غير متاحة'; END IF;
 IF _level=0 THEN SELECT coalesce(sum(jsonb_array_length(reading_items)),0) INTO available FROM public.exam_lessons WHERE id=ANY(ids);
 ELSE SELECT count(*) INTO available FROM public.exam_questions WHERE lesson_id=ANY(ids) AND active; END IF;
 IF _count IS NULL OR _count<1 OR _count>available THEN RAISE EXCEPTION 'العدد المطلوب يتجاوز المتاح: %',available; END IF;
 INSERT INTO public.exam_links(owner_id,level,lesson_ids,question_count,settings_key,recipient_name)
 VALUES(auth.uid(),_level,ids,_count,'assigned:'||gen_random_uuid()::text,trim(_recipient))
 RETURNING * INTO result;
 RETURN to_jsonb(result);
END
$$;
REVOKE ALL ON FUNCTION public.exam_copy_named_link(integer,text[],integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.exam_copy_named_link(integer,text[],integer,text) TO authenticated;
COMMIT;
