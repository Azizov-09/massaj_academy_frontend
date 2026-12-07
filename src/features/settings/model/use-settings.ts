import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/authentication/model/use-auth';
import { queryKeys } from '@/shared/api/query-keys';
import {
  getAdminSettingsApi,
  updateAdminPasswordApi,
  updatePlatformSettingsApi,
} from '../api/settings-api';

export function useAdminSettingsQuery() {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: queryKeys.admin.settings(userId),
    queryFn: ({ signal }) => getAdminSettingsApi(signal),
    enabled: Boolean(user && user.role === 'ADMIN'),
  });
}

export function useUpdateAdminPasswordMutation() {
  return useMutation({
    mutationFn: (payload: { oldPassword: string; newPassword: string }) =>
      updateAdminPasswordApi(payload),
  });
}

export function useUpdatePlatformSettingsMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (payload: { platformName: string }) => updatePlatformSettingsApi(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.settings(userId) });
    },
  });
}
