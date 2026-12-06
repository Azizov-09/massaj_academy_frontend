import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/authentication/model/auth-context';
import { queryKeys } from '@/shared/api/query-keys';
import { fetchAdminDashboardApi } from '../api/dashboard-api';

export function useDashboardQuery() {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: queryKeys.admin.dashboard(userId),
    queryFn: ({ signal }) => fetchAdminDashboardApi(signal),
    enabled: Boolean(user && user.role === 'ADMIN'),
  });
}
