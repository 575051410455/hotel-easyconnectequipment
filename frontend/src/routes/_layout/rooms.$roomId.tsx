import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import {
  AirVent, Tv, Refrigerator, Waves, Wind, Lightbulb,
  Lock, Router, Coffee, FireExtinguisher, Package, ArrowLeft,
  Plus, Download, QrCode, Tag,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useRoomDetail } from '@/hooks/useRooms';
import { useCreateEquipment } from '@/hooks/useEquipment';
import type { EquipmentCategory } from '@/shared/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export const Route = createFileRoute('/_layout/rooms/$roomId')({
  component: RoomDetailPage,
});

// Centered "AL" logo embedded inside the QR code
const LOGO_DATA_URL = (() => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="#162839"/><text x="24" y="32" font-family="Manrope,Arial,sans-serif" font-weight="700" font-size="20" fill="#fed488" text-anchor="middle">AL</text></svg>`;
  return 'data:image/svg+xml;base64,' + btoa(svg);
})();

const defaultForm = {
  equipmentType: '',
  brand: '',
  model: '',
  serialNumber: '',
  category: 'appliances' as EquipmentCategory,
  installDate: new Date().toISOString().split('T')[0],
  warrantyExpiry: '',
  notes: '',
};

function RoomDetailPage() {
  const { roomId } = Route.useParams();
  const { data: room, isLoading } = useRoomDetail(Number(roomId));
  const createEquipment = useCreateEquipment();

  const [addOpen, setAddOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [form, setForm] = useState(defaultForm);

  const qrUrl = `${window.location.origin}/mobile-scan?roomId=${roomId}`;

  function getIcon(type: string) {
    if (type.includes('Air') || type.includes('ปรับอากาศ'))    return AirVent;
    if (type.includes('TV')  || type.includes('โทรทัศน์'))     return Tv;
    if (type.includes('Refrig') || type.includes('ตู้เย็น'))   return Refrigerator;
    if (type.includes('Water') || type.includes('น้ำอุ่น'))    return Waves;
    if (type.includes('Exhaust') || type.includes('ดูดควัน'))  return Wind;
    if (type.includes('Light') || type.includes('โคมไฟ'))      return Lightbulb;
    if (type.includes('Lock') || type.includes('ล็อค'))        return Lock;
    if (type.includes('Router') || type.includes('Wi-Fi'))     return Router;
    if (type.includes('Coffee') || type.includes('กาแฟ'))      return Coffee;
    if (type.includes('Fire') || type.includes('ดับเพลิง'))    return FireExtinguisher;
    return Package;
  }

  function getStatusCfg(status: string) {
    const map: Record<string, { border: string; iconBg: string; iconColor: string; badge: string; text: string; label: string }> = {
      active:  { border: 'border-l-green-500',  iconBg: 'bg-green-50',  iconColor: 'text-green-600', badge: 'bg-green-50 text-green-700 border-green-200',  text: 'text-green-700',  label: 'Active' },
      warning: { border: 'border-l-amber-400',  iconBg: 'bg-amber-50',  iconColor: 'text-amber-600', badge: 'bg-amber-50 text-amber-700 border-amber-200',  text: 'text-amber-600',  label: 'Warning' },
      expired: { border: 'border-l-red-500',    iconBg: 'bg-red-50',    iconColor: 'text-red-600',   badge: 'bg-red-50 text-red-700 border-red-200',        text: 'text-red-700',    label: 'Expired' },
    };
    return map[status] ?? map.active;
  }

  const handleAddEquipment = async () => {
    try {
      await createEquipment.mutateAsync({
        roomId: Number(roomId),
        equipmentType: form.equipmentType,
        brand: form.brand,
        model: form.model,
        serialNumber: form.serialNumber,
        category: form.category,
        installDate: form.installDate,
        warrantyExpiry: form.warrantyExpiry,
        notes: form.notes || undefined,
      });
      toast.success('Equipment added to room');
      setAddOpen(false);
      setForm(defaultForm);
    } catch {
      toast.error('Failed to add equipment');
    }
  };

  const downloadQR = () => {
    const svg = document.getElementById('room-qr-svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const a = document.createElement('a');
      a.download = `room-${room?.roomNumber}-qr.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto space-y-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-28 w-full rounded-xl" />
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
      </div>
    );
  }

  if (!room) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted-foreground mb-4">Room not found</p>
        <Button asChild variant="outline" size="sm">
          <Link to="/rooms"><ArrowLeft className="w-4 h-4 mr-1" />Back to Rooms</Link>
        </Button>
      </div>
    );
  }

  const equipment: {
    id: number; equipmentType: string; brand: string; model: string;
    status: string; daysRemaining: number;
  }[] = (room as unknown as { equipment: typeof equipment }).equipment ?? [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto space-y-5">
      {/* Back */}
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground hover:text-foreground">
        <Link to="/rooms"><ArrowLeft className="w-4 h-4 mr-1" />Room List</Link>
      </Button>

      {/* Room identity card */}
      <Card className="shadow-sm border-l-4" style={{ borderLeftColor: '#162839' }}>
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-1">Room Number</p>
              <h1
                className="text-5xl font-extrabold leading-none"
                style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}
              >
                {room.roomNumber}
              </h1>
              <p className="text-sm text-muted-foreground mt-2">Floor {room.floor} · Grand Richmond Hotel</p>
            </div>
            <div className="text-right space-y-2">
              <Badge variant="secondary" className="text-xs font-semibold">{room.roomType}</Badge>
              <p className="text-xs text-muted-foreground">{equipment.length} items</p>
            </div>
          </div>
          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 mt-5 pt-5 border-t border-border">
            <Button size="sm" style={{ background: '#162839' }} onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4" />Add Equipment
            </Button>
            <Button size="sm" variant="outline" onClick={() => setQrOpen(true)}>
              <QrCode className="w-4 h-4" />QR Code
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to="/sticker" search={{ roomId: Number(roomId) }}>
                <Tag className="w-4 h-4" />Print Sticker
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Equipment list */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-base" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
            Equipment List
          </h2>
          <span className="text-xs font-semibold text-muted-foreground uppercase">{equipment.length} items</span>
        </div>

        <div className="space-y-2.5">
          {equipment.length === 0 && (
            <div className="text-center py-10 text-muted-foreground text-sm border-2 border-dashed rounded-lg">
              No equipment registered for this room yet.
            </div>
          )}
          {equipment.map((item) => {
            const Icon = getIcon(item.equipmentType);
            const cfg = getStatusCfg(item.status);
            return (
              <Card key={item.id} className={`shadow-sm border-l-[3px] ${cfg.border} overflow-hidden`}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 ${cfg.iconBg} rounded-md flex items-center justify-center shrink-0`}>
                      <Icon className={`w-5 h-5 ${cfg.iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center gap-2">
                        <h3 className="font-semibold text-sm truncate">{item.equipmentType}</h3>
                        <Badge variant="outline" className={`text-[10px] font-bold uppercase shrink-0 ${cfg.badge}`}>
                          {cfg.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.brand} {item.model}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] text-muted-foreground uppercase font-bold">Expires</p>
                      <p className={`text-xs font-bold ${cfg.text}`}>
                        {item.daysRemaining < 0 ? 'Expired' : `${item.daysRemaining}d`}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <Button asChild className="w-full" size="lg" style={{ background: '#162839' }}>
        <Link to="/rooms"><ArrowLeft className="w-4 h-4 mr-2" />Back to Room List</Link>
      </Button>

      {/* Add Equipment Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Equipment to Room {room.roomNumber}</DialogTitle>
            <DialogDescription>Register new equipment for this room.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Equipment Name</Label>
                <Input value={form.equipmentType} onChange={(e) => setForm({ ...form, equipmentType: e.target.value })} placeholder="e.g., Air Conditioner" />
              </div>
              <div className="grid gap-2">
                <Label>Brand</Label>
                <Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g., Daikin" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Model</Label>
                <Input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="e.g., FTKF35TV" />
              </div>
              <div className="grid gap-2">
                <Label>Serial Number</Label>
                <Input value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} placeholder="e.g., SN-12345" className="font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as EquipmentCategory })}>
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
                <Input type="date" value={form.installDate} onChange={(e) => setForm({ ...form, installDate: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Warranty Expiry</Label>
              <Input type="date" value={form.warrantyExpiry} onChange={(e) => setForm({ ...form, warrantyExpiry: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Notes <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Any additional notes..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAddEquipment} disabled={createEquipment.isPending} style={{ background: '#162839' }}>
              {createEquipment.isPending ? 'Adding...' : 'Add Equipment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* QR Code Dialog */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>QR Code — Room {room.roomNumber}</DialogTitle>
            <DialogDescription>Scan to view equipment details on mobile.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="bg-white rounded-xl p-6 border border-border">
              <QRCodeSVG
                id="room-qr-svg"
                value={qrUrl}
                size={200}
                level="H"
                includeMargin
                imageSettings={{
                  src: LOGO_DATA_URL,
                  height: 48,
                  width: 48,
                  excavate: true,
                }}
              />
            </div>
            <p className="text-xs text-muted-foreground text-center max-w-xs break-all">{qrUrl}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQrOpen(false)}>Close</Button>
            <Button onClick={downloadQR} style={{ background: '#162839' }}>
              <Download className="w-4 h-4" />Download PNG
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
