import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';

export const Route = createFileRoute('/api/public/student-archives')({
  server: { handlers: { POST: async ({ request }) => {
    const denied = await authenticateCronRequest(request);
    if (denied) return denied;
    const { generateStudentArchives } = await import('@/lib/student-archives.server');
    const result = await generateStudentArchives();
    return Response.json(result, { status: result.failed ? 503 : 200 });
  } } },
});