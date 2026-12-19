BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
DO $$ BEGIN
 BEGIN PERFORM promote_student_level('00000000-0000-0000-0000-000000000021','القاعدة النورانية',1,NULL,98); RAISE EXCEPTION 'TEST_UNEXPECTED_SUCCESS'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='TEST_UNEXPECTED_SUCCESS' THEN RAISE; END IF; END;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
DO $$ BEGIN
 BEGIN PERFORM promote_student_level('00000000-0000-0000-0000-000000000021','القاعدة النورانية',1,'00000000-0000-0000-0000-000000000013',98); RAISE EXCEPTION 'TEST_UNEXPECTED_SUCCESS'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='TEST_UNEXPECTED_SUCCESS' THEN RAISE; END IF; END;
 ASSERT (SELECT count(*) FROM student_level_completions)=0;
 PERFORM promote_student_level('00000000-0000-0000-0000-000000000021','القاعدة النورانية',1,'00000000-0000-0000-0000-000000000012',98);
 ASSERT (SELECT count(*) FROM student_level_completions WHERE level_index=0 AND score=98)=1;
 BEGIN PERFORM promote_student_level('00000000-0000-0000-0000-000000000021','القاعدة النورانية',1,'00000000-0000-0000-0000-000000000012',98); RAISE EXCEPTION 'TEST_UNEXPECTED_SUCCESS'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='TEST_UNEXPECTED_SUCCESS' THEN RAISE; END IF; END;
 ASSERT (SELECT count(*) FROM student_level_completions)=1;
END $$;
RESET ROLE;
DO $$ BEGIN ASSERT (SELECT level='المستوى الأول' AND circle_id='00000000-0000-0000-0000-000000000012' FROM students WHERE id='00000000-0000-0000-0000-000000000021'); END $$;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
DO $$ BEGIN ASSERT (SELECT count(*) FROM student_level_completions)=0; END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
DO $$ BEGIN ASSERT (SELECT count(*) FROM student_level_completions)=1; END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
DO $$ BEGIN
 PERFORM promote_student_level('00000000-0000-0000-0000-000000000021','المستوى الأول',2,NULL,100);
 ASSERT (SELECT count(*) FROM student_level_completions)=2;
 ASSERT (SELECT score FROM student_level_completions WHERE level_index=0)=98;
END $$;
RESET ROLE;
DO $$ BEGIN ASSERT (SELECT level='المستوى الثاني' AND circle_id IS NULL FROM students WHERE id='00000000-0000-0000-0000-000000000021'); END $$;
ROLLBACK;
