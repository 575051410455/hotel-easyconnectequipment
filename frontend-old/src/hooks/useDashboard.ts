import { queryOptions, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { DashboardStats } from '@/shared/types';

interface ExpiringEquipment {
  id: number;
  code: string;
  roomNumber: string;
  floor: number;
  equipmentType: string;
  brand: string;
  model: string;
  warrantyExpiry: string;
  daysRemaining: number;
  status: string;
}

interface StatusDistribution {
  name: string;
  value: number;
  color: string;
}

export const dashboardStatsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.dashboard.stats,
    queryFn: () => api.get<DashboardStats>('/api/dashboard/stats'),
  });

export const expiringEquipmentQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.dashboard.expiring,
    queryFn: () => api.get<ExpiringEquipment[]>('/api/dashboard/expiring'),
  });

export const statusDistributionQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.dashboard.statusDistribution,
    queryFn: () => api.get<StatusDistribution[]>('/api/dashboard/status-distribution'),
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
