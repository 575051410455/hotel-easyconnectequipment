import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity, AlertTriangle, CheckCircle, Clock,
  Search, Wrench, XCircle, MapPin, User, Shield, Filter,
  Plus, Pencil, Trash2, MoreHorizontal,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import { useDashboardStats } from '@/hooks/useDashboard';
import {
  useInspectionList, useCreateInspection,
  useUpdateInspection, useDeleteInspection,
} from '@/hooks/useInspections';
import {
  useMaintenanceList, useCreateMaintenance,
  useUpdateMaintenance, useDeleteMaintenance, useCompleteMaintenance,
} from '@/hooks/useMaintenance';
import { useEquipmentList } from '@/hooks/useEquipment';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { InspectionResult, MaintenanceType, Priority } from '@/shared/types';
import { toast } from 'sonner';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export const Route = createFileRoute('/_layout/admin')({
  component: AdminDashboardPage,
});

const defaultInspectionForm = {
  equipmentId: '',
  inspectorName: '',
  department: 'Technical Department',
  result: 'pass' as InspectionResult,
  notes: '',
  inspectedAt: new Date().toISOString().slice(0, 16),
};

const defaultMaintenanceForm = {
  equipmentId: '',
  scheduleType: 'monthly' as MaintenanceType,
  priority: 'medium' as Priority,
  dueDate: new Date().toISOString().split('T')[0],
};

function AdminDashboardPage() {
  const { data: stats } = useDashboardStats();
  const [searchTerm, setSearchTerm]             = useState('');
  const [statusFilter, setStatusFilter]         = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [warrantyDays, setWarrantyDays]         = useState(30);

  // Inspection CRUD state
  const [inspCreateOpen, setInspCreateOpen] = useState(false);
  const [inspEditOpen, setInspEditOpen]     = useState(false);
  const [inspDeleteOpen, setInspDeleteOpen] = useState(false);
  const [selectedInsp, setSelectedInsp]     = useState<any>(null);
  const [inspForm, setInspForm]             = useState(defaultInspectionForm);

  // Maintenance CRUD state
  const [maintCreateOpen, setMaintCreateOpen] = useState(false);
  const [maintEditOpen, setMaintEditOpen]     = useState(false);
  const [maintDeleteOpen, setMaintDeleteOpen] = useState(false);
  const [selectedMaint, setSelectedMaint]     = useState<any>(null);
  const [maintForm, setMaintForm]             = useState(defaultMaintenanceForm);

  const { data: floorIssues } = useQuery({
    queryKey: queryKeys.admin.floorIssues,
    queryFn: async () => {
      const res = await api.admin['floor-issues'].$get();
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
  });

  const { data: inspectionResults } = useQuery({
    queryKey: queryKeys.admin.inspectionResults,
    queryFn: async () => {
      const res = await api.admin['inspection-results'].$get();
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
  });

  const { data: inspections } = useInspectionList({
    search:     searchTerm || undefined,
    result:     statusFilter === 'all' ? undefined : statusFilter as InspectionResult,
    department: departmentFilter === 'all' ? undefined : departmentFilter,
    limit: 50,
  });

  const { data: maintenance } = useMaintenanceList({ limit: 50 });

  const { data: warrantyAlerts } = useQuery({
    queryKey: queryKeys.admin.warrantyAlerts(warrantyDays),
    queryFn: async () => {
      const res = await api.admin['warranty-alerts'].$get({ query: { days: warrantyDays.toString() } });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
  });

  const { data: equipmentData } = useEquipmentList({ limit: 200 });

  const createInspection  = useCreateInspection();
  const updateInspection  = useUpdateInspection();
  const deleteInspection  = useDeleteInspection();
  const createMaintenance = useCreateMaintenance();
  const updateMaintenance = useUpdateMaintenance();
  const deleteMaintenance = useDeleteMaintenance();
  const completeMaintenance = useCompleteMaintenance();

  // ── Inspection handlers ──
  const handleInspCreate = async () => {
    try {
      await createInspection.mutateAsync({
        equipmentId: Number(inspForm.equipmentId),
        inspectorName: inspForm.inspectorName,
        department: inspForm.department,
        result: inspForm.result,
        notes: inspForm.notes || undefined,
        inspectedAt: new Date(inspForm.inspectedAt).toISOString(),
      });
      toast.success('Inspection recorded');
      setInspCreateOpen(false);
      setInspForm(defaultInspectionForm);
    } catch { toast.error('Failed to create inspection'); }
  };

  const handleInspEdit = async () => {
    if (!selectedInsp) return;
    try {
      await updateInspection.mutateAsync({
        id: selectedInsp.id,
        data: {
          inspectorName: inspForm.inspectorName,
          department: inspForm.department,
          result: inspForm.result,
          notes: inspForm.notes || undefined,
          inspectedAt: new Date(inspForm.inspectedAt).toISOString(),
        },
      });
      toast.success('Inspection updated');
      setInspEditOpen(false);
    } catch { toast.error('Failed to update inspection'); }
  };

  const handleInspDelete = async () => {
    if (!selectedInsp) return;
    try {
      await deleteInspection.mutateAsync(selectedInsp.id);
      toast.success('Inspection deleted');
      setInspDeleteOpen(false);
    } catch { toast.error('Failed to delete inspection'); }
  };

  const openInspEdit = (row: any) => {
    setSelectedInsp(row);
    setInspForm({
      equipmentId: String(row.equipmentId),
      inspectorName: row.inspectorName,
      department: row.department,
      result: row.result,
      notes: row.notes ?? '',
      inspectedAt: row.inspectedAt ? new Date(row.inspectedAt).toISOString().slice(0, 16) : defaultInspectionForm.inspectedAt,
    });
    setInspEditOpen(true);
  };

  // ── Maintenance handlers ──
  const handleMaintCreate = async () => {
    try {
      await createMaintenance.mutateAsync({
        equipmentId: Number(maintForm.equipmentId),
        scheduleType: maintForm.scheduleType,
        priority: maintForm.priority,
        dueDate: maintForm.dueDate,
      });
      toast.success('Maintenance task created');
      setMaintCreateOpen(false);
      setMaintForm(defaultMaintenanceForm);
    } catch { toast.error('Failed to create maintenance task'); }
  };

  const handleMaintEdit = async () => {
    if (!selectedMaint) return;
    try {
      await updateMaintenance.mutateAsync({
        id: selectedMaint.id,
        data: {
          scheduleType: maintForm.scheduleType,
          priority: maintForm.priority,
          dueDate: maintForm.dueDate,
        },
      });
      toast.success('Maintenance task updated');
      setMaintEditOpen(false);
    } catch { toast.error('Failed to update maintenance task'); }
  };

  const handleMaintDelete = async () => {
    if (!selectedMaint) return;
    try {
      await deleteMaintenance.mutateAsync(selectedMaint.id);
      toast.success('Maintenance task deleted');
      setMaintDeleteOpen(false);
    } catch { toast.error('Failed to delete maintenance task'); }
  };

  const handleMaintComplete = async (id: number) => {
    try {
      await completeMaintenance.mutateAsync(id);
      toast.success('Marked as complete');
    } catch { toast.error('Failed to complete'); }
  };

  const openMaintEdit = (row: any) => {
    setSelectedMaint(row);
    setMaintForm({
      equipmentId: String(row.equipmentId),
      scheduleType: row.scheduleType,
      priority: row.priority,
      dueDate: row.dueDate,
    });
    setMaintEditOpen(true);
  };

  // ── Badge helpers ──
  function resultBadge(result: string) {
    const cfg: Record<string, { cls: string; Icon: typeof CheckCircle; label: string }> = {
      pass:  { cls: 'bg-green-50 text-green-700 border-green-200',  Icon: CheckCircle,  label: 'Pass' },
      minor: { cls: 'bg-amber-50 text-amber-700 border-amber-200',  Icon: AlertTriangle, label: 'Minor Issue' },
      major: { cls: 'bg-red-50 text-red-700 border-red-200',        Icon: XCircle,      label: 'Major Issue' },
    };
    const c = cfg[result] ?? cfg.pass;
    return (
      <Badge variant="outline" className={`gap-1 ${c.cls}`}>
        <c.Icon className="w-3 h-3" />{c.label}
      </Badge>
    );
  }

  function priorityBadge(priority: string) {
    const cls: Record<string, string> = {
      high:   'bg-red-50 text-red-700 border-red-200',
      medium: 'bg-amber-50 text-amber-700 border-amber-200',
      low:    'bg-green-50 text-green-700 border-green-200',
    };
    return (
      <Badge variant="outline" className={cls[priority] ?? 'bg-muted text-muted-foreground'}>
        {priority.charAt(0).toUpperCase() + priority.slice(1)}
      </Badge>
    );
  }

  const tooltipStyle = {
    background: 'var(--card)',
    border: '1px solid var(--border)',
    borderRadius: '0.375rem',
    fontSize: '0.75rem',
  };

  const kpis = [
    { label: 'Total Equipment', value: stats?.totalEquipment, Icon: Wrench,       color: 'text-[#162839]',  bg: 'bg-slate-100' },
    { label: 'Active',          value: stats?.active,         Icon: CheckCircle,  color: 'text-green-700',  bg: 'bg-green-50' },
    { label: 'Warning',         value: stats?.warning,        Icon: Activity,     color: 'text-amber-600',  bg: 'bg-amber-50' },
    { label: 'Critical Issues', value: stats?.expired,        Icon: AlertTriangle,color: 'text-red-700',    bg: 'bg-red-50' },
  ];

  // Shared equipment selector for both forms
  const equipmentOptions = equipmentData?.data ?? [];

  // Inspection form fields
  const inspFormFields = (
    <div className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label>Equipment</Label>
        <Select value={inspForm.equipmentId} onValueChange={(v) => setInspForm({ ...inspForm, equipmentId: v })}>
          <SelectTrigger><SelectValue placeholder="Select equipment" /></SelectTrigger>
          <SelectContent>
            {equipmentOptions.map((e: any) => (
              <SelectItem key={e.id} value={String(e.id)}>
                {e.equipmentType} — Room {e.roomNumber} ({e.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Inspector Name</Label>
          <Input value={inspForm.inspectorName} onChange={(e) => setInspForm({ ...inspForm, inspectorName: e.target.value })} placeholder="Inspector name" />
        </div>
        <div className="grid gap-2">
          <Label>Department</Label>
          <Select value={inspForm.department} onValueChange={(v) => setInspForm({ ...inspForm, department: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Technical Department">Technical</SelectItem>
              <SelectItem value="Housekeeping Department">Housekeeping</SelectItem>
              <SelectItem value="Engineering Department">Engineering</SelectItem>
              <SelectItem value="Management">Management</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Result</Label>
          <Select value={inspForm.result} onValueChange={(v) => setInspForm({ ...inspForm, result: v as InspectionResult })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pass">Pass</SelectItem>
              <SelectItem value="minor">Minor Issue</SelectItem>
              <SelectItem value="major">Major Issue</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label>Inspected At</Label>
          <Input type="datetime-local" value={inspForm.inspectedAt} onChange={(e) => setInspForm({ ...inspForm, inspectedAt: e.target.value })} />
        </div>
      </div>
      <div className="grid gap-2">
        <Label>Notes</Label>
        <Input value={inspForm.notes} onChange={(e) => setInspForm({ ...inspForm, notes: e.target.value })} placeholder="Optional notes..." />
      </div>
    </div>
  );

  // Maintenance form fields
  const maintFormFields = (
    <div className="grid gap-4 py-4">
      {(maintCreateOpen) && (
        <div className="grid gap-2">
          <Label>Equipment</Label>
          <Select value={maintForm.equipmentId} onValueChange={(v) => setMaintForm({ ...maintForm, equipmentId: v })}>
            <SelectTrigger><SelectValue placeholder="Select equipment" /></SelectTrigger>
            <SelectContent>
              {equipmentOptions.map((e: any) => (
                <SelectItem key={e.id} value={String(e.id)}>
                  {e.equipmentType} — Room {e.roomNumber} ({e.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Schedule Type</Label>
          <Select value={maintForm.scheduleType} onValueChange={(v) => setMaintForm({ ...maintForm, scheduleType: v as MaintenanceType })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="quarterly">Quarterly</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label>Priority</Label>
          <Select value={maintForm.priority} onValueChange={(v) => setMaintForm({ ...maintForm, priority: v as Priority })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-2">
        <Label>Due Date</Label>
        <Input type="date" value={maintForm.dueDate} onChange={(e) => setMaintForm({ ...maintForm, dueDate: e.target.value })} />
      </div>
    </div>
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
          Maintenance Schedule
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">Operations overview & analytics · Grand Richmond Hotel</p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, Icon, color, bg }) => (
          <Card key={label} className="shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">{label}</p>
                  <p className={`text-2xl font-extrabold ${color}`} style={{ fontFamily: 'Manrope, sans-serif' }}>
                    {value ?? '—'}
                  </p>
                </div>
                <div className={`w-10 h-10 ${bg} rounded-md flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList className="mb-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="inspections">Inspections</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          <TabsTrigger value="warranty">Warranty</TabsTrigger>
        </TabsList>

        {/* ── Overview ── */}
        <TabsContent value="overview">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base" style={{ fontFamily: 'Manrope, sans-serif' }}>Issues by Floor</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={floorIssues} barSize={22}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} />
                    <YAxis tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} />
                    <RechartsTooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="issues" fill="#b91c1c" name="Issues" radius={[3,3,0,0]} />
                    <Bar dataKey="total"  fill="#162839" name="Total Equipment" radius={[3,3,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base" style={{ fontFamily: 'Manrope, sans-serif' }}>Inspection Results</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={inspectionResults}
                      cx="50%" cy="50%"
                      outerRadius={100}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {inspectionResults?.map((entry: { color: string }, i: number) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── Inspections ── */}
        <TabsContent value="inspections" className="space-y-4">
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  <Filter className="w-4 h-4" />Filters
                </CardTitle>
                <Button size="sm" style={{ background: '#162839' }} onClick={() => { setInspForm(defaultInspectionForm); setInspCreateOpen(true); }}>
                  <Plus className="w-4 h-4" /> New Inspection
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search..." className="pl-9 h-9" />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="All statuses" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="pass">Pass</SelectItem>
                    <SelectItem value="minor">Minor Issue</SelectItem>
                    <SelectItem value="major">Major Issue</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="All departments" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All departments</SelectItem>
                    <SelectItem value="Technical Department">Technical</SelectItem>
                    <SelectItem value="Housekeeping Department">Housekeeping</SelectItem>
                    <SelectItem value="Engineering Department">Engineering</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {(searchTerm || statusFilter !== 'all' || departmentFilter !== 'all') && (
                <Button variant="ghost" size="sm" className="mt-3 text-muted-foreground" onClick={() => { setSearchTerm(''); setStatusFilter('all'); setDepartmentFilter('all'); }}>
                  Clear filters
                </Button>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Equipment</TableHead>
                      <TableHead>Inspector</TableHead>
                      <TableHead>Result</TableHead>
                      <TableHead className="hidden md:table-cell">Location</TableHead>
                      <TableHead className="hidden lg:table-cell">Notes</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inspections?.data.map((ins: any) => (
                      <TableRow key={ins.id}>
                        <TableCell>
                          <p className="font-medium text-sm">{ins.equipmentType}</p>
                          <p className="text-xs text-muted-foreground">{ins.equipmentCode}</p>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm">
                            <User className="w-3.5 h-3.5 text-muted-foreground" />{ins.inspectorName}
                          </div>
                        </TableCell>
                        <TableCell>{resultBadge(ins.result)}</TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex items-center gap-1.5 text-sm">
                            <MapPin className="w-3.5 h-3.5 text-muted-foreground" />Room {ins.roomNumber}
                          </div>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell max-w-xs truncate text-sm text-muted-foreground">
                          {ins.notes}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon"><MoreHorizontal className="w-4 h-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openInspEdit(ins)}>
                                <Pencil className="w-4 h-4 mr-2" />Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-red-600" onClick={() => { setSelectedInsp(ins); setInspDeleteOpen(true); }}>
                                <Trash2 className="w-4 h-4 mr-2" />Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Maintenance ── */}
        <TabsContent value="maintenance">
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  <Clock className="w-4 h-4" />Upcoming Maintenance
                </CardTitle>
                <Button size="sm" style={{ background: '#162839' }} onClick={() => { setMaintForm(defaultMaintenanceForm); setMaintCreateOpen(true); }}>
                  <Plus className="w-4 h-4" /> New Task
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Equipment</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead className="hidden sm:table-cell">Location</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {maintenance?.data.map((item: any) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <p className="font-medium text-sm">{item.equipmentType}</p>
                          <p className="text-xs text-muted-foreground">{item.equipmentCode}</p>
                        </TableCell>
                        <TableCell className="text-sm tabular-nums">{item.dueDate}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{item.scheduleType}</Badge></TableCell>
                        <TableCell>{priorityBadge(item.priority)}</TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <div className="flex items-center gap-1.5 text-sm">
                            <MapPin className="w-3.5 h-3.5 text-muted-foreground" />Room {item.roomNumber}
                          </div>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon"><MoreHorizontal className="w-4 h-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => { handleMaintComplete(item.id); }}>
                                <CheckCircle className="w-4 h-4 mr-2 text-green-600" />Mark Complete
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openMaintEdit(item)}>
                                <Pencil className="w-4 h-4 mr-2" />Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-red-600" onClick={() => { setSelectedMaint(item); setMaintDeleteOpen(true); }}>
                                <Trash2 className="w-4 h-4 mr-2" />Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Warranty ── */}
        <TabsContent value="warranty">
          <Card className="shadow-sm">
            <CardHeader className="pb-0">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <CardTitle className="text-base flex items-center gap-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  <Shield className="w-4 h-4" />Warranty Expiration Alerts
                </CardTitle>
                <Select value={warrantyDays.toString()} onValueChange={(v) => setWarrantyDays(Number(v))}>
                  <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">Next 30 days</SelectItem>
                    <SelectItem value="60">Next 60 days</SelectItem>
                    <SelectItem value="90">Next 90 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0 mt-4">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Equipment</TableHead>
                      <TableHead>Expiry</TableHead>
                      <TableHead>Days Left</TableHead>
                      <TableHead className="hidden sm:table-cell">Brand</TableHead>
                      <TableHead className="hidden md:table-cell">Location</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {warrantyAlerts?.map((item: any) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <p className="font-medium text-sm">{item.equipmentType}</p>
                          <p className="text-xs text-muted-foreground">{item.code}</p>
                        </TableCell>
                        <TableCell className="text-sm tabular-nums">{item.warrantyExpiry}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={item.daysRemaining <= 30
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'}
                          >
                            {item.daysRemaining}d
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-sm">{item.brand}</TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex items-center gap-1.5 text-sm">
                            <MapPin className="w-3.5 h-3.5 text-muted-foreground" />Room {item.roomNumber}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Inspection Dialogs ── */}
      <Dialog open={inspCreateOpen} onOpenChange={setInspCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Inspection</DialogTitle>
            <DialogDescription>Record a new equipment inspection.</DialogDescription>
          </DialogHeader>
          {inspFormFields}
          <DialogFooter>
            <Button variant="outline" onClick={() => setInspCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleInspCreate} disabled={createInspection.isPending} style={{ background: '#162839' }}>
              {createInspection.isPending ? 'Saving...' : 'Record Inspection'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={inspEditOpen} onOpenChange={setInspEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Inspection</DialogTitle>
            <DialogDescription>Update inspection record #{selectedInsp?.id}</DialogDescription>
          </DialogHeader>
          {inspFormFields}
          <DialogFooter>
            <Button variant="outline" onClick={() => setInspEditOpen(false)}>Cancel</Button>
            <Button onClick={handleInspEdit} disabled={updateInspection.isPending} style={{ background: '#162839' }}>
              {updateInspection.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={inspDeleteOpen} onOpenChange={setInspDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Inspection</AlertDialogTitle>
            <AlertDialogDescription>
              Delete inspection #{selectedInsp?.id} for {selectedInsp?.equipmentType}? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleInspDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Maintenance Dialogs ── */}
      <Dialog open={maintCreateOpen} onOpenChange={setMaintCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Maintenance Task</DialogTitle>
            <DialogDescription>Schedule a maintenance task for equipment.</DialogDescription>
          </DialogHeader>
          {maintFormFields}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMaintCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleMaintCreate} disabled={createMaintenance.isPending} style={{ background: '#162839' }}>
              {createMaintenance.isPending ? 'Saving...' : 'Create Task'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={maintEditOpen} onOpenChange={setMaintEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Maintenance Task</DialogTitle>
            <DialogDescription>Update task for {selectedMaint?.equipmentType}</DialogDescription>
          </DialogHeader>
          {maintFormFields}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMaintEditOpen(false)}>Cancel</Button>
            <Button onClick={handleMaintEdit} disabled={updateMaintenance.isPending} style={{ background: '#162839' }}>
              {updateMaintenance.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={maintDeleteOpen} onOpenChange={setMaintDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Maintenance Task</AlertDialogTitle>
            <AlertDialogDescription>
              Delete this maintenance task for {selectedMaint?.equipmentType}? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleMaintDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
