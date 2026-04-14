import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createColumnHelper, useReactTable, getCoreRowModel, flexRender,
  type VisibilityState,
} from '@tanstack/react-table';
import {
  Search, Plus, Pencil, Trash2, MoreHorizontal,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Eye, EyeOff, Users, ShieldCheck, Briefcase, UserCheck,
  Phone, Building2, AlertCircle,
} from 'lucide-react';
import {
  useUserList, useCreateUser, useUpdateUser, useDeleteUser,
  type UserRow, type UserRole, type CreateUser,
} from '@/hooks/useUsers';
import { useCurrentUser } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import { toast } from 'sonner';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  DropdownMenuSeparator, DropdownMenuLabel, DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export const Route = createFileRoute('/_layout/users')({
  component: UsersPage,
});

// ── Shared config ──────────────────────────────────────────────────────────────

const ROLE_CFG: Record<UserRole, {
  label: string; badge: string; icon: typeof ShieldCheck;
  bg: string; text: string; description: string;
}> = {
  admin: {
    label: 'Admin',
    badge: 'bg-[#162839] text-white border-[#162839]',
    icon: ShieldCheck, bg: 'bg-[#162839]', text: 'text-white',
    description: 'Full access — all features, settings, user management',
  },
  manager: {
    label: 'Manager',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: Briefcase, bg: 'bg-blue-600', text: 'text-white',
    description: 'Manage equipment, rooms, maintenance and staff in their department',
  },
  staff: {
    label: 'Staff',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: UserCheck, bg: 'bg-slate-400', text: 'text-white',
    description: 'View equipment and room information — read-only access',
  },
};

function initials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

// ── Route component ────────────────────────────────────────────────────────────

function UsersPage() {
  const { data: currentUser } = useCurrentUser();
  const isAdmin   = currentUser?.role === 'admin';
  const isManager = currentUser?.role === 'manager';

  if (!currentUser) {
    return (
      <div className="p-8 space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
    );
  }

  if (!isAdmin && !isManager) {
    return (
      <div className="p-8 flex flex-col items-center justify-center gap-4 text-center min-h-100">
        <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center">
          <AlertCircle className="w-7 h-7 text-red-500" />
        </div>
        <h2 className="text-xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
          Access Restricted
        </h2>
        <p className="text-muted-foreground text-sm max-w-xs">
          User Management is available to managers and administrators only.
        </p>
      </div>
    );
  }

  if (isAdmin) return <AdminUsersView currentUserId={currentUser.id} />;
  return <ManagerTeamView />;
}

// ═════════════════════════════════════════════════════════════════════════════
// ADMIN VIEW — full user management, all roles, pagination
// ═════════════════════════════════════════════════════════════════════════════

type AdminUserForm = CreateUser & { password: string };

const defaultAdminForm: AdminUserForm = {
  email: '', password: '', name: '', role: 'staff', department: '', phone: '',
};

function AdminUsersView({ currentUserId }: { currentUserId: number }) {
  const [searchQuery, setSearchQuery]   = useState('');
  const [roleFilter, setRoleFilter]     = useState('all');
  const [deptFilter, setDeptFilter]     = useState('');
  const [currentPage, setCurrentPage]   = useState(1);
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const itemsPerPage = 15;

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen]     = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [form, setForm]             = useState(defaultAdminForm);
  const [showPass, setShowPass]     = useState(false);

  const { data, isLoading } = useUserList({
    page: currentPage, limit: itemsPerPage,
    search:     searchQuery || undefined,
    role:       roleFilter === 'all' ? undefined : roleFilter as UserRole,
    department: deptFilter  || undefined,
  });

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const handleCreate = async () => {
    try {
      await createUser.mutateAsync({
        email: form.email, password: form.password, name: form.name, role: form.role,
        department: form.department || undefined, phone: form.phone || undefined,
      });
      toast.success('User created');
      setCreateOpen(false);
      setForm(defaultAdminForm);
    } catch (e: any) { toast.error(e.message || 'Failed to create user'); }
  };

  const handleEdit = async () => {
    if (!selectedUser) return;
    try {
      const patch: Record<string, string | undefined> = {};
      if (form.name       !== selectedUser.name)                   patch.name       = form.name;
      if (form.email      !== selectedUser.email)                  patch.email      = form.email;
      if (form.role       !== selectedUser.role)                   patch.role       = form.role;
      if (form.department !== (selectedUser.department ?? ''))     patch.department = form.department || '';
      if (form.phone      !== (selectedUser.phone      ?? ''))     patch.phone      = form.phone      || '';
      if (form.password)                                           patch.password   = form.password;
      await updateUser.mutateAsync({ id: selectedUser.id, data: patch as any });
      toast.success('User updated');
      setEditOpen(false);
    } catch { toast.error('Failed to update user'); }
  };

  const handleDelete = async () => {
    if (!selectedUser) return;
    if (selectedUser.id === currentUserId) { toast.error('Cannot delete your own account'); return; }
    try {
      await deleteUser.mutateAsync(selectedUser.id);
      toast.success('User deleted');
      setDeleteOpen(false);
    } catch { toast.error('Failed to delete user'); }
  };

  const openEdit = (row: UserRow) => {
    setSelectedUser(row);
    setForm({
      email:      row.email,
      password:   '',
      name:       row.name,
      role:       row.role,
      department: row.department ?? '',
      phone:      row.phone      ?? '',
    });
    setEditOpen(true);
  };

  // ── Table ──────────────────────────────────────────────────────────────────

  const columnHelper = createColumnHelper<UserRow>();
  const columns = [
    columnHelper.display({
      id: 'select', enableHiding: false,
      header: ({ table }) => (
        <Checkbox checked={table.getIsAllPageRowsSelected()} onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)} />
      ),
      cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} />,
    }),
    columnHelper.display({
      id: 'user', header: 'User',
      cell: ({ row }) => {
        const u = row.original;
        const cfg = ROLE_CFG[u.role];
        return (
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${cfg.bg} ${cfg.text}`}>
              {initials(u.name)}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{u.name}</p>
              <p className="text-xs text-muted-foreground truncate">{u.email}</p>
            </div>
          </div>
        );
      },
    }),
    columnHelper.accessor('role', {
      header: 'Role',
      cell: (info) => {
        const cfg = ROLE_CFG[info.getValue()];
        const Icon = cfg.icon;
        return (
          <Badge variant="outline" className={`gap-1 font-semibold text-xs ${cfg.badge}`}>
            <Icon className="w-3 h-3" />{cfg.label}
          </Badge>
        );
      },
    }),
    columnHelper.accessor('department', {
      header: 'Department',
      cell: (info) => info.getValue()
        ? <span className="text-sm flex items-center gap-1"><Building2 className="w-3 h-3 text-muted-foreground" />{info.getValue()}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    }),
    columnHelper.accessor('phone', {
      header: 'Phone',
      cell: (info) => info.getValue()
        ? <span className="text-sm flex items-center gap-1"><Phone className="w-3 h-3 text-muted-foreground" />{info.getValue()}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created',
      cell: (info) => <span className="text-xs text-muted-foreground">{new Date(info.getValue()).toLocaleDateString()}</span>,
    }),
    columnHelper.display({
      id: 'actions', enableHiding: false, header: '',
      cell: ({ row }: { row: any }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => openEdit(row.original)}>
              <Pencil className="h-4 w-4 mr-2" />Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => { setSelectedUser(row.original); setDeleteOpen(true); }}
              disabled={row.original.id === currentUserId}
            >
              <Trash2 className="h-4 w-4 mr-2" />Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    }),
  ];

  const table = useReactTable({
    data: data?.data ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    state: { rowSelection, columnVisibility },
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    enableRowSelection: true,
    getRowId: (row) => String(row.id),
  });

  const totalPages    = data ? Math.ceil(data.total / itemsPerPage) : 0;
  const selectedCount = Object.values(rowSelection).filter(Boolean).length;
  const rc            = data?.roleCounts;

  const formFields = (
    <div className="grid gap-4 py-2">
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Full Name</Label>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. John Smith" />
        </div>
        <div className="grid gap-2">
          <Label>Email</Label>
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
        </div>
      </div>
      <div className="grid gap-2">
        <Label>{editOpen ? 'New Password (leave blank to keep)' : 'Password'}</Label>
        <div className="relative">
          <Input
            type={showPass ? 'text' : 'password'}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder={editOpen ? '••••••••' : 'Min 6 characters'}
            className="pr-10"
          />
          <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full"
            onClick={() => setShowPass(!showPass)}>
            {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      <div className="grid gap-2">
        <Label>Role</Label>
        <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as UserRole })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.entries(ROLE_CFG) as [UserRole, typeof ROLE_CFG[UserRole]][]).map(([key, cfg]) => {
              const Icon = cfg.icon;
              return (
                <SelectItem key={key} value={key}>
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    <span className="font-medium">{cfg.label}</span>
                    <span className="text-xs text-muted-foreground">{cfg.description}</span>
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground pl-1">{ROLE_CFG[form.role].description}</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Department <span className="text-muted-foreground font-normal">(optional)</span></Label>
          <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="e.g. Housekeeping" />
        </div>
        <div className="grid gap-2">
          <Label>Phone <span className="text-muted-foreground font-normal">(optional)</span></Label>
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="e.g. +66 81 234 5678" />
        </div>
      </div>
    </div>
  );

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-5">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
            User Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Roles &amp; access control · Grand Richmond Hotel
          </p>
        </div>
        <Button
          size="sm" className="h-9 gap-1" style={{ background: '#162839' }}
          onClick={() => { setForm(defaultAdminForm); setShowPass(false); setCreateOpen(true); }}
        >
          <Plus className="h-4 w-4" />Add User
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Users', value: rc?.total   ?? 0, icon: Users,      color: 'bg-slate-100',  iconColor: 'text-slate-600' },
          { label: 'Admins',      value: rc?.admin   ?? 0, icon: ShieldCheck, color: 'bg-[#162839]',  iconColor: 'text-white'     },
          { label: 'Managers',    value: rc?.manager ?? 0, icon: Briefcase,   color: 'bg-blue-50',    iconColor: 'text-blue-600'  },
          { label: 'Staff',       value: rc?.staff   ?? 0, icon: UserCheck,   color: 'bg-green-50',   iconColor: 'text-green-600' },
        ].map(({ label, value, icon: Icon, color, iconColor }) => (
          <Card key={label} className="shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-9 h-9 ${color} rounded-md flex items-center justify-center shrink-0`}>
                <Icon className={`w-4 h-4 ${iconColor}`} />
              </div>
              <div>
                {isLoading
                  ? <Skeleton className="h-6 w-8 mb-1" />
                  : <p className="text-xl font-extrabold text-foreground" style={{ fontFamily: 'Manrope, sans-serif' }}>{value}</p>}
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table card */}
      <Card className="shadow-sm">
        {/* Filters */}
        <CardContent className="border-b py-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search name or email..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                className="pl-9 h-9"
              />
            </div>
            <Select value={roleFilter} onValueChange={(v) => { setRoleFilter(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-40"><SelectValue placeholder="All Roles" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="staff">Staff</SelectItem>
              </SelectContent>
            </Select>
            <div className="relative w-44">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Department..."
                value={deptFilter}
                onChange={(e) => { setDeptFilter(e.target.value); setCurrentPage(1); }}
                className="pl-9 h-9"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9">Columns</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {table.getAllColumns().filter((c) => c.getCanHide()).map((col) => (
                  <DropdownMenuCheckboxItem
                    key={col.id}
                    checked={col.getIsVisible()}
                    onCheckedChange={(v) => col.toggleVisibility(!!v)}
                  >
                    {{ department: 'Department', phone: 'Phone', createdAt: 'Created', role: 'Role', user: 'User' }[col.id] ?? col.id}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardContent>

        {/* Table */}
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full rounded" />)}
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((hg) => (
                  <TableRow key={hg.id}>
                    {hg.headers.map((h) => (
                      <TableHead key={h.id}>{h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}</TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                      No users found.
                    </TableCell>
                  </TableRow>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() ? 'selected' : undefined}
                      className={row.original.id === currentUserId ? 'bg-accent/30' : ''}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <p className="text-sm text-muted-foreground">
                {selectedCount > 0 && <span>{selectedCount} selected · </span>}
                {(currentPage - 1) * itemsPerPage + 1}–{Math.min(currentPage * itemsPerPage, data?.total ?? 0)} of {data?.total ?? 0}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronsLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                <span className="px-3 text-sm text-muted-foreground">Page {currentPage} / {totalPages}</span>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage >= totalPages}><ChevronRight className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(totalPages)} disabled={currentPage >= totalPages}><ChevronsRight className="h-4 w-4" /></Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add User</DialogTitle>
            <DialogDescription>Create a new user account and assign their role.</DialogDescription>
          </DialogHeader>
          {formFields}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createUser.isPending} style={{ background: '#162839' }}>
              {createUser.isPending ? 'Creating...' : 'Create User'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>Update account details for {selectedUser?.name}.</DialogDescription>
          </DialogHeader>
          {formFields}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleEdit} disabled={updateUser.isPending} style={{ background: '#162839' }}>
              {updateUser.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Permanently delete <strong>{selectedUser?.name}</strong> ({selectedUser?.email})? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MANAGER VIEW — department-scoped team, limited roles
// ═════════════════════════════════════════════════════════════════════════════

type ManagerTeamRole = 'manager' | 'staff';

interface TeamMember {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  department: string | null;
  phone: string | null;
  createdAt: string;
}

interface TeamResponse {
  me: TeamMember;
  data: TeamMember[];
  total: number;
  roleCounts: { manager: number; staff: number; admin: number };
  department: string | null;
  departments: string[];
}

const defaultManagerForm = { name: '', email: '', password: '', role: 'staff' as ManagerTeamRole, phone: '' };

function ManagerTeamView() {
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();

  const [addOpen, setAddOpen]     = useState(false);
  const [editOpen, setEditOpen]   = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selected, setSelected]   = useState<TeamMember | null>(null);
  const [form, setForm]           = useState(defaultManagerForm);
  const [showPass, setShowPass]   = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['manager', 'team'],
    queryFn: async () => {
      const res = await (api.manager as any).team.$get({ query: {} });
      if (!res.ok) throw new Error('Failed to load team');
      return res.json() as Promise<TeamResponse>;
    },
    enabled: !!currentUser,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['manager', 'team'] });

  const addMember = useMutation({
    mutationFn: async (body: typeof form) => {
      const res = await (api.manager as any).team.$post({
        json: { name: body.name, email: body.email, password: body.password, role: body.role, phone: body.phone || undefined },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Failed' }));
        throw new Error((err as any).error ?? 'Failed to add member');
      }
      return res.json();
    },
    onSuccess: () => { toast.success('Member added'); setAddOpen(false); setForm(defaultManagerForm); invalidate(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const editMember = useMutation({
    mutationFn: async (body: Partial<typeof form> & { id: number }) => {
      const { id, ...rest } = body;
      const res = await (api.manager as any).team[':id'].$put({
        param: { id: String(id) },
        json: { name: rest.name, role: rest.role, phone: rest.phone || '', password: rest.password || undefined },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Failed' }));
        throw new Error((err as any).error ?? 'Failed to update member');
      }
      return res.json();
    },
    onSuccess: () => { toast.success('Member updated'); setEditOpen(false); invalidate(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeMember = useMutation({
    mutationFn: async (id: number) => {
      const res = await (api.manager as any).team[':id'].$delete({ param: { id: String(id) } });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Failed' }));
        throw new Error((err as any).error ?? 'Failed to remove member');
      }
    },
    onSuccess: () => { toast.success('Member removed'); setDeleteOpen(false); invalidate(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const openEdit = (m: TeamMember) => {
    setSelected(m);
    setForm({
      name:     m.name,
      email:    m.email,
      password: '',
      role:     (m.role === 'admin' ? 'staff' : m.role) as ManagerTeamRole,
      phone:    m.phone ?? '',
    });
    setEditOpen(true);
  };

  // ── Table ──────────────────────────────────────────────────────────────────

  const columnHelper = createColumnHelper<TeamMember>();
  const columns = [
    columnHelper.display({
      id: 'member', header: 'Member',
      cell: ({ row: { original: u } }) => {
        const cfg = ROLE_CFG[u.role];
        return (
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-md flex items-center justify-center text-xs font-bold text-white shrink-0 ${cfg.bg}`}>
              {initials(u.name)}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{u.name}</p>
              <p className="text-xs text-muted-foreground truncate">{u.email}</p>
            </div>
          </div>
        );
      },
    }),
    columnHelper.accessor('role', {
      header: 'Role',
      cell: (info) => {
        const cfg = ROLE_CFG[info.getValue()];
        const Icon = cfg.icon;
        return (
          <Badge variant="outline" className={`gap-1 text-xs font-semibold ${cfg.badge}`}>
            <Icon className="w-3 h-3" />{cfg.label}
          </Badge>
        );
      },
    }),
    columnHelper.accessor('phone', {
      header: 'Phone',
      cell: (info) => info.getValue()
        ? <span className="text-sm flex items-center gap-1"><Phone className="w-3 h-3 text-muted-foreground" />{info.getValue()}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Joined',
      cell: (info) => <span className="text-xs text-muted-foreground">{new Date(info.getValue()).toLocaleDateString()}</span>,
    }),
    columnHelper.display({
      id: 'actions', header: '',
      cell: ({ row: { original: m } }) => {
        if (m.role === 'admin') return null;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => openEdit(m)}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => { setSelected(m); setDeleteOpen(true); }}
              >
                <Trash2 className="h-4 w-4 mr-2" />Remove
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    }),
  ];

  const table = useReactTable({
    data: data?.data ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => String(row.id),
  });

  const rc   = data?.roleCounts;
  const dept = data?.department;
  const noDept = !isLoading && !dept;

  const formFields = (isCreate: boolean) => (
    <div className="grid gap-4 py-2">
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Full Name</Label>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
        </div>
        <div className="grid gap-2">
          <Label>Phone <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+66 8x xxx xxxx" />
        </div>
      </div>
      {isCreate && (
        <div className="grid gap-2">
          <Label>Email</Label>
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
        </div>
      )}
      <div className="grid gap-2">
        <Label>
          {isCreate ? 'Password' : 'New Password'}
          {!isCreate && <span className="font-normal text-muted-foreground"> (leave blank to keep)</span>}
        </Label>
        <div className="relative">
          <Input
            type={showPass ? 'text' : 'password'}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder={isCreate ? 'Min 6 characters' : '••••••••'}
            className="pr-10"
          />
          <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full"
            onClick={() => setShowPass(!showPass)}>
            {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      <div className="grid gap-2">
        <Label>Role</Label>
        <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as ManagerTeamRole })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="staff">
              <div className="flex items-center gap-2"><UserCheck className="w-4 h-4 text-slate-500" />Staff — view-only access</div>
            </SelectItem>
            <SelectItem value="manager">
              <div className="flex items-center gap-2"><Briefcase className="w-4 h-4 text-blue-600" />Manager — manage team &amp; equipment</div>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      {dept && (
        <div className="flex items-center gap-2 rounded-md bg-blue-50 border border-blue-200 px-3 py-2 text-sm text-blue-700">
          <Building2 className="w-4 h-4 shrink-0" />
          Will be added to: <strong>{dept}</strong>
        </div>
      )}
    </div>
  );

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-5">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
            My Team
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {dept
              ? <span className="flex items-center gap-1.5"><Building2 className="inline w-3.5 h-3.5" /> {dept} Department</span>
              : 'Manage your department team'}
          </p>
        </div>
        <Button
          size="sm" className="gap-1" style={{ background: '#162839' }}
          disabled={noDept}
          onClick={() => { setForm(defaultManagerForm); setShowPass(false); setAddOpen(true); }}
        >
          <Plus className="w-4 h-4" />Add Member
        </Button>
      </div>

      {/* No-department warning */}
      {noDept && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">No department assigned</p>
            <p className="text-xs mt-0.5 text-amber-700">
              Ask an admin to set your department in User Management before you can manage a team.
            </p>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Team Members', value: data?.total ?? 0, icon: Users,     bg: 'bg-slate-100', ic: 'text-slate-600' },
          { label: 'Managers',     value: rc?.manager ?? 0, icon: Briefcase, bg: 'bg-blue-50',   ic: 'text-blue-600'  },
          { label: 'Staff',        value: rc?.staff   ?? 0, icon: UserCheck, bg: 'bg-green-50',  ic: 'text-green-600' },
        ].map(({ label, value, icon: Icon, bg, ic }) => (
          <Card key={label} className="shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-9 h-9 ${bg} rounded-md flex items-center justify-center shrink-0`}>
                <Icon className={`w-4 h-4 ${ic}`} />
              </div>
              <div>
                {isLoading
                  ? <Skeleton className="h-6 w-8 mb-1" />
                  : <p className="text-xl font-extrabold text-foreground" style={{ fontFamily: 'Manrope, sans-serif' }}>{value}</p>}
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Team table */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base" style={{ fontFamily: 'Manrope, sans-serif' }}>
            {dept ? `${dept} Team` : 'Team Members'}
          </CardTitle>
          <CardDescription>{data?.total ?? 0} members</CardDescription>
        </CardHeader>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 w-full rounded" />)}
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-muted-foreground text-sm">Failed to load team data.</div>
        ) : (
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id}>
                  {hg.headers.map((h) => (
                    <TableHead key={h.id}>{h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}</TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                    {noDept ? 'Set your department to start managing your team.' : 'No team members found.'}
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Add Member Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Team Member</DialogTitle>
            <DialogDescription>Create a new account and add them to {dept || 'your department'}.</DialogDescription>
          </DialogHeader>
          {formFields(true)}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={() => addMember.mutate(form)} disabled={addMember.isPending} style={{ background: '#162839' }}>
              {addMember.isPending ? 'Adding...' : 'Add Member'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Member Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Member</DialogTitle>
            <DialogDescription>Update details for {selected?.name}.</DialogDescription>
          </DialogHeader>
          {formFields(false)}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button
              onClick={() => selected && editMember.mutate({ id: selected.id, ...form })}
              disabled={editMember.isPending}
              style={{ background: '#162839' }}
            >
              {editMember.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Confirm */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Member</AlertDialogTitle>
            <AlertDialogDescription>
              Remove <strong>{selected?.name}</strong> from {dept || 'the team'}?
              Their account will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => selected && removeMember.mutate(selected.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
