-- Restrict staff exam records and notifications to active accounts.
BEGIN;
CREATE OR REPLACE FUNCTION public.exam_can_view(_owner uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT public.is_staff(auth.uid()) AND (
   public.is_admin(auth.uid()) OR auth.uid()=_owner OR EXISTS(
     SELECT 1 FROM public.circle_supervisors s
     JOIN public.circle_teachers t ON s.circle_id=t.circle_id
     WHERE s.supervisor_id=auth.uid() AND t.teacher_id=_owner
   )
 )
$$;
ALTER POLICY "exam_links_update" ON public.exam_links
 USING (public.is_staff(auth.uid()) AND (owner_id=auth.uid() OR public.is_admin(auth.uid())))
 WITH CHECK (public.is_staff(auth.uid()) AND (owner_id=auth.uid() OR public.is_admin(auth.uid())));
ALTER POLICY "exam_notifications_read" ON public.exam_notifications
 USING (public.is_staff(auth.uid()) AND user_id=auth.uid());
ALTER POLICY "exam_notifications_update" ON public.exam_notifications
 USING (public.is_staff(auth.uid()) AND user_id=auth.uid())
 WITH CHECK (public.is_staff(auth.uid()) AND user_id=auth.uid());
REVOKE EXECUTE ON FUNCTION public.exam_catalog(), public.exam_copy_link(integer,text[],integer), public.exam_grade(uuid,text,numeric), public.exam_can_view(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.exam_catalog(), public.exam_copy_link(integer,text[],integer), public.exam_grade(uuid,text,numeric), public.exam_can_view(uuid) TO authenticated;
COMMIT;
