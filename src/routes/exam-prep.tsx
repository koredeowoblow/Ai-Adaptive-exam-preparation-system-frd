import { createFileRoute } from '@tanstack/react-router';
import { AppLayout } from '../shared/components/layout/AppLayout';
import { ExamWizard } from '../features/exam-prep/components/ExamWizard';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { useAuth } from '../features/auth/hooks/useAuth';
import { PageHeader } from '../shared/components/PageHeader';
import { requireAuth } from '../features/auth/utils/authGuard';

export const Route = createFileRoute('/exam-prep')({
  beforeLoad: async ({ context }) => {
    return requireAuth(context, {
      allowedRoles: ['student'],
      requireOnboarded: true,
    });
  },
  component: ExamPrepRoute,
});

function ExamPrepRoute() {
  useDocumentTitle('Practice EduAdapt');
  const { user } = useAuth();

  return (
    <AppLayout userName={user?.name || "Student"}>
      <div className="w-full max-w-[1440px] mx-auto space-y-6">
        <PageHeader
          eyebrow="Adaptive Practice"
          title="Practice & Mock Exams"
          description="Choose your academic curriculum level, customize test parameters, and launch calibrated questions."
        />
        <ExamWizard />
      </div>
    </AppLayout>
  );
}
