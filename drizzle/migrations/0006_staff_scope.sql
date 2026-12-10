-- Active account and scoped staff permissions.
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id=r.user_id WHERE r.user_id=_user_id AND p.status='active')
$$;
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id=r.user_id WHERE r.user_id=_user_id AND r.role IN ('manager','deputy') AND p.status='active')
$$;
CREATE OR REPLACE FUNCTION public.can_view_circle(_user_id uuid,_circle_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT public.is_staff(_user_id) AND (public.is_admin(_user_id) OR public.teaches_circle(_user_id,_circle_id) OR public.supervises_circle(_user_id,_circle_id))
$$;
CREATE OR REPLACE FUNCTION public.can_view_student(_user_id uuid,_student_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT public.is_staff(_user_id) AND (public.is_admin(_user_id) OR EXISTS(SELECT 1 FROM public.students s WHERE s.id=_student_id AND public.can_view_circle(_user_id,s.circle_id)))
$$;
ALTER POLICY "staff add student events" ON public.student_events WITH CHECK (public.is_staff(auth.uid()) AND actor_id=auth.uid() AND public.can_view_student(auth.uid(),student_id));
ALTER POLICY "supervisors update own students" ON public.students USING (public.is_staff(auth.uid()) AND public.supervises_circle(auth.uid(),circle_id)) WITH CHECK (public.is_staff(auth.uid()) AND public.supervises_circle(auth.uid(),circle_id));
ALTER POLICY "manage teacher attendance" ON public.teacher_attendance USING (public.is_admin(auth.uid()) OR (public.is_staff(auth.uid()) AND public.supervises_circle(auth.uid(),circle_id))) WITH CHECK (public.is_admin(auth.uid()) OR (public.is_staff(auth.uid()) AND public.supervises_circle(auth.uid(),circle_id)));
DROP POLICY IF EXISTS "teachers record their own attendance" ON public.teacher_attendance;
CREATE POLICY "teachers record their own attendance" ON public.teacher_attendance FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()) AND teacher_id=auth.uid() AND recorded_by=auth.uid() AND public.teaches_circle(auth.uid(),circle_id));
DROP POLICY IF EXISTS "teachers update their own attendance" ON public.teacher_attendance;
CREATE POLICY "teachers update their own attendance" ON public.teacher_attendance FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()) AND teacher_id=auth.uid() AND public.teaches_circle(auth.uid(),circle_id)) WITH CHECK (public.is_staff(auth.uid()) AND teacher_id=auth.uid() AND recorded_by=auth.uid() AND public.teaches_circle(auth.uid(),circle_id));
CREATE OR REPLACE FUNCTION public.guard_profile_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NOT NULL AND NEW.status IS DISTINCT FROM OLD.status THEN
   IF NOT public.is_admin(auth.uid()) OR (public.has_role(OLD.id,'manager') AND NOT public.has_role(auth.uid(),'manager')) THEN
     RAISE EXCEPTION 'غير مسموح بتغيير حالة هذا الحساب';
   END IF;
 END IF;
 RETURN NEW;
END
$$;
DROP TRIGGER IF EXISTS guard_profile_status ON public.profiles;
CREATE TRIGGER guard_profile_status BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_profile_status();
CREATE OR REPLACE FUNCTION public.record_student_event(_student_id uuid,_event text,_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.students; actor uuid:=auth.uid();
BEGIN
 IF NOT public.is_staff(actor) OR NOT public.can_view_student(actor,_student_id) OR _event NOT IN ('warning','pledge') OR _event IS NULL OR nullif(trim(_reason),'') IS NULL THEN RAISE EXCEPTION 'البيانات غير صالحة أو لا تملكين الصلاحية'; END IF;
 SELECT * INTO s FROM public.students WHERE id=_student_id FOR UPDATE;
 IF NOT FOUND OR NOT public.can_view_student(actor,_student_id) OR s.status='expelled' THEN RAISE EXCEPTION 'الطالبة غير متاحة'; END IF;
 INSERT INTO public.student_events(student_id,event_type,reason,to_value,actor_id) VALUES(_student_id,_event,trim(_reason),CASE WHEN _event='warning' THEN least(s.warnings_count+1,3)::text ELSE NULL END,actor);
 IF _event='warning' THEN UPDATE public.students SET warnings_count=warnings_count+1,status='warned' WHERE id=_student_id;
 ELSE UPDATE public.students SET pledges_count=pledges_count+1 WHERE id=_student_id; END IF;
END
$$;
REVOKE ALL ON FUNCTION public.record_student_event(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_student_event(uuid,text,text) TO authenticated;
