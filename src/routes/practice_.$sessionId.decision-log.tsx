import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '../features/auth/utils/authGuard';

export const Route = createFileRoute('/practice_/$sessionId/decision-log')({
  beforeLoad: async ({ context }) => {
    return requireAuth(context, {
      allowedRoles: ['student', 'admin', 'superAdmin'],
      requireOnboarded: false,
    });
  },
});
