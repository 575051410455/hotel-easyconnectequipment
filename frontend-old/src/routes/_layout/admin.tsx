import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity, AlertTriangle, CheckCircle, Clock, Search, Wrench, XCircle,
  MapPin, User, Shield, Filter
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useDashboardStats } from '@/hooks/useDashboard';
import { useInspectionList } from '@/hooks/useInspections';
import { useMaintenanceList } from '@/hooks/useMaintenance';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';

export const Route = createFileRoute('/_layout/admin')({
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  const { data: stats } = useDashboardStats();
  const [activeTab, setActiveTab] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [inspectorFilter, setInspectorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [warrantyDays, setWarrantyDays] = useState(30);

  const { data: floorIssues } = useQuery({
    queryKey: queryKeys.admin.floorIssues,
    queryFn: () => api.get<{ name: string; issues: number; total: number }[]>('/api/admin/floor-issues'),
  });

  const { data: inspectionResults } = useQuery({
    queryKey: queryKeys.admin.inspectionResults,
    queryFn: () => api.get<{ name: string; value: number; color: string }[]>('/api/admin/inspection-results'),
  });

  const { data: inspections } = useInspectionList({
    search: searchTerm || undefined,
    inspector: inspectorFilter === 'all' ? undefined : inspectorFilter,
    result: statusFilter === 'all' ? undefined : statusFilter as 'pass' | 'minor' | 'major',
    department: departmentFilter === 'all' ? undefined : departmentFilter,
  });

  const { data: maintenance } = useMaintenanceList();

  const { data: warrantyAlerts } = useQuery({
    queryKey: queryKeys.admin.warrantyAlerts(warrantyDays),
    queryFn: () => api.get<{ id: number; code: string; equipmentType: string; roomNumber: string; brand: string; warrantyExpiry: string; daysRemaining: number }[]>('/api/admin/warranty-alerts', { days: warrantyDays }),
  });

  const tabs = ['overview', 'inspections', 'maintenance', 'warranty'];

  const getResultBadge = (result: string) => {
    const config: Record<string, { bg: string; icon: typeof CheckCircle; label: string }> = {
      pass: { bg: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Pass' },
      minor: { bg: 'bg-yellow-100 text-yellow-800', icon: AlertTriangle, label: 'Minor Issue' },
      major: { bg: 'bg-red-100 text-red-800', icon: XCircle, label: 'Major Issue' },
    };
    const c = config[result] || { bg: 'bg-neutral-100', icon: CheckCircle, label: result };
    const Icon = c.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${c.bg}`}>
        <Icon className="w-3 h-3" />
        {c.label}
      </span>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const colors: Record<string, string> = {
      high: 'bg-red-100 text-red-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-green-100 text-green-800',
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[priority] || 'bg-neutral-100'}`}>
        {priority.charAt(0).toUpperCase() + priority.slice(1)}
      </span>
    );
  };

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {[
          { label: 'Total Equipment', value: stats?.totalEquipment, icon: Wrench, color: 'text-indigo-600' },
          { label: 'Active', value: stats?.active, icon: CheckCircle, color: 'text-emerald-600' },
          { label: 'Warning', value: stats?.warning, icon: Activity, color: 'text-amber-600' },
          { label: 'Critical Issues', value: stats?.expired, icon: AlertTriangle, color: 'text-red-600' },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-xl border border-neutral-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-neutral-600 text-sm">{card.label}</p>
                <p className={`text-2xl font-bold ${card.color}`}>{card.value ?? '-'}</p>
              </div>
              <card.icon className={`w-8 h-8 ${card.color}`} />
            </div>
          </div>
        ))}
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 mb-6 bg-neutral-100 p-1 rounded-lg w-fit">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab ? 'bg-white shadow-sm text-neutral-900' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <h3 className="text-lg font-semibold mb-4">Issues by Floor</h3>
            <div style={{ width: '100%', height: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={floorIssues}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <RechartsTooltip />
                  <Bar dataKey="issues" fill="#FF8042" name="Issues" />
                  <Bar dataKey="total" fill="#0088FE" name="Total Equipment" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <h3 className="text-lg font-semibold mb-4">Inspection Results Distribution</h3>
            <div style={{ width: '100%', height: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={inspectionResults} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {inspectionResults?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'inspections' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Filter className="w-5 h-5" />
              <h3 className="font-semibold">Filters</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search..." className="w-full pl-10 pr-4 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2 border border-neutral-300 rounded-lg bg-white">
                <option value="all">All statuses</option>
                <option value="pass">Pass</option>
                <option value="minor">Minor Issue</option>
                <option value="major">Major Issue</option>
              </select>
              <select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)} className="px-4 py-2 border border-neutral-300 rounded-lg bg-white">
                <option value="all">All departments</option>
                <option value="Technical Department">Technical</option>
                <option value="Housekeeping Department">Housekeeping</option>
              </select>
              <button onClick={() => { setSearchTerm(''); setInspectorFilter('all'); setStatusFilter('all'); setDepartmentFilter('all'); }} className="px-4 py-2 border border-neutral-300 rounded-lg hover:bg-neutral-50">
                Clear Filters
              </button>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-neutral-50 border-b">
                <tr>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Equipment</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Inspector</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Result</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Location</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Notes</th>
                </tr>
              </thead>
              <tbody>
                {inspections?.data.map((ins) => (
                  <tr key={ins.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                    <td className="py-3 px-4"><div><p className="font-medium text-sm">{ins.equipmentType}</p><p className="text-xs text-neutral-500">{ins.equipmentCode}</p></div></td>
                    <td className="py-3 px-4 text-sm"><div className="flex items-center gap-2"><User className="w-4 h-4" />{ins.inspectorName}</div></td>
                    <td className="py-3 px-4">{getResultBadge(ins.result)}</td>
                    <td className="py-3 px-4 text-sm"><div className="flex items-center gap-2"><MapPin className="w-4 h-4" />Room {ins.roomNumber}</div></td>
                    <td className="py-3 px-4 text-sm text-neutral-600 max-w-xs truncate">{ins.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'maintenance' && (
        <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
          <div className="p-6 border-b flex items-center gap-2">
            <Clock className="w-5 h-5" />
            <h3 className="font-semibold">Upcoming Maintenance</h3>
          </div>
          <table className="w-full">
            <thead className="bg-neutral-50 border-b">
              <tr>
                <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Equipment</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Due Date</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Type</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Priority</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Location</th>
              </tr>
            </thead>
            <tbody>
              {maintenance?.data.map((item) => (
                <tr key={item.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                  <td className="py-3 px-4"><div><p className="font-medium text-sm">{item.equipmentType}</p><p className="text-xs text-neutral-500">{item.equipmentCode}</p></div></td>
                  <td className="py-3 px-4 text-sm">{item.dueDate}</td>
                  <td className="py-3 px-4"><span className="px-2 py-1 border rounded-full text-xs">{item.scheduleType}</span></td>
                  <td className="py-3 px-4">{getPriorityBadge(item.priority)}</td>
                  <td className="py-3 px-4 text-sm"><div className="flex items-center gap-2"><MapPin className="w-4 h-4" />Room {item.roomNumber}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'warranty' && (
        <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
          <div className="p-6 border-b">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5" />
              <h3 className="font-semibold">Warranty Expiration Alerts</h3>
            </div>
            <div className="flex gap-4 items-center">
              <span className="text-sm">Filter by days:</span>
              <select value={warrantyDays} onChange={(e) => setWarrantyDays(Number(e.target.value))} className="px-4 py-2 border border-neutral-300 rounded-lg bg-white">
                <option value={30}>Next 30 days</option>
                <option value={60}>Next 60 days</option>
                <option value={90}>Next 90 days</option>
              </select>
            </div>
          </div>
          <table className="w-full">
            <thead className="bg-neutral-50 border-b">
              <tr>
                <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Equipment</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Expiry Date</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Days Left</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Brand</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-neutral-700">Location</th>
              </tr>
            </thead>
            <tbody>
              {warrantyAlerts?.map((item) => (
                <tr key={item.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                  <td className="py-3 px-4"><div><p className="font-medium text-sm">{item.equipmentType}</p><p className="text-xs text-neutral-500">{item.code}</p></div></td>
                  <td className="py-3 px-4 text-sm">{item.warrantyExpiry}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${item.daysRemaining <= 30 ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {item.daysRemaining} days
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm">{item.brand}</td>
                  <td className="py-3 px-4 text-sm"><div className="flex items-center gap-2"><MapPin className="w-4 h-4" />Room {item.roomNumber}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
