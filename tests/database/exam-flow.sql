-- Exercise the actual exam migration functions with synthetic data.
BEGIN;
INSERT INTO exam_lessons(id,level,title) VALUES ('test-lesson',2,'درس تجريبي');
INSERT INTO exam_questions(id,lesson_id,content) VALUES
 ('test-q1','test-lesson','{"kind":"single","prompt":"اختيار","options":["أ","ب"],"answer":"أ","points":2,"explanation":"secret"}'),
 ('test-q2','test-lesson','{"kind":"written","prompt":"كتابي","answer":"نص","points":3}');
INSERT INTO circle_teachers VALUES ('00000000-0000-0000-0000-000000000010','00000000-0000-0000-0000-000000000002');
INSERT INTO circle_supervisors VALUES ('00000000-0000-0000-0000-000000000010','00000000-0000-0000-0000-000000000004');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
DO $$ DECLARE l jsonb; second jsonb; BEGIN
 l:=exam_copy_link(2,ARRAY['test-lesson'],2);
 second:=exam_copy_link(2,ARRAY['test-lesson','test-lesson'],2);
 ASSERT l->>'token'=second->>'token','same settings must reuse link';
 ASSERT (exam_copy_named_link(2,ARRAY['test-lesson'],2,'طالبة تجريبية')->>'recipient_name')='طالبة تجريبية';
 PERFORM set_config('test.token',l->>'token',true);
 BEGIN PERFORM exam_copy_link(2,ARRAY['test-lesson'],3); RAISE EXCEPTION 'TEST_UNEXPECTED_SUCCESS'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='TEST_UNEXPECTED_SUCCESS' THEN RAISE; END IF; END;
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub','',true);
DO $$ DECLARE a jsonb; aid uuid; result jsonb; secret text:=repeat('a',48); BEGIN
 ASSERT (exam_public_link(current_setting('test.token'))->>'count')::int=2;
 a:=exam_start(current_setting('test.token'),'طالبة تجريبية',secret);
 aid:=(a->>'id')::uuid;
 ASSERT jsonb_array_length(a->'snapshot')=2;
 ASSERT NOT EXISTS(SELECT 1 FROM jsonb_array_elements(a->'snapshot') q WHERE q ? 'answer' OR q ? 'explanation');
 ASSERT NOT (a ? 'secret_hash' OR a ? 'grades');
 PERFORM set_config('test.attempt',aid::text,true);
 BEGIN PERFORM exam_public_attempt(aid,repeat('b',48)); RAISE EXCEPTION 'TEST_UNEXPECTED_SUCCESS'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='TEST_UNEXPECTED_SUCCESS' THEN RAISE; END IF; END;
 BEGIN PERFORM exam_save(aid,secret,'{"unrecognized":"x"}',false); RAISE EXCEPTION 'TEST_UNEXPECTED_SUCCESS'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='TEST_UNEXPECTED_SUCCESS' THEN RAISE; END IF; END;
 result:=exam_save(aid,secret,'{"test-q1":"أ","test-q2":"نص"}',false);
 ASSERT result->>'status'='started';
 ASSERT exam_public_attempt(aid,secret)->'responses'->>'test-q2'='نص';
 result:=exam_save(aid,secret,'{"test-q1":"أ","test-q2":"نص"}',true);
 ASSERT result->>'status'='submitted';
 ASSERT (result->>'score')::numeric=2 AND (result->>'pending')::int=1 AND (result->>'total')::numeric=5;
 result:=exam_save(aid,secret,'{"test-q1":"ب"}',true);
 ASSERT result->'responses'->>'test-q1'='أ','submitted answers must be immutable';
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
DO $$ BEGIN
 ASSERT (SELECT count(*) FROM exam_attempts)=0,'unrelated teacher read denied';
 BEGIN PERFORM exam_grade(current_setting('test.attempt')::uuid,'test-q2',3); RAISE EXCEPTION 'TEST_UNEXPECTED_SUCCESS'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='TEST_UNEXPECTED_SUCCESS' THEN RAISE; END IF; END;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',true);
DO $$ BEGIN
 ASSERT (SELECT count(*) FROM exam_attempts)=1,'assigned supervisor can read';
 PERFORM exam_grade(current_setting('test.attempt')::uuid,'test-q2',3);
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
DO $$ BEGIN
 ASSERT (SELECT count(*) FROM exam_notifications)=1,'one submission notification only';
 ASSERT (SELECT score=5 AND pending=0 FROM exam_attempts WHERE id=current_setting('test.attempt')::uuid);
 UPDATE exam_links SET active=false WHERE token=current_setting('test.token');
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $$ BEGIN ASSERT exam_public_link(current_setting('test.token')) IS NULL,'disabled link unavailable'; END $$;
ROLLBACK;
