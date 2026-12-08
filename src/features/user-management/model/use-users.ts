import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UserStatus } from '@/entities/user/model/types';
import { useAuth } from '@/features/authentication/model/use-auth';
import { queryKeys } from '@/shared/api/query-keys';
import {
  createUserApi,
  deleteUserApi,
  getUserDetailApi,
  listUsersApi,
  toggleUserStatusApi,
  updateUserApi,
  updateUserPasswordApi,
  type CreateUserPayload,
  type ListUsersParams,
  type UpdateUserPayload,
} from '../api/user-api';

export function useUsersQuery(params: ListUsersParams) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  const normalizedParams = {
    page: params.page ?? 1,
    limit: params.limit ?? 8,
    search: params.search?.trim() || undefined,
    status: params.status,
    accessMode: params.accessMode,
  };

  return useQuery({
    queryKey: queryKeys.admin.users(userId, normalizedParams),
    queryFn: ({ signal }) => listUsersApi(normalizedParams, signal),
    enabled: Boolean(user && user.role === 'ADMIN'),
  });
}

export function useUserDetailQuery(targetUserId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: queryKeys.admin.userDetail(userId, targetUserId),
    queryFn: ({ signal }) => getUserDetailApi(targetUserId, signal),
    enabled: Boolean(user && user.role === 'ADMIN' && targetUserId),
  });
}

export function useCreateUserMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (payload: CreateUserPayload) => createUserApi(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'users'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
      ]);
    },
  });
}

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: ({ targetUserId, payload }: { targetUserId: string; payload: UpdateUserPayload }) =>
      updateUserApi(targetUserId, payload),
    onSuccess: async (_data, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'users'] }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.userDetail(userId, vars.targetUserId),
        }),
      ]);
    },
  });
}

export function useUpdateUserPasswordMutation() {
  return useMutation({
    mutationFn: ({ targetUserId, newPassword }: { targetUserId: string; newPassword: string }) =>
      updateUserPasswordApi(targetUserId, newPassword),
  });
}

export function useToggleUserStatusMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: ({ targetUserId, status }: { targetUserId: string; status: UserStatus }) =>
      toggleUserStatusApi(targetUserId, status),
    onSuccess: async (_data, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'users'] }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.userDetail(userId, vars.targetUserId),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
      ]);
    },
  });
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (targetUserId: string) => deleteUserApi(targetUserId),
    onSuccess: async (_data, targetUserId) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'users'] }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.userDetail(userId, targetUserId),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
      ]);
    },
  });
}
