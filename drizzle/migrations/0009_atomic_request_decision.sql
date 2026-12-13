-- Apply an administrative decision and its side effects as a single transaction.
BEGIN;
CREATE OR REPLACE FUNCTION public.decide_admin_request(_id uuid,_approve boolean,_notes text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE req public.requests; changed integer;
BEGIN
 IF NOT public.is_admin(auth.uid()) OR _approve IS NULL THEN RAISE EXCEPTION 'لا تملكين صلاحية اتخاذ القرار'; END IF;
 SELECT * INTO req FROM public.requests WHERE id=_id FOR UPDATE;
 IF NOT FOUND OR req.status<>'pending' THEN RAISE EXCEPTION 'الطلب غير متاح أو سبق اتخاذ قرار بشأنه'; END IF;
 IF _approve THEN
   IF req.request_type='expel_student' THEN
     IF req.student_id IS NULL THEN RAISE EXCEPTION 'لم تُحدّد الطالبة'; END IF;
     UPDATE public.students SET status='expelled' WHERE id=req.student_id;
     GET DIAGNOSTICS changed=ROW_COUNT;
     IF changed<>1 THEN RAISE EXCEPTION 'تعذر تحديث حالة الطالبة'; END IF;
   ELSIF req.request_type='transfer_teacher' THEN
     IF req.teacher_id IS NULL OR req.target_circle_id IS NULL THEN RAISE EXCEPTION 'لم تُحدّد المعلمة والحلقة'; END IF;
     IF NOT public.is_staff(req.teacher_id) OR NOT public.has_role(req.teacher_id,'teacher') THEN RAISE EXCEPTION 'حساب المعلمة غير متاح'; END IF;
     INSERT INTO public.circle_teachers(circle_id,teacher_id) VALUES(req.target_circle_id,req.teacher_id) ON CONFLICT(circle_id,teacher_id) DO NOTHING;
     -- Remove a former assignment only if the request explicitly identifies it.
     IF req.circle_id IS NOT NULL AND req.circle_id<>req.target_circle_id THEN
       DELETE FROM public.circle_teachers WHERE teacher_id=req.teacher_id AND circle_id=req.circle_id;
     END IF;
   END IF;
 END IF;
 UPDATE public.requests SET status=CASE WHEN _approve THEN 'approved'::public.request_status ELSE 'rejected'::public.request_status END,decision_notes=nullif(trim(_notes),''),decided_at=now(),decided_by=auth.uid() WHERE id=_id;
END
$$;
REVOKE ALL ON FUNCTION public.decide_admin_request(uuid,boolean,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.decide_admin_request(uuid,boolean,text) TO authenticated;
COMMIT;
