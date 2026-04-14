import { createFileRoute } from '@tanstack/react-router';
import {
  Bell, CheckCircle2, AlertTriangle, XCircle, Package,
  Clock, Wrench, ClipboardCheck,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useNotifications, type AppNotification } from '@/hooks/useNotifications';

export const Route = createFileRoute('/_layout/notifications')({
  component: NotificationsPage,
});

type NotifType = AppNotification['type'];

const TYPE_CFG: Record<NotifType, {
  icon: typeof Bell; bg: string; text: string; badge: string; label: string;
}> = {
  expired:     { icon: XCircle,        bg: 'bg-red-50',    text: 'text-red-600',    badge: 'bg-red-50 text-red-700 border-red-200',       label: 'Expired' },
  warning:     { icon: AlertTriangle,  bg: 'bg-amber-50',  text: 'text-amber-600',  badge: 'bg-amber-50 text-amber-700 border-amber-200',  label: 'Warning' },
  maintenance: { icon: Wrench,         bg: 'bg-blue-50',   text: 'text-blue-600',   badge: 'bg-blue-50 text-blue-700 border-blue-200',     label: 'Maintenance' },
  inspection:  { icon: ClipboardCheck, bg: 'bg-purple-50', text: 'text-purple-600', badge: 'bg-purple-50 text-purple-700 border-purple-200', label: 'Inspection' },
  info:        { icon: Package,        bg: 'bg-slate-100', text: 'text-slate-600',  badge: 'bg-slate-100 text-slate-600 border-slate-200', label: 'Info' },
};

function formatTime(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60_000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function NotificationsPage() {
  const { data, isLoading } = useNotifications();

  const notifications = data?.data ?? [];
  const unreadCount = data?.unread ?? 0;

  const counts = {
    expired:     notifications.filter((n) => n.type === 'expired').length,
    warning:     notifications.filter((n) => n.type === 'warning').length,
    maintenance: notifications.filter((n) => n.type === 'maintenance').length,
    total:       data?.total ?? 0,
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
          Notifications
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {isLoading ? 'Loading...' : unreadCount > 0 ? `${unreadCount} unread alerts` : 'All caught up'} · Grand Richmond Hotel
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Expired',     value: counts.expired,     type: 'expired'     as NotifType },
          { label: 'Warning',     value: counts.warning,     type: 'warning'     as NotifType },
          { label: 'Maintenance', value: counts.maintenance, type: 'maintenance' as NotifType },
          { label: 'Total',       value: counts.total,       type: 'info'        as NotifType },
        ].map(({ label, value, type }) => {
          const cfg = TYPE_CFG[type];
          const Icon = cfg.icon;
          return (
            <Card key={label} className="shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-8 h-8 ${cfg.bg} rounded-md flex items-center justify-center shrink-0`}>
                  <Icon className={`w-4 h-4 ${cfg.text}`} />
                </div>
                <div>
                  {isLoading ? (
                    <Skeleton className="h-6 w-8 mb-1" />
                  ) : (
                    <p className="text-lg font-extrabold text-foreground" style={{ fontFamily: 'Manrope, sans-serif' }}>{value}</p>
                  )}
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Notification list */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base flex items-center gap-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
            <Bell className="w-4 h-4" />
            Recent Alerts
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="divide-y divide-border">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-start gap-4 p-4">
                  <Skeleton className="w-9 h-9 rounded-md shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-52" />
                    <Skeleton className="h-3 w-72" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mb-3">
                <CheckCircle2 className="w-6 h-6 text-green-600" />
              </div>
              <p className="font-semibold text-foreground">All clear</p>
              <p className="text-sm text-muted-foreground mt-1">No active alerts at this time.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.map((notif) => {
                const cfg = TYPE_CFG[notif.type];
                const Icon = cfg.icon;
                return (
                  <div
                    key={notif.id}
                    className={`flex items-start gap-4 p-4 transition-colors hover:bg-muted/30 ${!notif.read ? 'bg-accent/20' : ''}`}
                  >
                    <div className={`w-9 h-9 ${cfg.bg} rounded-md flex items-center justify-center shrink-0 mt-0.5`}>
                      <Icon className={`w-4 h-4 ${cfg.text}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm font-semibold ${!notif.read ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {notif.title}
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          {!notif.read && (
                            <span className="w-2 h-2 rounded-full bg-[#162839] shrink-0" />
                          )}
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />{formatTime(notif.createdAt)}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{notif.description}</p>
                      <Badge variant="outline" className={`mt-2 text-[10px] font-semibold ${cfg.badge}`}>
                        {cfg.label}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
