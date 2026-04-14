import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

const NOTIFICATIONS_KEY = ['notifications'] as const;

export interface AppNotification {
  id: string;
  type: 'expired' | 'warning' | 'maintenance' | 'inspection' | 'info';
  title: string;
  description: string;
  roomNumber?: string;
  equipmentType?: string;
  daysRemaining?: number;
  createdAt: string;
  read: boolean;
}

export interface NotificationsResponse {
  data: AppNotification[];
  total: number;
  unread: number;
}

export function useNotifications() {
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: async () => {
      const res = await api.notifications.$get();
      if (!res.ok) throw new Error('Failed to fetch notifications');
      return res.json() as Promise<NotificationsResponse>;
    },
    refetchInterval: 60_000, // refresh every 60s
  });
}
