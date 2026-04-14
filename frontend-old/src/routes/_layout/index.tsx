import { createFileRoute } from '@tanstack/react-router';
import { Building2, Package, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';
import { useDashboardStats, useExpiringEquipment, useStatusDistribution } from '@/hooks/useDashboard';

export const Route = createFileRoute('/_layout/')({
  component: Dashboard,
});

function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: expiringEquipment, isLoading: expiringLoading } = useExpiringEquipment();
  const { data: chartData, isLoading: chartLoading } = useStatusDistribution();

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      active: 'bg-emerald-100 text-emerald-700',
      warning: 'bg-amber-100 text-amber-700',
      expired: 'bg-red-100 text-red-700',
    };
    return (
      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
        {status === 'active' ? 'Active' : status === 'warning' ? 'Warning' : 'Expired'}
      </span>
    );
  };

  if (statsLoading || expiringLoading || chartLoading) {
    return (
      <div className="mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-6 border border-neutral-200 h-24" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <div className="bg-white rounded-xl p-6 border border-neutral-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-neutral-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-5 h-5 text-neutral-700" />
            </div>
            <span className="text-neutral-600 text-sm">Total Rooms</span>
          </div>
          <div className="text-3xl font-bold text-neutral-900">{stats?.totalRooms}</div>
        </div>
        <div className="bg-white rounded-xl p-6 border border-neutral-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-neutral-100 rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-neutral-700" />
            </div>
            <span className="text-neutral-600 text-sm">Total Equipment</span>
          </div>
          <div className="text-3xl font-bold text-neutral-900">{stats?.totalEquipment}</div>
        </div>
        <div className="bg-white rounded-xl p-6 border border-neutral-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="text-neutral-600 text-sm">Active</span>
          </div>
          <div className="text-3xl font-bold text-emerald-600">{stats?.active}</div>
        </div>
        <div className="bg-white rounded-xl p-6 border border-neutral-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <span className="text-neutral-600 text-sm">Warning</span>
          </div>
          <div className="text-3xl font-bold text-amber-600">{stats?.warning}</div>
        </div>
        <div className="bg-white rounded-xl p-6 border border-neutral-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
            <span className="text-neutral-600 text-sm">Expired</span>
          </div>
          <div className="text-3xl font-bold text-red-600">{stats?.expired}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donut Chart */}
        <div className="bg-white rounded-xl p-6 border border-neutral-200">
          <h2 className="text-lg font-semibold text-neutral-900 mb-6">Equipment Status Distribution</h2>
          <div className="relative" style={{ width: '100%', height: '320px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={110}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {chartData?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value: string) => (
                    <span className="text-sm text-neutral-600">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 -mt-4 text-center pointer-events-none">
              <div className="text-3xl font-bold text-neutral-900">{stats?.totalEquipment}</div>
              <div className="text-sm text-neutral-600">Total</div>
            </div>
          </div>
        </div>

        {/* Alerts Table */}
        <div className="bg-white rounded-xl p-6 border border-neutral-200">
          <h2 className="text-lg font-semibold text-neutral-900 mb-6">Equipment Expiring Soon</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-neutral-200">
                  <th className="text-left py-3 px-2 text-xs text-neutral-600 font-medium">Status</th>
                  <th className="text-left py-3 px-2 text-xs text-neutral-600 font-medium">Room</th>
                  <th className="text-left py-3 px-2 text-xs text-neutral-600 font-medium">Equipment</th>
                  <th className="text-left py-3 px-2 text-xs text-neutral-600 font-medium">Brand/Model</th>
                  <th className="text-left py-3 px-2 text-xs text-neutral-600 font-medium">Expiry</th>
                  <th className="text-right py-3 px-2 text-xs text-neutral-600 font-medium">Days</th>
                </tr>
              </thead>
              <tbody>
                {expiringEquipment?.map((item) => (
                  <tr key={item.id} className="border-b border-neutral-100">
                    <td className="py-3 px-2">{getStatusBadge(item.status)}</td>
                    <td className="py-3 px-2 text-sm text-neutral-900">{item.roomNumber}</td>
                    <td className="py-3 px-2 text-sm text-neutral-600">{item.equipmentType}</td>
                    <td className="py-3 px-2 text-sm text-neutral-600">{item.brand} {item.model}</td>
                    <td className="py-3 px-2 text-sm text-neutral-600">{item.warrantyExpiry}</td>
                    <td className="py-3 px-2 text-right">
                      <span className={`text-sm font-semibold ${
                        item.status === 'expired' ? 'text-red-600' :
                        item.status === 'warning' ? 'text-amber-600' : 'text-emerald-600'
                      }`}>
                        {item.daysRemaining}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
