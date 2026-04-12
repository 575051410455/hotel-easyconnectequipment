import { useState, useMemo } from 'react';
import { Search, Plus, ChevronDown, MoreVertical, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { equipment as allEquipment } from '../data/mockData';
import type { Equipment as EquipmentType, EquipmentStatus } from '../data/mockData';

export default function Equipment() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<EquipmentStatus | 'all'>('all');
  const [floorFilter, setFloorFilter] = useState<number | 'all'>('all');
  const [sortField, setSortField] = useState<keyof EquipmentType | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const itemsPerPage = 15;

  const handleSort = (field: keyof EquipmentType) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredAndSortedEquipment = useMemo(() => {
    let filtered = allEquipment.filter(item => {
      const matchesSearch =
        searchQuery === '' ||
        item.equipmentType.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.roomNumber.includes(searchQuery);

      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesFloor = floorFilter === 'all' || item.floor === floorFilter;

      return matchesSearch && matchesStatus && matchesFloor;
    });

    if (sortField) {
      filtered = [...filtered].sort((a, b) => {
        const aVal = a[sortField];
        const bVal = b[sortField];

        if (typeof aVal === 'string' && typeof bVal === 'string') {
          return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
        }

        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
        }

        return 0;
      });
    }

    return filtered;
  }, [searchQuery, statusFilter, floorFilter, sortField, sortDirection]);

  const totalPages = Math.ceil(filteredAndSortedEquipment.length / itemsPerPage);
  const paginatedEquipment = filteredAndSortedEquipment.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getStatusBadge = (status: string) => {
    const styles = {
      active: 'bg-emerald-100 text-emerald-700',
      warning: 'bg-amber-100 text-amber-700',
      expired: 'bg-red-100 text-red-700',
    };

    return (
      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${styles[status as keyof typeof styles]}`}>
        {status === 'active' ? 'Active' : status === 'warning' ? 'Warning' : 'Expired'}
      </span>
    );
  };

  const toggleRowSelection = (id: string) => {
    const newSelected = new Set(selectedRows);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedRows(newSelected);
  };

  const toggleAllRows = () => {
    if (selectedRows.size === paginatedEquipment.length) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(paginatedEquipment.map(item => item.id)));
    }
  };

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-xl border border-neutral-200">
        {/* Header */}
        <div className="p-6 border-b border-neutral-200">
          <h1 className="text-2xl font-bold text-neutral-900">อุปกรณ์ทั้งหมด</h1>
          <p className="text-sm text-neutral-600 mt-1">
            {filteredAndSortedEquipment.length} รายการ
          </p>
        </div>

        {/* Toolbar */}
        <div className="p-6 border-b border-neutral-200">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-neutral-400" />
              <input
                type="text"
                placeholder="Search equipment, brand, model, serial number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900"
              />
            </div>

            {/* Floor Filter */}
            <div className="relative">
              <select
                value={floorFilter}
                onChange={(e) => setFloorFilter(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
                className="appearance-none pl-4 pr-10 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white"
              >
                <option value="all">All Floors</option>
                <option value="1">Floor 1</option>
                <option value="2">Floor 2</option>
                <option value="3">Floor 3</option>
                <option value="4">Floor 4</option>
                <option value="5">Floor 5</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-neutral-600 pointer-events-none" />
            </div>

            {/* Add Button */}
            <button className="px-4 py-2 bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Equipment
            </button>
          </div>

          {/* Status Tabs */}
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === 'all' ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === 'active' ? 'bg-emerald-600 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setStatusFilter('warning')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === 'warning' ? 'bg-amber-600 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              Warning
            </button>
            <button
              onClick={() => setStatusFilter('expired')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === 'expired' ? 'bg-red-600 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              Expired
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50">
                <th className="text-left py-4 px-4">
                  <input
                    type="checkbox"
                    checked={selectedRows.size === paginatedEquipment.length && paginatedEquipment.length > 0}
                    onChange={toggleAllRows}
                    className="w-4 h-4 rounded border-neutral-300"
                  />
                </th>
                <th className="text-left py-4 px-4 text-xs font-semibold text-neutral-700 uppercase">Status</th>
                <th className="text-left py-4 px-4 text-xs font-semibold text-neutral-700 uppercase">Room</th>
                <th className="text-left py-4 px-4 text-xs font-semibold text-neutral-700 uppercase">Equipment Type</th>
                <th
                  className="text-left py-4 px-4 text-xs font-semibold text-neutral-700 uppercase cursor-pointer hover:bg-neutral-100"
                  onClick={() => handleSort('brand')}
                >
                  Brand
                </th>
                <th className="text-left py-4 px-4 text-xs font-semibold text-neutral-700 uppercase">Model</th>
                <th className="text-left py-4 px-4 text-xs font-semibold text-neutral-700 uppercase">Serial Number</th>
                <th className="text-left py-4 px-4 text-xs font-semibold text-neutral-700 uppercase">Install Date</th>
                <th
                  className="text-left py-4 px-4 text-xs font-semibold text-neutral-700 uppercase cursor-pointer hover:bg-neutral-100"
                  onClick={() => handleSort('expiryDate')}
                >
                  Expiry Date
                </th>
                <th className="text-right py-4 px-4 text-xs font-semibold text-neutral-700 uppercase">Days Remaining</th>
                <th className="text-center py-4 px-4 text-xs font-semibold text-neutral-700 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedEquipment.map((item) => (
                <tr key={item.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                  <td className="py-4 px-4">
                    <input
                      type="checkbox"
                      checked={selectedRows.has(item.id)}
                      onChange={() => toggleRowSelection(item.id)}
                      className="w-4 h-4 rounded border-neutral-300"
                    />
                  </td>
                  <td className="py-4 px-4">{getStatusBadge(item.status)}</td>
                  <td className="py-4 px-4 text-sm font-medium text-neutral-900">{item.roomNumber}</td>
                  <td className="py-4 px-4 text-sm text-neutral-900">{item.equipmentType}</td>
                  <td className="py-4 px-4 text-sm text-neutral-600">{item.brand}</td>
                  <td className="py-4 px-4 text-sm text-neutral-600">{item.model}</td>
                  <td className="py-4 px-4 text-sm text-neutral-600 font-mono">{item.serialNumber}</td>
                  <td className="py-4 px-4 text-sm text-neutral-600">{item.installDate}</td>
                  <td className="py-4 px-4 text-sm text-neutral-600">{item.expiryDate}</td>
                  <td className="py-4 px-4 text-right">
                    <span
                      className={`text-sm font-bold ${
                        item.status === 'expired'
                          ? 'text-red-600'
                          : item.status === 'warning'
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                      }`}
                    >
                      {item.daysRemaining}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <button className="p-1 hover:bg-neutral-200 rounded">
                      <MoreVertical className="w-4 h-4 text-neutral-600" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-6 border-t border-neutral-200 flex items-center justify-between">
          <div className="text-sm text-neutral-600">
            {selectedRows.size > 0 && <span>{selectedRows.size} selected • </span>}
            Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredAndSortedEquipment.length)} of {filteredAndSortedEquipment.length} items
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="p-2 rounded hover:bg-neutral-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-2 rounded hover:bg-neutral-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-4 py-2 text-sm">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-2 rounded hover:bg-neutral-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="p-2 rounded hover:bg-neutral-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
