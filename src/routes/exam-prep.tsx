import * as React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { AppLayout } from '../shared/components/layout/AppLayout';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { useAuth } from '../features/auth/hooks/useAuth';
import { PageHeader } from '../shared/components/PageHeader';
import { Skeleton } from '../shared/components/Skeleton';
import { requireAuth } from '../features/auth/utils/authGuard';

const ExamWizard = React.lazy(() =>
  import('../features/exam-prep/components/ExamWizard').then((m) => ({ default: m.ExamWizard }))
);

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
      <div className="w-full space-y-6">
        <PageHeader
          eyebrow="Adaptive Practice"
          title="Practice & Mock Exams"
          description="Choose your academic curriculum level, customize test parameters, and launch calibrated questions."
        />
        <React.Suspense
          fallback={
            <div className="space-y-4">
              <Skeleton className="h-16 rounded-xl" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-40 rounded-xl" />
                ))}
              </div>
            </div>
          }
        >
          <ExamWizard />
        </React.Suspense>
      </div>
    </AppLayout>
  );
}
