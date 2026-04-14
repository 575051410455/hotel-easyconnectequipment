import { createFileRoute } from '@tanstack/react-router';
import { Building2, Package, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import { useDashboardStats, useExpiringEquipment, useStatusDistribution } from '@/hooks/useDashboard';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

export const Route = createFileRoute('/_layout/')({
  component: Dashboard,
});

function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: expiringEquipment, isLoading: expiringLoading } = useExpiringEquipment();
  const { data: chartData, isLoading: chartLoading } = useStatusDistribution();

  const STATUS_CONFIG = {
    active:  { label: 'Active',  badge: 'bg-green-50 text-green-700 border-green-200',   days: 'text-green-700' },
    warning: { label: 'Warning', badge: 'bg-amber-50 text-amber-700 border-amber-200',   days: 'text-amber-600' },
    expired: { label: 'Expired', badge: 'bg-red-50 text-red-700 border-red-200',         days: 'text-red-700' },
  } as const;

  const kpis = [
    { label: 'Total Rooms',        sublabel: 'Capacity',  value: stats?.totalRooms,     Icon: Building2,    iconBg: 'bg-slate-100',     iconColor: 'text-[#162839]', valColor: 'text-foreground' },
    { label: 'Inventory Items',    sublabel: 'Assets',    value: stats?.totalEquipment, Icon: Package,      iconBg: 'bg-slate-100',     iconColor: 'text-[#162839]', valColor: 'text-foreground' },
    { label: 'Active Status',      sublabel: 'Healthy',   value: stats?.active,         Icon: CheckCircle2, iconBg: 'bg-green-50',      iconColor: 'text-green-600', valColor: 'text-green-700' },
    { label: 'Attention Required', sublabel: 'Soon',      value: stats?.warning,        Icon: AlertTriangle,iconBg: 'bg-amber-50',      iconColor: 'text-amber-600', valColor: 'text-amber-600' },
    { label: 'Expired Compliance', sublabel: 'Immediate', value: stats?.expired,        Icon: XCircle,      iconBg: 'bg-red-50',        iconColor: 'text-red-600',   valColor: 'text-red-700' },
  ];

  if (statsLoading || expiringLoading || chartLoading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="shadow-sm">
              <CardContent className="p-6 space-y-3">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-10 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[0, 1].map((i) => (
            <Card key={i} className="shadow-sm">
              <CardContent className="p-6">
                <Skeleton className="h-64 w-full rounded-lg" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
          Property Overview
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">Asset dashboard · Grand Richmond Hotel</p>
      </div>

      {/* KPI bento grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map(({ label, sublabel, value, Icon, iconBg, iconColor, valColor }) => (
          <Card key={label} className="shadow-sm hover:-translate-y-0.5 transition-transform duration-200 border-l-4" style={{ borderLeftColor: '#162839' }}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className={`w-9 h-9 ${iconBg} rounded-md flex items-center justify-center`}>
                  <Icon className={`w-4 h-4 ${iconColor}`} />
                </div>
                <span className="text-xs font-medium text-muted-foreground">{sublabel}</span>
              </div>
              <div className={`text-3xl font-extrabold ${valColor}`} style={{ fontFamily: 'Manrope, sans-serif' }}>
                {value ?? '—'}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts + expiry table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Donut chart */}
        <Card className="lg:col-span-5 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base" style={{ fontFamily: 'Manrope, sans-serif' }}>Asset Distribution</CardTitle>
            <CardDescription>Equipment status breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative" style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} cx="50%" cy="50%" innerRadius={68} outerRadius={100} paddingAngle={2} dataKey="value">
                    {chartData?.map((entry: { name: string; value: number; color: string }, i: number) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '0.375rem',
                      fontSize: '0.75rem',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-3xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
                  {stats?.totalEquipment}
                </div>
                <div className="text-xs text-muted-foreground">Total</div>
              </div>
            </div>
            {chartData && (
              <div className="flex flex-wrap justify-center gap-4 mt-2">
                {chartData.map((entry: { name: string; color: string }) => (
                  <div key={entry.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: entry.color }} />
                    {entry.name}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Expiring equipment table */}
        <Card className="lg:col-span-7 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base" style={{ fontFamily: 'Manrope, sans-serif' }}>Equipment Expiring Soon</CardTitle>
            <CardDescription>Items approaching or past warranty expiration</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {['Status', 'Room', 'Equipment', 'Brand', 'Days'].map((h, i) => (
                      <th
                        key={h}
                        className={`py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide
                          ${i === 0 ? 'px-6 text-left' : i === 4 ? 'px-6 text-right' : 'px-4 text-left'}
                          ${i === 2 ? 'hidden sm:table-cell' : ''}
                          ${i === 3 ? 'hidden md:table-cell' : ''}`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {expiringEquipment?.map((item: any) => {
                    const cfg = STATUS_CONFIG[item.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.active;
                    return (
                      <tr key={item.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                        <td className="px-6 py-3">
                          <Badge variant="outline" className={`text-xs font-semibold ${cfg.badge}`}>
                            {cfg.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">{item.roomNumber}</td>
                        <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{item.equipmentType}</td>
                        <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{item.brand}</td>
                        <td className={`px-6 py-3 text-right font-bold ${cfg.days}`}>{item.daysRemaining}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
