import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { useRoomList } from '@/hooks/useRooms';
import type { Building, RoomWithEquipment } from '@/shared/types';

const WINGS: { value: Building; label: string; floors: string }[] = [
  { value: 'East Wing',  label: 'East Wing',  floors: 'Fl 9–16' },
  { value: 'West Wing',  label: 'West Wing',  floors: 'Fl 2–8'  },
  { value: 'North Wing', label: 'North Wing', floors: 'Fl 9–35' },
];
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export const Route = createFileRoute('/_layout/rooms/')({
  component: RoomsPage,
});

function roomAlertColor(room: RoomWithEquipment): { top: string; dot: string } {
  if (room.statusCounts.expired > 0)  return { top: 'bg-red-500',      dot: 'bg-red-500' };
  if (room.statusCounts.warning  > 0)  return { top: 'bg-amber-400',    dot: 'bg-amber-400' };
  return                                       { top: 'bg-green-600',    dot: 'bg-green-600' };
}

function RoomsPage() {
  const [searchQuery, setSearchQuery]     = useState('');
  const [buildingFilter, setBuildingFilter] = useState('all');
  const [floorFilter, setFloorFilter]     = useState('all');

  const { data, isLoading } = useRoomList({
    search: searchQuery || undefined,
    building: buildingFilter === 'all' ? undefined : buildingFilter as Building,
    floor: floorFilter === 'all' ? undefined : parseInt(floorFilter),
    limit: 50,
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
            Room List
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {data?.total ?? 0} rooms total · Grand Richmond Hotel
          </p>
        </div>
        <Button asChild size="sm" style={{ background: '#162839' }}>
          <Link to="/rooms/register">
            <Plus className="w-4 h-4 mr-1" />
            Register Room
          </Link>
        </Button>
      </div>

      {/* Search + building + floor filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search room number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Select value={buildingFilter} onValueChange={(v) => { setBuildingFilter(v); setFloorFilter('all'); }}>
          <SelectTrigger className="w-44 h-9">
            <SelectValue placeholder="All Wings" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Wings</SelectItem>
            {WINGS.map((w) => (
              <SelectItem key={w.value} value={w.value}>{w.label} ({w.floors})</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={floorFilter} onValueChange={setFloorFilter}>
          <SelectTrigger className="w-36 h-9">
            <SelectValue placeholder="All Floors" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Floors</SelectItem>
            {(buildingFilter === 'all'
              ? Array.from({ length: 34 }, (_, i) => i + 2)   // 2–35 (union of all wings)
              : buildingFilter === 'East Wing'  ? Array.from({ length: 8  }, (_, i) => i + 9)
              : buildingFilter === 'West Wing'  ? Array.from({ length: 7  }, (_, i) => i + 2)
              : Array.from({ length: 27 }, (_, i) => i + 9)   // North Wing 9–35
            ).map((f) => (
              <SelectItem key={f} value={String(f)}>Floor {f}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="shadow-sm overflow-hidden">
              <div className="h-1 w-full bg-muted" />
              <CardContent className="p-5 space-y-3">
                <Skeleton className="h-10 w-20" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {data?.data.map((room: any) => {
            const colors = roomAlertColor(room);
            return (
              <Link key={room.id} to="/rooms/$roomId" params={{ roomId: String(room.id) }}>
                <Card className="shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer overflow-hidden">
                  <div className={`h-1.5 w-full ${colors.top}`} />
                  <CardHeader className="pb-2 pt-5 px-5">
                    <div className="flex items-start justify-between">
                      <span
                        className="text-4xl font-extrabold leading-none"
                        style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}
                      >
                        {room.roomNumber}
                      </span>
                      <Badge variant="secondary" className="text-xs">{room.roomType}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="px-5 pb-5 space-y-3">
                    <p className="text-sm text-muted-foreground">
                      {room.building} · Floor {room.floor} · {room.equipmentCount} items
                    </p>
                    <div className="flex items-center gap-4 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-green-600" />
                        <span className="text-muted-foreground">{room.statusCounts.active} active</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        <span className="text-muted-foreground">{room.statusCounts.warning} warn</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-red-500" />
                        <span className="text-muted-foreground">{room.statusCounts.expired} exp</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
