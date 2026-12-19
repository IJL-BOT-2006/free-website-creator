-- Isolated synthetic identities; never execute against the production database.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE SQL STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
CREATE FUNCTION public.is_admin(_id uuid) RETURNS boolean LANGUAGE SQL STABLE AS $$ SELECT coalesce(_id='00000000-0000-0000-0000-000000000001'::uuid,false) $$;
CREATE FUNCTION public.is_staff(_id uuid) RETURNS boolean LANGUAGE SQL STABLE AS $$ SELECT coalesce(_id IN ('00000000-0000-0000-0000-000000000001'::uuid,'00000000-0000-0000-0000-000000000002'::uuid,'00000000-0000-0000-0000-000000000003'::uuid,'00000000-0000-0000-0000-000000000004'::uuid),false) $$;
CREATE TABLE circle_teachers(circle_id uuid,teacher_id uuid);
CREATE TABLE circle_supervisors(circle_id uuid,supervisor_id uuid);
CREATE EXTENSION pgcrypto;
CREATE PUBLICATION supabase_realtime;
