import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

const SETTINGS_KEY = ['settings'] as const;

export interface AppSettings {
  hotelName: string;
  propertyCode: string;
  defaultFloorCount: string;
  warrantyAlertDays: string;
  maintenanceFrequency: string;
  theme: string;
  language: string;
}

export function useSettings() {
  return useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: async () => {
      const res = await api.settings.$get();
      if (!res.ok) throw new Error('Failed to fetch settings');
      return res.json() as Promise<AppSettings>;
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<AppSettings>) => {
      const res = await api.settings.$put({ json: data });
      if (!res.ok) throw new Error('Failed to update settings');
      return res.json() as Promise<AppSettings>;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(SETTINGS_KEY, data);
    },
  });
}
