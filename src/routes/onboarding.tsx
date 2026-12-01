import { createFileRoute, redirect } from '@tanstack/react-router';
import { OnboardingForm } from '../features/onboarding/components/OnboardingForm';
import { ThemeToggle } from '../shared/components/ThemeToggle';
import { requireAuth } from '../features/auth/utils/authGuard';

export const Route = createFileRoute('/onboarding')({
  beforeLoad: async ({ context }) => {
    const authData = await requireAuth(context);
    if (authData?.role && authData.role !== 'student') {
      throw redirect({ to: '/admin' });
    }
    if (authData?.isOnboarded || authData?.departmentId) {
      throw redirect({ to: '/dashboard' });
    }
    return { authData };
  },
  component: () => (
    <div className="page-shell focused-task-layout relative min-h-screen">
      <div className="fixed top-5 right-6 z-50">
        <ThemeToggle />
      </div>
      <div className="focused-task-container">
        <OnboardingForm />
      </div>
    </div>
  ),
  pendingComponent: () => (
    <div className="page-shell focused-task-layout">
      <div className="focused-task-container">
        <div className="w-full max-w-md mx-auto space-y-4">
          <div className="h-10 bg-surface-raised rounded-lg animate-pulse" />
          <div className="h-28 bg-surface-raised rounded-xl animate-pulse" />
          <div className="h-12 bg-surface-raised rounded-lg animate-pulse" />
        </div>
      </div>
    </div>
  ),
});
