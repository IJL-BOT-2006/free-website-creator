
-- Launch hardening: retain existing admin actions and role scope, but enforce
-- the same restrictions on direct API calls as on the application UI.
CREATE OR REPLACE FUNCTION public.can_read_audience(_user_id uuid, _audience text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT public.is_staff(_user_id) AND (
  public.is_admin(_user_id) OR _audience='all'
  OR (_audience='teachers' AND public.has_role(_user_id,'teacher'))
  OR (_audience='supervisors' AND public.has_role(_user_id,'supervisor'))
 )
$$;
REVOKE ALL ON FUNCTION public.can_read_audience(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_read_audience(uuid,text) TO authenticated;
ALTER POLICY "staff read announcements" ON public.announcements
 USING (public.can_read_audience(auth.uid(),audience) AND published AND NOT archived
 AND (publish_date IS NULL OR publish_date <= (now() AT TIME ZONE 'Asia/Riyadh')::date));
ALTER POLICY "staff read resources" ON public.resources
 USING (public.can_read_audience(auth.uid(),audience) AND NOT archived);

-- A staff member can see attachments only when they can see their parent row.
ALTER POLICY "staff read media" ON storage.objects USING (
 bucket_id='media' AND public.is_staff(auth.uid()) AND (
 public.is_admin(auth.uid()) OR owner=auth.uid() OR split_part(name,'/',1)='avatars'
 OR EXISTS (SELECT 1 FROM public.resources r WHERE r.file_url=objects.name)
 OR EXISTS (SELECT 1 FROM public.announcements a WHERE a.cover_url=objects.name)
 OR EXISTS (SELECT 1 FROM public.tasks t WHERE t.attachment_url=objects.name)
 OR EXISTS (SELECT 1 FROM public.requests r WHERE r.attachment_url=objects.name)
 ));
ALTER POLICY "staff update own media" ON storage.objects
 USING (bucket_id='media' AND public.is_staff(auth.uid()) AND owner=auth.uid())
 WITH CHECK (bucket_id='media' AND public.is_staff(auth.uid()) AND owner=auth.uid());
ALTER POLICY "staff delete own media" ON storage.objects
 USING (bucket_id='media' AND public.is_staff(auth.uid()) AND (owner=auth.uid() OR public.is_admin(auth.uid())));

-- Assignees may update progress only; only administration allocates tasks.
ALTER POLICY "create tasks" ON public.tasks WITH CHECK (public.is_admin(auth.uid()) AND created_by=auth.uid());
ALTER POLICY "view own or managed tasks" ON public.tasks
 USING (public.is_staff(auth.uid()) AND (public.is_admin(auth.uid()) OR assignee_id=auth.uid() OR created_by=auth.uid()));
ALTER POLICY "update own or managed tasks" ON public.tasks
 USING (public.is_admin(auth.uid()) OR (public.is_staff(auth.uid()) AND assignee_id=auth.uid()))
 WITH CHECK (public.is_admin(auth.uid()) OR (public.is_staff(auth.uid()) AND assignee_id=auth.uid()));
CREATE OR REPLACE FUNCTION public.guard_task_progress()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) AND
 (to_jsonb(NEW)-ARRAY['status','subtasks','updated_at']) IS DISTINCT FROM
 (to_jsonb(OLD)-ARRAY['status','subtasks','updated_at']) THEN
  RAISE EXCEPTION 'تعديل تفاصيل المهمة من صلاحيات الإدارة';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_task_progress ON public.tasks;
CREATE TRIGGER guard_task_progress BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.guard_task_progress();

-- Teachers and supervisors may adjust only the schedule of their circles.
CREATE OR REPLACE FUNCTION public.guard_circle_schedule()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) AND
 (to_jsonb(NEW)-ARRAY['days','time_text','updated_at']) IS DISTINCT FROM
 (to_jsonb(OLD)-ARRAY['days','time_text','updated_at']) THEN
  RAISE EXCEPTION 'تعديل بيانات الحلقة من صلاحيات الإدارة';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_circle_schedule ON public.circles;
CREATE TRIGGER guard_circle_schedule BEFORE UPDATE ON public.circles FOR EACH ROW EXECUTE FUNCTION public.guard_circle_schedule();

-- Do not allow attendance to be written for a student outside the selected circle.
ALTER POLICY "record attendance of own circles" ON public.student_attendance
 WITH CHECK (public.can_view_circle(auth.uid(),circle_id) AND recorded_by=auth.uid()
 AND EXISTS (SELECT 1 FROM public.students s WHERE s.id=student_id AND s.circle_id=student_attendance.circle_id));
ALTER POLICY "update attendance of own circles" ON public.student_attendance
 WITH CHECK (public.can_view_circle(auth.uid(),circle_id) AND recorded_by=auth.uid()
 AND (public.is_admin(auth.uid()) OR EXISTS (SELECT 1 FROM public.students s WHERE s.id=student_id AND s.circle_id=student_attendance.circle_id)));
CREATE OR REPLACE FUNCTION public.guard_student_attendance_identity()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NOT NULL AND (NEW.id,NEW.student_id,NEW.circle_id,NEW.session_date)
 IS DISTINCT FROM (OLD.id,OLD.student_id,OLD.circle_id,OLD.session_date) THEN
  RAISE EXCEPTION 'لا يمكن تغيير هوية جلسة الحضور';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_student_attendance_identity ON public.student_attendance;
CREATE TRIGGER guard_student_attendance_identity BEFORE UPDATE ON public.student_attendance FOR EACH ROW EXECUTE FUNCTION public.guard_student_attendance_identity();

-- A report starts unapproved. Only the assigned supervisor or administration approves it.
ALTER POLICY "write reports of own circles" ON public.memorization_reports
 WITH CHECK (public.can_view_circle(auth.uid(),circle_id) AND teacher_id=auth.uid()
 AND NOT approved AND approved_by IS NULL AND approved_at IS NULL
 AND EXISTS (SELECT 1 FROM public.students s WHERE s.id=student_id AND s.circle_id=memorization_reports.circle_id));
CREATE OR REPLACE FUNCTION public.guard_report_approval()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL THEN RETURN NEW; END IF;
 IF (NEW.id,NEW.student_id,NEW.circle_id,NEW.teacher_id) IS DISTINCT FROM
 (OLD.id,OLD.student_id,OLD.circle_id,OLD.teacher_id) THEN RAISE EXCEPTION 'لا يمكن تغيير هوية التقرير'; END IF;
 IF NOT (public.is_admin(auth.uid()) OR (public.is_staff(auth.uid()) AND public.supervises_circle(auth.uid(),OLD.circle_id))) AND
 (OLD.approved OR (NEW.approved,NEW.approved_by,NEW.approved_at) IS DISTINCT FROM (OLD.approved,OLD.approved_by,OLD.approved_at))
 THEN RAISE EXCEPTION 'اعتماد التقارير من صلاحيات الإدارة والمشرفات'; END IF;
 IF (NEW.approved,NEW.approved_by,NEW.approved_at) IS DISTINCT FROM (OLD.approved,OLD.approved_by,OLD.approved_at)
 AND NEW.approved AND NEW.approved_by IS DISTINCT FROM auth.uid() THEN
  RAISE EXCEPTION 'يجب تسجيل هوية مَن اعتمدت التقرير';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_report_approval ON public.memorization_reports;
CREATE TRIGGER guard_report_approval BEFORE UPDATE ON public.memorization_reports FOR EACH ROW EXECUTE FUNCTION public.guard_report_approval();

-- Keep disabled accounts disabled and protect the management accounts.
ALTER POLICY "self update profile" ON public.profiles
 USING (id=auth.uid() AND public.is_staff(auth.uid()))
 WITH CHECK (id=auth.uid() AND public.is_staff(auth.uid()));
CREATE OR REPLACE FUNCTION public.guard_profile_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NOT NULL THEN
  IF NEW.username IS DISTINCT FROM OLD.username THEN RAISE EXCEPTION 'معرّف تسجيل الدخول ثابت'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND
   (NOT public.is_admin(auth.uid()) OR OLD.id=auth.uid() OR public.has_role(OLD.id,'manager')
    OR (public.has_role(OLD.id,'deputy') AND NOT public.has_role(auth.uid(),'manager'))) THEN
   RAISE EXCEPTION 'غير مسموح بتغيير حالة هذا الحساب';
  END IF;
 END IF;
 RETURN NEW;
END $$;
