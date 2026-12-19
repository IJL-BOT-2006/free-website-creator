CREATE TABLE public.circles(id uuid PRIMARY KEY,level text,status text NOT NULL,archived boolean NOT NULL DEFAULT false);
CREATE TABLE public.students(id uuid PRIMARY KEY,level text,status text NOT NULL,circle_id uuid REFERENCES public.circles(id));
CREATE FUNCTION public.can_view_student(_user_id uuid,_student_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT public.is_staff(_user_id) AND (public.is_admin(_user_id) OR EXISTS(SELECT 1 FROM students s JOIN circle_teachers t ON t.circle_id=s.circle_id WHERE s.id=_student_id AND t.teacher_id=_user_id))
$$;
INSERT INTO circles VALUES ('00000000-0000-0000-0000-000000000011','المستوى التمهيدي','active',false),('00000000-0000-0000-0000-000000000012','المستوى الأول','active',false),('00000000-0000-0000-0000-000000000013','المستوى الثاني','active',false);
INSERT INTO students VALUES ('00000000-0000-0000-0000-000000000021','القاعدة النورانية','active','00000000-0000-0000-0000-000000000011');
INSERT INTO circle_teachers VALUES ('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000003');
