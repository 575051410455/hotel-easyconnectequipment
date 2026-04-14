import { queryOptions, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';

export const dashboardStatsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.dashboard.stats,
    queryFn: async () => {
      const res = await api.dashboard.stats.$get();
      if (!res.ok) throw new Error('Failed to fetch stats');
      return res.json();
    },
  });

export const expiringEquipmentQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.dashboard.expiring,
    queryFn: async () => {
      const res = await api.dashboard.expiring.$get();
      if (!res.ok) throw new Error('Failed to fetch expiring equipment');
      return res.json();
    },
  });

export const statusDistributionQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.dashboard.statusDistribution,
    queryFn: async () => {
      const res = await api.dashboard['status-distribution'].$get();
      if (!res.ok) throw new Error('Failed to fetch status distribution');
      return res.json();
    },
  });

export function useDashboardStats() {
  return useQuery(dashboardStatsQueryOptions());
}

export function useExpiringEquipment() {
  return useQuery(expiringEquipmentQueryOptions());
}

export function useStatusDistribution() {
  return useQuery(statusDistributionQueryOptions());
}
