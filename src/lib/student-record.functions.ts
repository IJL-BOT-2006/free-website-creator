import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Json } from '@/integrations/supabase/types';

export const saveStudentMonth = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ studentId: z.string().uuid(), month: z.string().regex(/^\d{4}-\d{2}$/), rows: z.array(z.record(z.unknown())).max(200) }).parse(value))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('save_student_month', { _student: data.studentId, _month: data.month, _rows: data.rows as Json });
    if (error) throw new Error(error.message);
    return { saved: true };
  });