import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import {
  createColumnHelper,
  useReactTable,
  getCoreRowModel,
  flexRender,
} from '@tanstack/react-table';
import { Search, Plus, ChevronDown, MoreVertical, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useEquipmentList } from '@/hooks/useEquipment';
import type { EquipmentStatus } from '@/shared/types';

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
}

const columnHelper = createColumnHelper<EquipmentRow>();

function EquipmentPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<EquipmentStatus | 'all'>('all');
  const [floorFilter, setFloorFilter] = useState<number | 'all'>('all');
  const [sortField, setSortField] = useState<string | undefined>();
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const itemsPerPage = 15;

  const { data, isLoading } = useEquipmentList({
    page: currentPage,
    limit: itemsPerPage,
    search: searchQuery || undefined,
    floor: floorFilter === 'all' ? undefined : floorFilter,
    status: statusFilter === 'all' ? undefined : statusFilter,
    sort: sortField as 'brand' | 'expiryDate' | undefined,
    order: sortOrder,
  });

  const columns = [
    columnHelper.display({
      id: 'select',
      header: ({ table }) => (
        <input
          type="checkbox"
          checked={table.getIsAllPageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
          className="w-4 h-4 rounded border-neutral-300"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={row.getIsSelected()}
          onChange={row.getToggleSelectedHandler()}
          className="w-4 h-4 rounded border-neutral-300"
        />
      ),
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: (info) => {
        const status = info.getValue();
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
      },
    }),
    columnHelper.accessor('roomNumber', { header: 'Room' }),
    columnHelper.accessor('equipmentType', { header: 'Equipment Type' }),
    columnHelper.accessor('brand', { header: 'Brand' }),
    columnHelper.accessor('model', { header: 'Model' }),
    columnHelper.accessor('serialNumber', { header: 'Serial Number' }),
    columnHelper.accessor('installDate', { header: 'Install Date' }),
    columnHelper.accessor('warrantyExpiry', { header: 'Expiry Date' }),
    columnHelper.accessor('daysRemaining', {
      header: 'Days Remaining',
      cell: (info) => {
        const value = info.getValue();
        const status = info.row.original.status;
        return (
          <span className={`text-sm font-bold ${
            status === 'expired' ? 'text-red-600' :
            status === 'warning' ? 'text-amber-600' : 'text-emerald-600'
          }`}>
            {value}
          </span>
        );
      },
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Actions',
      cell: () => (
        <button className="p-1 hover:bg-neutral-200 rounded">
          <MoreVertical className="w-4 h-4 text-neutral-600" />
        </button>
      ),
    }),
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
  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length;

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-xl border border-neutral-200">
        {/* Header */}
        <div className="p-6 border-b border-neutral-200">
          <h1 className="text-2xl font-bold text-neutral-900">อุปกรณ์ทั้งหมด</h1>
          <p className="text-sm text-neutral-600 mt-1">
            {data?.total ?? 0} รายการ
          </p>
        </div>

        {/* Toolbar */}
        <div className="p-6 border-b border-neutral-200">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-neutral-400" />
              <input
                type="text"
                placeholder="Search equipment, brand, model, serial number..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                className="w-full pl-10 pr-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900"
              />
            </div>
            <div className="relative">
              <select
                value={floorFilter}
                onChange={(e) => { setFloorFilter(e.target.value === 'all' ? 'all' : parseInt(e.target.value)); setCurrentPage(1); }}
                className="appearance-none pl-4 pr-10 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white"
              >
                <option value="all">All Floors</option>
                {[1, 2, 3, 4, 5].map((f) => (
                  <option key={f} value={f}>Floor {f}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-neutral-600 pointer-events-none" />
            </div>
            <button className="px-4 py-2 bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Equipment
            </button>
          </div>

          {/* Status Tabs */}
          <div className="flex gap-2 mt-4">
            {(['all', 'active', 'warning', 'expired'] as const).map((s) => {
              const colors: Record<string, string> = {
                all: statusFilter === 'all' ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200',
                active: statusFilter === 'active' ? 'bg-emerald-600 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200',
                warning: statusFilter === 'warning' ? 'bg-amber-600 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200',
                expired: statusFilter === 'expired' ? 'bg-red-600 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200',
              };
              return (
                <button
                  key={s}
                  onClick={() => { setStatusFilter(s === 'all' ? 'all' : s); setCurrentPage(1); }}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${colors[s]}`}
                >
                  {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="p-8 text-center text-neutral-500">Loading equipment...</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id} className="border-b border-neutral-200 bg-neutral-50">
                      {headerGroup.headers.map((header) => (
                        <th
                          key={header.id}
                          className={`text-left py-4 px-4 text-xs font-semibold text-neutral-700 uppercase ${
                            ['brand', 'warrantyExpiry'].includes(header.id) ? 'cursor-pointer hover:bg-neutral-100' : ''
                          }`}
                          onClick={() => {
                            if (header.id === 'brand') handleSort('brand');
                            if (header.id === 'warrantyExpiry') handleSort('expiryDate');
                          }}
                        >
                          {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="py-4 px-4 text-sm text-neutral-600">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-6 border-t border-neutral-200 flex items-center justify-between">
              <div className="text-sm text-neutral-600">
                {selectedCount > 0 && <span>{selectedCount} selected &bull; </span>}
                Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
                {Math.min(currentPage * itemsPerPage, data?.total ?? 0)} of {data?.total ?? 0} items
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setCurrentPage(1)} disabled={currentPage === 1} className="p-2 rounded hover:bg-neutral-100 disabled:opacity-50">
                  <ChevronsLeft className="w-4 h-4" />
                </button>
                <button onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1} className="p-2 rounded hover:bg-neutral-100 disabled:opacity-50">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-4 py-2 text-sm">Page {currentPage} of {totalPages}</span>
                <button onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages} className="p-2 rounded hover:bg-neutral-100 disabled:opacity-50">
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} className="p-2 rounded hover:bg-neutral-100 disabled:opacity-50">
                  <ChevronsRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
