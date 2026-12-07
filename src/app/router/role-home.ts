import type { UserRole } from '@/entities/user/model/types';
import { ROUTES } from '@/shared/constants/routes';

export function getHomeRouteForRole(role: UserRole): string {
  return role === 'ADMIN' ? ROUTES.ADMIN_DASHBOARD : ROUTES.LEARNING_HOME;
}
