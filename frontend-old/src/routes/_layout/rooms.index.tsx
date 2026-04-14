import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { Search, ChevronDown, Plus } from 'lucide-react';
import { useRoomList } from '@/hooks/useRooms';
import type { RoomWithEquipment } from '@/shared/types';

export const Route = createFileRoute('/_layout/rooms/')({
  component: RoomsPage,
});

function RoomsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [floorFilter, setFloorFilter] = useState<number | 'all'>('all');

  const { data, isLoading } = useRoomList({
    search: searchQuery || undefined,
    floor: floorFilter === 'all' ? undefined : floorFilter,
    limit: 50,
  });

  const getAlertColor = (room: RoomWithEquipment) => {
    if (room.statusCounts.expired > 0) return 'bg-red-500';
    if (room.statusCounts.warning > 0) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900">ห้องพัก</h1>
          <p className="text-neutral-600 mt-2">{data?.total ?? 0} ห้อง</p>
        </div>
        <Link
          to="/rooms/register"
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Register New Room
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-neutral-400" />
          <input
            type="text"
            placeholder="Search room number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900"
          />
        </div>
        <div className="relative">
          <select
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
            className="appearance-none pl-4 pr-10 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white"
          >
            <option value="all">All Floors</option>
            {[1, 2, 3, 4, 5].map((f) => (
              <option key={f} value={f}>Floor {f}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-neutral-600 pointer-events-none" />
        </div>
      </div>

      {/* Room Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-neutral-200 h-48 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {data?.data.map((room) => (
            <div
              key={room.roomNumber}
              className="bg-white rounded-xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
            >
              <div className={`h-1 ${getAlertColor(room)}`} />
              <div className="p-6">
                <div className="text-4xl font-bold text-neutral-900 mb-3">{room.roomNumber}</div>
                <div className="flex items-center gap-2 text-sm text-neutral-600 mb-4">
                  <span className="px-2.5 py-1 bg-neutral-100 rounded text-neutral-700 font-medium">
                    {room.roomType}
                  </span>
                  <span>ชั้น {room.floor}</span>
                </div>
                <div className="text-sm text-neutral-600 mb-4">{room.equipmentCount} อุปกรณ์</div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-neutral-600">{room.statusCounts.active}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="text-neutral-600">{room.statusCounts.warning}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-red-500" />
                    <span className="text-neutral-600">{room.statusCounts.expired}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
