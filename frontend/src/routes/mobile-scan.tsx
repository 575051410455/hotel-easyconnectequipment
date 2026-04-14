import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { CheckCircle2, AirVent, Tv, Refrigerator, Waves, Wind, Lightbulb, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { z } from 'zod';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const searchSchema = z.object({ roomId: z.number().optional() });

export const Route = createFileRoute('/mobile-scan')({
  validateSearch: searchSchema,
  component: MobileScanPage,
});

function MobileScanPage() {
  const navigate = useNavigate();
  const { roomId } = useSearch({ from: '/mobile-scan' });

  const { data: roomData, isLoading, isError } = useQuery({
    queryKey: ['mobile-scan', roomId],
    queryFn: async () => {
      const res = await api.public.rooms[':id'].$get({ param: { id: roomId!.toString() } });
      if (!res.ok) throw new Error('Room not found');
      return res.json();
    },
    enabled: !!roomId,
    retry: 1,
  });

  function getIcon(type: string) {
    if (type.includes('Air') || type.includes('ปรับอากาศ'))   return AirVent;
    if (type.includes('TV')  || type.includes('โทรทัศน์'))    return Tv;
    if (type.includes('Refrig') || type.includes('ตู้เย็น'))  return Refrigerator;
    if (type.includes('Water') || type.includes('น้ำอุ่น'))   return Waves;
    if (type.includes('Exhaust') || type.includes('ดูดควัน')) return Wind;
    if (type.includes('Light') || type.includes('โคมไฟ'))     return Lightbulb;
    return AirVent;
  }

  function getStatusCfg(status: string) {
    const map: Record<string, { border: string; iconBg: string; iconColor: string; badge: string; text: string; label: string }> = {
      active:  { border: 'border-l-green-500',  iconBg: 'bg-green-50',  iconColor: 'text-green-600', badge: 'bg-green-50 text-green-700 border-green-200',  text: 'text-green-700',  label: 'Active' },
      warning: { border: 'border-l-amber-400',  iconBg: 'bg-amber-50',  iconColor: 'text-amber-600', badge: 'bg-amber-50 text-amber-700 border-amber-200',  text: 'text-amber-600',  label: 'Warning' },
      expired: { border: 'border-l-red-500',    iconBg: 'bg-red-50',    iconColor: 'text-red-600',   badge: 'bg-red-50 text-red-700 border-red-200',        text: 'text-red-700',    label: 'Expired' },
    };
    return map[status] ?? map.active;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-md mx-auto min-h-screen flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-10 bg-slate-50/85 backdrop-blur-md border-b border-border shadow-sm px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-md flex items-center justify-center font-bold text-xs"
              style={{ background: '#162839', color: '#fed488', fontFamily: 'Manrope, sans-serif' }}
            >
              AL
            </div>
            <div>
              <span className="font-bold text-foreground text-sm" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
                Asset Ledger
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            <span className="text-xs text-muted-foreground">Online</span>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 px-4 py-6 pb-28 space-y-4">
          {/* No roomId — empty state */}
          {!roomId && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <ChevronRight className="w-8 h-8 text-slate-400" />
              </div>
              <h2 className="text-lg font-bold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
                No Room Selected
              </h2>
              <p className="text-sm text-muted-foreground mt-1 max-w-xs">
                Scan a room QR code to view equipment details. This page requires a valid room ID.
              </p>
            </div>
          )}
          {/* API error state */}
          {roomId && isError && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
                <ChevronRight className="w-8 h-8 text-red-400" />
              </div>
              <h2 className="text-lg font-bold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
                Room Not Found
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Room ID {roomId} could not be loaded. Please scan the QR code again.
              </p>
            </div>
          )}
          {roomId && !isError && isLoading ? (
            <>
              <div className="flex flex-col items-center py-6 space-y-2">
                <Skeleton className="w-16 h-16 rounded-full" />
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-24" />
              </div>
              <div className="bg-card rounded-xl p-5 shadow-sm space-y-3 border border-border">
                <Skeleton className="h-12 w-24" />
                <Skeleton className="h-5 w-40" />
              </div>
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
            </>
          ) : roomId && !isError ? (
            <>
              {/* Success banner */}
              <div className="flex flex-col items-center py-6 text-center">
                <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mb-3">
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                </div>
                <h1 className="text-xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
                  Scan Successful
                </h1>
                <p className="text-sm text-muted-foreground mt-0.5">Room Identity Verified · Grand Richmond Hotel</p>
              </div>

              {roomData && (
                <>
                  {/* Room info card */}
                  <div className="bg-card rounded-xl p-5 shadow-sm border border-border border-l-4" style={{ borderLeftColor: '#162839' }}>
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Room Number</p>
                        <h2
                          className="text-5xl font-extrabold leading-none mt-1"
                          style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}
                        >
                          {roomData.roomNumber}
                        </h2>
                        <p className="text-sm text-muted-foreground mt-2">Floor {roomData.floor} · Grand Richmond Hotel</p>
                      </div>
                      <Badge variant="secondary" className="text-xs font-semibold">{roomData.roomType}</Badge>
                    </div>
                  </div>

                  {/* Equipment list */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-base" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
                        Equipment List
                      </h3>
                      <span className="text-xs font-semibold text-muted-foreground uppercase">
                        {roomData.equipment.length} items
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {roomData.equipment.map((item: any) => {
                        const Icon = getIcon(item.equipmentType);
                        const cfg = getStatusCfg(item.status);
                        return (
                          <div
                            key={item.id}
                            className={`bg-card rounded-md border border-border border-l-[3px] ${cfg.border} shadow-sm overflow-hidden`}
                          >
                            <div className="p-4 flex items-center gap-3">
                              <div className={`w-10 h-10 ${cfg.iconBg} rounded-md flex items-center justify-center shrink-0`}>
                                <Icon className={`w-5 h-5 ${cfg.iconColor}`} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-center gap-2">
                                  <h4 className="font-semibold text-sm text-foreground truncate">{item.equipmentType}</h4>
                                  <Badge variant="outline" className={`text-[10px] font-bold uppercase shrink-0 ${cfg.badge}`}>
                                    {cfg.label}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">{item.brand} {item.model}</p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-[10px] text-muted-foreground uppercase font-bold">Expires</p>
                                <p className={`text-xs font-bold ${cfg.text}`}>
                                  {item.daysRemaining < 0 ? `${Math.abs(item.daysRemaining)}d ago` : `${item.daysRemaining}d`}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </>
          ) : null}
        </main>

        {/* Fixed bottom CTA */}
        <div className="fixed bottom-0 inset-x-0 max-w-md mx-auto bg-background/95 backdrop-blur-sm border-t border-border p-4">
          <Button
            className="w-full h-12 font-semibold gap-2"
            style={{ background: '#162839' }}
            onClick={() => navigate({ to: '/equipment' })}
          >
            View All Equipment
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
