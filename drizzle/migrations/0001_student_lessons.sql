CREATE TABLE public.student_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  lesson_date date NOT NULL DEFAULT current_date,
  recitation text, revision text, homework text, tajweed text, note text,
  score numeric CHECK (score IS NULL OR (score >= 0 AND score <= 10)),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX student_lessons_student_date ON public.student_lessons(student_id, lesson_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_lessons TO authenticated;
GRANT ALL ON public.student_lessons TO service_role;
ALTER TABLE public.student_lessons ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.can_view_student(_user_id uuid, _student_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_admin(_user_id) OR EXISTS (
    SELECT 1 FROM public.students s WHERE s.id = _student_id AND s.circle_id IS NOT NULL
      AND (public.teaches_circle(_user_id, s.circle_id) OR public.supervises_circle(_user_id, s.circle_id)))
$$;
CREATE POLICY "staff of student read" ON public.student_lessons FOR SELECT TO authenticated USING (public.can_view_student(auth.uid(), student_id));
CREATE POLICY "staff of student insert" ON public.student_lessons FOR INSERT TO authenticated WITH CHECK (public.can_view_student(auth.uid(), student_id));
CREATE POLICY "staff of student update" ON public.student_lessons FOR UPDATE TO authenticated USING (public.can_view_student(auth.uid(), student_id)) WITH CHECK (public.can_view_student(auth.uid(), student_id));
CREATE POLICY "staff of student delete" ON public.student_lessons FOR DELETE TO authenticated USING (public.can_view_student(auth.uid(), student_id));
CREATE TRIGGER t_student_lessons_updated BEFORE UPDATE ON public.student_lessons FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();