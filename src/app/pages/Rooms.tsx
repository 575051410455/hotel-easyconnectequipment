import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import { Search, ChevronDown, Plus } from 'lucide-react';
import { rooms } from '../data/mockData';
import type { Room } from '../data/mockData';

export default function Rooms() {
  const [searchQuery, setSearchQuery] = useState('');
  const [floorFilter, setFloorFilter] = useState<number | 'all'>('all');

  const filteredRooms = useMemo(() => {
    return rooms.filter(room => {
      const matchesSearch = searchQuery === '' || room.roomNumber.includes(searchQuery);
      const matchesFloor = floorFilter === 'all' || room.floor === floorFilter;
      return matchesSearch && matchesFloor;
    });
  }, [searchQuery, floorFilter]);

  const getAlertColor = (room: Room) => {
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
          <p className="text-neutral-600 mt-2">22 ห้อง • 5 ชั้น</p>
        </div>
        <Link
          to="/register-room"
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
            <option value="1">Floor 1</option>
            <option value="2">Floor 2</option>
            <option value="3">Floor 3</option>
            <option value="4">Floor 4</option>
            <option value="5">Floor 5</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-neutral-600 pointer-events-none" />
        </div>
      </div>

      {/* Room Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredRooms.map((room) => (
          <div
            key={room.roomNumber}
            className="bg-white rounded-xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
          >
            {/* Alert Bar */}
            <div className={`h-1 ${getAlertColor(room)}`}></div>

            <div className="p-6">
              {/* Room Number */}
              <div className="text-4xl font-bold text-neutral-900 mb-3">{room.roomNumber}</div>

              {/* Room Info */}
              <div className="flex items-center gap-2 text-sm text-neutral-600 mb-4">
                <span className="px-2.5 py-1 bg-neutral-100 rounded text-neutral-700 font-medium">
                  {room.roomType}
                </span>
                <span>ชั้น {room.floor}</span>
              </div>

              {/* Equipment Count */}
              <div className="text-sm text-neutral-600 mb-4">{room.equipmentCount} อุปกรณ์</div>

              {/* Status Summary */}
              <div className="flex items-center gap-4 mb-4 text-sm">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                  <span className="text-neutral-600">{room.statusCounts.active}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                  <span className="text-neutral-600">{room.statusCounts.warning}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-red-500"></div>
                  <span className="text-neutral-600">{room.statusCounts.expired}</span>
                </div>
              </div>

              {/* Equipment Preview */}
              <div className="border-t border-neutral-100 pt-4">
                <div className="space-y-2">
                  {room.equipment.slice(0, 3).map((item) => (
                    <div key={item.id} className="flex items-center gap-2">
                      <div
                        className={`w-1.5 h-1.5 rounded-full ${
                          item.status === 'active'
                            ? 'bg-emerald-500'
                            : item.status === 'warning'
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                        }`}
                      ></div>
                      <span className="text-xs text-neutral-600 truncate">{item.equipmentType}</span>
                    </div>
                  ))}
                  {room.equipment.length > 3 && (
                    <div className="text-xs text-neutral-400 pl-3.5">
                      +{room.equipment.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
