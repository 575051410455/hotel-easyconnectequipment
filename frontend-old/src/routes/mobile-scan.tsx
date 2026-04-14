import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { CheckCircle2, AirVent, Tv, Refrigerator, Waves, Wind, Lightbulb } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { z } from 'zod';

const searchSchema = z.object({
  roomId: z.number().optional(),
});

export const Route = createFileRoute('/mobile-scan')({
  validateSearch: searchSchema,
  component: MobileScanPage,
});

function MobileScanPage() {
  const navigate = useNavigate();
  const { roomId } = useSearch({ from: '/mobile-scan' });

  const { data: roomData, isLoading } = useQuery({
    queryKey: ['mobile-scan', roomId],
    queryFn: () =>
      api.get<{
        roomNumber: string;
        floor: number;
        roomType: string;
        equipment: Array<{
          id: number;
          equipmentType: string;
          brand: string;
          model: string;
          status: string;
          daysRemaining: number;
        }>;
      }>(`/api/rooms/${roomId}`),
    enabled: !!roomId,
  });

  const getEquipmentIcon = (type: string) => {
    if (type.includes('ปรับอากาศ')) return AirVent;
    if (type.includes('โทรทัศน์')) return Tv;
    if (type.includes('ตู้เย็น')) return Refrigerator;
    if (type.includes('น้ำอุ่น')) return Waves;
    if (type.includes('ดูดควัน')) return Wind;
    if (type.includes('โคมไฟ')) return Lightbulb;
    return AirVent;
  };

  const getStatusStyles = (status: string) => {
    const styles: Record<string, { border: string; bg: string; text: string; badge: string }> = {
      active: { border: 'border-emerald-500', bg: 'bg-emerald-100', text: 'text-emerald-700', badge: 'bg-emerald-100 text-emerald-700' },
      warning: { border: 'border-amber-500', bg: 'bg-amber-100', text: 'text-amber-700', badge: 'bg-amber-100 text-amber-700' },
      expired: { border: 'border-red-500', bg: 'bg-red-100', text: 'text-red-700', badge: 'bg-red-100 text-red-700' },
    };
    return styles[status] || styles.active;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50 max-w-md mx-auto flex items-center justify-center">
        <p className="text-neutral-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 max-w-md mx-auto">
      <div className="bg-white border-b border-neutral-200 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-neutral-900 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">H</span>
          </div>
          <span className="font-bold text-lg text-neutral-900">HotelGuard</span>
          <div className="ml-auto flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-xs text-neutral-600">Online</span>
          </div>
        </div>
      </div>

      <div className="p-4 pb-24">
        <div className="flex flex-col items-center py-6">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-3">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-xl font-bold text-neutral-900">สแกนสำเร็จ</h1>
        </div>

        {roomData && (
          <>
            <div className="bg-white rounded-xl p-6 shadow-sm border border-neutral-200 mb-4">
              <div className="text-5xl font-bold text-neutral-900 mb-2">{roomData.roomNumber}</div>
              <div className="flex items-center gap-2 text-sm text-neutral-600">
                <span className="px-2.5 py-1 bg-neutral-100 rounded font-medium text-neutral-700">
                  {roomData.roomType}
                </span>
                <span>ชั้น {roomData.floor}</span>
              </div>
            </div>

            <div className="space-y-3">
              {roomData.equipment.map((item) => {
                const Icon = getEquipmentIcon(item.equipmentType);
                const styles = getStatusStyles(item.status);
                return (
                  <div key={item.id} className={`bg-white rounded-xl p-4 shadow-sm border-l-4 ${styles.border}`}>
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 ${styles.bg} rounded-lg flex items-center justify-center flex-shrink-0`}>
                        <Icon className={`w-5 h-5 ${styles.text}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <span className="font-medium text-neutral-900">{item.equipmentType}</span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles.badge} flex-shrink-0`}>
                            {item.status === 'active' ? 'Active' : item.status === 'warning' ? 'Warning' : 'Expired'}
                          </span>
                        </div>
                        <div className="text-sm text-neutral-600 mb-2">{item.brand} {item.model}</div>
                        <div className={`text-sm font-medium ${styles.text}`}>
                          {item.daysRemaining < 0
                            ? `หมดอายุแล้ว ${Math.abs(item.daysRemaining)} วัน`
                            : `เหลืออีก ${item.daysRemaining} วัน`}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-neutral-200 p-4">
        <button
          onClick={() => navigate({ to: '/equipment' })}
          className="w-full py-3 bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors font-medium"
        >
          กลับหน้าอุปกรณ์
        </button>
      </div>
    </div>
  );
}
