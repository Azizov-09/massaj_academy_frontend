import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UserAccess } from '@/entities/permission/model/types';
import { useAuth } from '@/features/authentication/model/use-auth';
import { queryKeys } from '@/shared/api/query-keys';
import { getPermissionTreeApi, getUserAccessApi, updateUserAccessApi } from '../api/permission-api';

export function useUserAccessQuery(targetUserId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: queryKeys.admin.userAccess(userId, targetUserId),
    queryFn: ({ signal }) => getUserAccessApi(targetUserId, signal),
    enabled: Boolean(user && user.role === 'ADMIN' && targetUserId),
  });
}

export function usePermissionTreeQuery() {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: ['admin', userId, 'permission-tree'] as const,
    queryFn: ({ signal }) => getPermissionTreeApi(signal),
    enabled: Boolean(user && user.role === 'ADMIN'),
  });
}

export function useUpdateUserAccessMutation(targetUserId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (payload: UserAccess) => updateUserAccessApi(targetUserId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.userAccess(userId, targetUserId),
        }),
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'users'] }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.userDetail(userId, targetUserId),
        }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]);
    },
  });
}
