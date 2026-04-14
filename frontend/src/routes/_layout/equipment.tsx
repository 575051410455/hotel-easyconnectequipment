import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import {
  createColumnHelper,
  useReactTable,
  getCoreRowModel,
  flexRender,
} from '@tanstack/react-table';
import {
  Search, Plus, Pencil, Trash2, MoreHorizontal,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from 'lucide-react';
import {
  useEquipmentList, useDeleteEquipment, useBatchDeleteEquipment,
  useCreateEquipment, useUpdateEquipment,
} from '@/hooks/useEquipment';
import { useCurrentUser } from '@/hooks/useAuth';
import { useRoomList } from '@/hooks/useRooms';
import type { EquipmentStatus, EquipmentCategory } from '@/shared/types';
import { toast } from 'sonner';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export const Route = createFileRoute('/_layout/equipment')({
  component: EquipmentPage,
});

interface EquipmentRow {
  id: number;
  code: string;
  roomNumber: string;
  floor: number;
  roomType: string;
  equipmentType: string;
  brand: string;
  model: string;
  serialNumber: string;
  installDate: string;
  warrantyExpiry: string;
  status: string;
  daysRemaining: number;
  roomId?: number;
  category?: string;
}

const defaultFormData = {
  roomId: '',
  equipmentType: '',
  brand: '',
  model: '',
  serialNumber: '',
  category: 'appliances' as EquipmentCategory,
  installDate: new Date().toISOString().split('T')[0],
  warrantyExpiry: '',
  notes: '',
};

function EquipmentPage() {
  const { data: user } = useCurrentUser();
  const isAdmin = user?.role === 'admin';

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<EquipmentStatus | 'all'>('all');
  const [floorFilter, setFloorFilter] = useState('all');
  const [sortField, setSortField] = useState<string | undefined>();
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const itemsPerPage = 15;

  // CRUD state
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<EquipmentRow | null>(null);
  const [formData, setFormData] = useState(defaultFormData);

  const { data, isLoading } = useEquipmentList({
    page: currentPage, limit: itemsPerPage,
    search: searchQuery || undefined,
    floor: floorFilter === 'all' ? undefined : parseInt(floorFilter),
    status: statusFilter === 'all' ? undefined : statusFilter,
    sort: sortField as 'brand' | 'expiryDate' | undefined,
    order: sortOrder,
  });

  const { data: roomsData } = useRoomList({ limit: 100 });
  const createEquipment = useCreateEquipment();
  const updateEquipment = useUpdateEquipment();
  const deleteEquipment = useDeleteEquipment();
  const batchDelete = useBatchDeleteEquipment();

  // Handlers
  const handleCreate = async () => {
    try {
      await createEquipment.mutateAsync({
        roomId: Number(formData.roomId),
        equipmentType: formData.equipmentType,
        brand: formData.brand,
        model: formData.model,
        serialNumber: formData.serialNumber,
        category: formData.category,
        installDate: formData.installDate,
        warrantyExpiry: formData.warrantyExpiry,
        notes: formData.notes || undefined,
      });
      toast.success('Equipment created');
      setCreateOpen(false);
      setFormData(defaultFormData);
    } catch { toast.error('Failed to create'); }
  };

  const handleEdit = async () => {
    if (!selectedRow) return;
    try {
      await updateEquipment.mutateAsync({
        id: selectedRow.id,
        data: {
          equipmentType: formData.equipmentType,
          brand: formData.brand,
          model: formData.model,
          serialNumber: formData.serialNumber,
          category: formData.category,
          installDate: formData.installDate,
          warrantyExpiry: formData.warrantyExpiry,
          notes: formData.notes || undefined,
        },
      });
      toast.success('Equipment updated');
      setEditOpen(false);
    } catch { toast.error('Failed to update'); }
  };

  const handleDelete = async () => {
    if (!selectedRow) return;
    try {
      await deleteEquipment.mutateAsync(selectedRow.id);
      toast.success('Equipment deleted');
      setDeleteOpen(false);
    } catch { toast.error('Failed to delete'); }
  };

  const handleBatchDelete = async () => {
    const ids = Object.keys(rowSelection).filter(k => rowSelection[k]).map(Number);
    try {
      await batchDelete.mutateAsync(ids);
      toast.success(`${ids.length} items deleted`);
      setRowSelection({});
      setBatchDeleteOpen(false);
    } catch { toast.error('Failed to delete'); }
  };

  const openEdit = (row: EquipmentRow) => {
    setSelectedRow(row);
    setFormData({
      roomId: String(row.roomId || ''),
      equipmentType: row.equipmentType,
      brand: row.brand,
      model: row.model,
      serialNumber: row.serialNumber,
      category: (row.category || 'appliances') as EquipmentCategory,
      installDate: row.installDate,
      warrantyExpiry: row.warrantyExpiry,
      notes: (row as any).notes ?? '',
    });
    setEditOpen(true);
  };

  const openDelete = (row: EquipmentRow) => {
    setSelectedRow(row);
    setDeleteOpen(true);
  };

  const columnHelper = createColumnHelper<EquipmentRow>();
  const columns = [
    columnHelper.display({
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(checked) => table.toggleAllPageRowsSelected(!!checked)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(checked) => row.toggleSelected(!!checked)}
        />
      ),
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: (info) => {
        const s = info.getValue();
        const cls =
          s === 'active'  ? 'bg-green-50 text-green-700 border-green-200' :
          s === 'warning' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                            'bg-red-50 text-red-700 border-red-200';
        const label = s === 'active' ? 'Active' : s === 'warning' ? 'Warning' : 'Expired';
        return <Badge variant="outline" className={`text-xs font-semibold ${cls}`}>{label}</Badge>;
      },
    }),
    columnHelper.accessor('roomNumber', { header: 'Room' }),
    columnHelper.accessor('equipmentType', { header: 'Type' }),
    columnHelper.accessor('brand', { header: 'Brand' }),
    columnHelper.accessor('model', { header: 'Model' }),
    columnHelper.accessor('serialNumber', { header: 'S/N' }),
    columnHelper.accessor('warrantyExpiry', { header: 'Expiry' }),
    columnHelper.accessor('daysRemaining', {
      header: 'Days',
      cell: (info) => <span className="text-sm font-bold">{info.getValue()}</span>,
    }),
    ...(isAdmin ? [columnHelper.display({
      id: 'actions',
      header: '',
      cell: ({ row }: { row: any }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => openEdit(row.original)}>
              <Pencil className="h-4 w-4 mr-2" /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openDelete(row.original)}>
              <Trash2 className="h-4 w-4 mr-2" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    })] : []),
  ];

  const table = useReactTable({
    data: data?.data ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
    enableRowSelection: true,
    getRowId: (row) => String(row.id),
  });

  const totalPages = data ? Math.ceil(data.total / itemsPerPage) : 0;
  const selectedCount = Object.keys(rowSelection).filter(k => rowSelection[k]).length;

  const handleSort = (field: string) => {
    if (sortField === field) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortOrder('asc'); }
    setCurrentPage(1);
  };

  const formFields = (
    <div className="grid gap-4 py-4">
      {createOpen && (
        <div className="grid gap-2">
          <Label>Room</Label>
          <Select value={formData.roomId} onValueChange={(v) => setFormData({ ...formData, roomId: v })}>
            <SelectTrigger><SelectValue placeholder="Select room" /></SelectTrigger>
            <SelectContent>
              {roomsData?.data.map((r: any) => (
                <SelectItem key={r.id} value={String(r.id)}>{r.roomNumber} (Floor {r.floor})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Equipment Type</Label>
          <Input value={formData.equipmentType} onChange={(e) => setFormData({ ...formData, equipmentType: e.target.value })} placeholder="e.g., Air Conditioner" />
        </div>
        <div className="grid gap-2">
          <Label>Brand</Label>
          <Input value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} placeholder="e.g., Daikin" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Model</Label>
          <Input value={formData.model} onChange={(e) => setFormData({ ...formData, model: e.target.value })} placeholder="e.g., Inverter V3" />
        </div>
        <div className="grid gap-2">
          <Label>Serial Number</Label>
          <Input value={formData.serialNumber} onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })} placeholder="e.g., SN-12345" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Category</Label>
          <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v as EquipmentCategory })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="appliances">Appliances</SelectItem>
              <SelectItem value="hvac">HVAC</SelectItem>
              <SelectItem value="electrical">Electrical</SelectItem>
              <SelectItem value="security">Security</SelectItem>
              <SelectItem value="network-it">Network & IT</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label>Install Date</Label>
          <Input type="date" value={formData.installDate} onChange={(e) => setFormData({ ...formData, installDate: e.target.value })} />
        </div>
      </div>
      <div className="grid gap-2">
        <Label>Warranty Expiry</Label>
        <Input type="date" value={formData.warrantyExpiry} onChange={(e) => setFormData({ ...formData, warrantyExpiry: e.target.value })} />
      </div>
      <div className="grid gap-2">
        <Label>Notes <span className="text-muted-foreground font-normal">(optional)</span></Label>
        <Input value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="Any additional notes..." />
      </div>
    </div>
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
          Equipment Checklist
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">{data?.total ?? 0} items · Grand Richmond Hotel</p>
      </div>
      <Card className="shadow-sm">
        <CardHeader className="border-b pb-4">
          <CardTitle className="sr-only">Equipment Table</CardTitle>
          <CardDescription className="sr-only">Manage equipment</CardDescription>
        </CardHeader>

        <CardContent className="border-b py-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} className="pl-9 h-9" />
            </div>
            <Select value={floorFilter} onValueChange={(v) => { setFloorFilter(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-40"><SelectValue placeholder="All Floors" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Floors</SelectItem>
                {[1, 2, 3, 4, 5].map((f) => <SelectItem key={f} value={String(f)}>Floor {f}</SelectItem>)}
              </SelectContent>
            </Select>
            {isAdmin && (
              <>
                <Button onClick={() => { setFormData(defaultFormData); setCreateOpen(true); }}>
                  <Plus className="h-4 w-4" /> Add Equipment
                </Button>
                {selectedCount > 0 && (
                  <Button variant="destructive" onClick={() => setBatchDeleteOpen(true)}>
                    <Trash2 className="h-4 w-4" /> Delete ({selectedCount})
                  </Button>
                )}
              </>
            )}
          </div>
          <div className="flex gap-2 mt-4">
            {(['all', 'active', 'warning', 'expired'] as const).map((s) => (
              <Button key={s} variant={statusFilter === s ? 'default' : 'outline'} size="sm"
                onClick={() => { setStatusFilter(s); setCurrentPage(1); }}>
                {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
              </Button>
            ))}
          </div>
        </CardContent>

        {isLoading ? (
          <div className="space-y-3 p-6">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : (
          <>
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((hg) => (
                  <TableRow key={hg.id}>
                    {hg.headers.map((h) => (
                      <TableHead key={h.id}
                        className={['brand', 'warrantyExpiry'].includes(h.id) ? 'cursor-pointer select-none hover:bg-muted/50' : ''}
                        onClick={() => { if (h.id === 'brand') handleSort('brand'); if (h.id === 'warrantyExpiry') handleSort('expiryDate'); }}>
                        {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.length === 0 ? (
                  <TableRow><TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">No equipment found.</TableCell></TableRow>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id} data-state={row.getIsSelected() ? 'selected' : undefined}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <div className="flex items-center justify-between px-4 py-4 border-t">
              <div className="text-sm text-muted-foreground">
                {selectedCount > 0 && <span>{selectedCount} selected &bull; </span>}
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, data?.total ?? 0)} of {data?.total ?? 0}
              </div>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronsLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                <span className="px-3 py-1 text-sm text-muted-foreground">Page {currentPage} of {totalPages}</span>
                <Button variant="outline" size="icon" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage >= totalPages}><ChevronRight className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" onClick={() => setCurrentPage(totalPages)} disabled={currentPage >= totalPages}><ChevronsRight className="h-4 w-4" /></Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Equipment</DialogTitle>
            <DialogDescription>Add new equipment to a room.</DialogDescription>
          </DialogHeader>
          {formFields}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createEquipment.isPending}>
              {createEquipment.isPending ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Equipment</DialogTitle>
            <DialogDescription>Update equipment details for {selectedRow?.code}.</DialogDescription>
          </DialogHeader>
          {formFields}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleEdit} disabled={updateEquipment.isPending}>
              {updateEquipment.isPending ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Equipment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {selectedRow?.code} ({selectedRow?.equipmentType})? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Batch Delete Confirm */}
      <AlertDialog open={batchDeleteOpen} onOpenChange={setBatchDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedCount} items</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {selectedCount} selected equipment items? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBatchDelete}>Delete All</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
