import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UserAccess } from '@/entities/permission/model/types';
import { useAuth } from '@/features/authentication/model/auth-context';
import { queryKeys } from '@/shared/api/query-keys';
import { getUserAccessApi, updateUserAccessApi } from '../api/permission-api';

export function useUserAccessQuery(targetUserId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: ['admin', userId, 'user-access', targetUserId] as const,
    queryFn: ({ signal }) => getUserAccessApi(targetUserId, signal),
    enabled: Boolean(user && user.role === 'ADMIN' && targetUserId),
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
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'user-access', targetUserId] }),
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'users'] }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.userDetail(userId, targetUserId),
        }),
      ]);
    },
  });
}
