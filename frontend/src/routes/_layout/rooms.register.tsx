/* eslint-disable react-refresh/only-export-components */
import { createFileRoute } from '@tanstack/react-router';
import { useForm } from '@tanstack/react-form';
import { Plus, Trash2, Download, Package } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { useState } from 'react';
import { useCreateRoom } from '@/hooks/useRooms';
import { createRoomWithEquipmentSchema } from '@/shared/types';
import type { RoomType, Building, EquipmentCategory, CreateRoomWithEquipment } from '@/shared/types';

// Wing → available floors
const WING_FLOORS: Record<Building, number[]> = {
  'East Wing':  Array.from({ length: 8  }, (_, i) => i + 9),  // 9–16
  'West Wing':  Array.from({ length: 7  }, (_, i) => i + 2),  // 2–8
  'North Wing': Array.from({ length: 27 }, (_, i) => i + 9),  // 9–35
};
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

export const Route = createFileRoute('/_layout/rooms/register')({
  component: RoomRegistrationPage,
});

// Centered "AL" logo embedded inside the QR code
const LOGO_DATA_URL = (() => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="#162839"/><text x="24" y="32" font-family="Manrope,Arial,sans-serif" font-weight="700" font-size="20" fill="#fed488" text-anchor="middle">AL</text></svg>`;
  return 'data:image/svg+xml;base64,' + btoa(svg);
})();

const defaultEquipment = {
  equipmentType: '',
  brand: '',
  model: '',
  serialNumber: '',
  category: 'appliances' as EquipmentCategory,
  installDate: new Date().toISOString().split('T')[0],
  warrantyExpiry: '',
  notes: '',
};

function RoomRegistrationPage() {
  const createRoom = useCreateRoom();
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrData, setQrData] = useState('');

  const form = useForm({
    defaultValues: {
      room: {
        roomNumber: '',
        building: 'East Wing' as Building,
        floor: 9,
        roomType: 'Standard' as RoomType,
      },
      equipment: [{ ...defaultEquipment }] as typeof defaultEquipment[],
    },
    validators: {
      onSubmit: createRoomWithEquipmentSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        const result = await createRoom.mutateAsync({
          room: value.room,
          equipment: value.equipment.map((e) => ({
            ...e,
            category: e.category as EquipmentCategory,
            installDate: e.installDate || new Date().toISOString().split('T')[0],
            notes: e.notes || '',
          })) as CreateRoomWithEquipment['equipment'],
        });
        toast.success('Room registered successfully!');
        const scanUrl = `${window.location.origin}/mobile-scan?roomId=${result.id}`;
        setQrData(scanUrl);
        setShowQRCode(true);
      } catch {
        toast.error('Failed to register room');
      }
    },
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl space-y-5">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
          QR Print
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Register a room and its equipment to generate a unique QR code.
        </p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); form.handleSubmit(); }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        <div className="lg:col-span-2 space-y-6">
          {/* Room Information */}
          <Card>
            <CardHeader>
              <CardTitle>Room Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Room Number */}
                <form.Field
                  name="room.roomNumber"
                  children={(field) => (
                    <div className="space-y-2">
                      <Label htmlFor={field.name}>
                        Room Number <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id={field.name}
                        type="text"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="e.g., 101"
                      />
                      {field.state.meta.errors.length > 0 && (
                        <p className="text-red-500 text-sm">{String(field.state.meta.errors[0])}</p>
                      )}
                    </div>
                  )}
                />
                {/* Wing */}
                <form.Field
                  name="room.building"
                  children={(field) => (
                    <div className="space-y-2">
                      <Label>Wing <span className="text-red-500">*</span></Label>
                      <Select
                        value={field.state.value}
                        onValueChange={(val) => {
                          const wing = val as Building;
                          field.handleChange(wing);
                          // Reset floor to first valid floor of the new wing
                          form.setFieldValue('room.floor', WING_FLOORS[wing][0]);
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select wing" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="East Wing">East Wing (Fl 9–16)</SelectItem>
                          <SelectItem value="West Wing">West Wing (Fl 2–8)</SelectItem>
                          <SelectItem value="North Wing">North Wing (Fl 9–35)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                />
                {/* Floor — options depend on selected wing */}
                <form.Subscribe
                  selector={(state) => state.values.room.building}
                  children={(wing) => (
                    <form.Field
                      name="room.floor"
                      children={(field) => (
                        <div className="space-y-2">
                          <Label>Floor <span className="text-red-500">*</span></Label>
                          <Select
                            value={String(field.state.value)}
                            onValueChange={(val) => field.handleChange(parseInt(val))}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select floor" />
                            </SelectTrigger>
                            <SelectContent>
                              {WING_FLOORS[wing].map((f) => (
                                <SelectItem key={f} value={String(f)}>Floor {f}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    />
                  )}
                />
                {/* Room Type */}
                <form.Field
                  name="room.roomType"
                  children={(field) => (
                    <div className="space-y-2">
                      <Label>Room Type <span className="text-red-500">*</span></Label>
                      <Select
                        value={field.state.value}
                        onValueChange={(val) => field.handleChange(val as RoomType)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select room type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Standard">Standard</SelectItem>
                          <SelectItem value="Deluxe">Deluxe</SelectItem>
                          <SelectItem value="Suite">Suite</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Equipment List */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Room Equipment</CardTitle>
              <form.Field
                name="equipment"
                mode="array"
                children={(field) => (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => field.pushValue({ ...defaultEquipment })}
                  >
                    <Plus className="w-4 h-4" />
                    Add Equipment
                  </Button>
                )}
              />
            </CardHeader>
            <CardContent>
              <form.Field
                name="equipment"
                mode="array"
                children={(equipmentField) => (
                  <div className="space-y-4">
                    {equipmentField.state.value.map((_, index) => (
                      <div key={index} className="border border-neutral-200 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-4">
                          <span className="text-sm font-medium text-neutral-900">Equipment {index + 1}</span>
                          {equipmentField.state.value.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => equipmentField.removeValue(index)}
                              className="text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                        <Separator className="mb-4" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <form.Field
                            name={`equipment[${index}].equipmentType`}
                            children={(field) => (
                              <div className="space-y-2">
                                <Label htmlFor={field.name}>Equipment Name *</Label>
                                <Input
                                  id={field.name}
                                  type="text"
                                  value={field.state.value}
                                  onChange={(e) => field.handleChange(e.target.value)}
                                  placeholder="e.g., TV, Air Conditioner"
                                />
                              </div>
                            )}
                          />
                          <form.Field
                            name={`equipment[${index}].brand`}
                            children={(field) => (
                              <div className="space-y-2">
                                <Label htmlFor={field.name}>Brand *</Label>
                                <Input
                                  id={field.name}
                                  type="text"
                                  value={field.state.value}
                                  onChange={(e) => field.handleChange(e.target.value)}
                                  placeholder="e.g., Sony"
                                />
                              </div>
                            )}
                          />
                          <form.Field
                            name={`equipment[${index}].model`}
                            children={(field) => (
                              <div className="space-y-2">
                                <Label htmlFor={field.name}>Model *</Label>
                                <Input
                                  id={field.name}
                                  type="text"
                                  value={field.state.value}
                                  onChange={(e) => field.handleChange(e.target.value)}
                                  placeholder="e.g., 43X"
                                />
                              </div>
                            )}
                          />
                          <form.Field
                            name={`equipment[${index}].serialNumber`}
                            children={(field) => (
                              <div className="space-y-2">
                                <Label htmlFor={field.name}>Serial Number *</Label>
                                <Input
                                  id={field.name}
                                  type="text"
                                  value={field.state.value}
                                  onChange={(e) => field.handleChange(e.target.value)}
                                  placeholder="e.g., SN-12345"
                                  className="font-mono"
                                />
                              </div>
                            )}
                          />
                          <form.Field
                            name={`equipment[${index}].category`}
                            children={(field) => (
                              <div className="space-y-2">
                                <Label>Category *</Label>
                                <Select
                                  value={field.state.value}
                                  onValueChange={(val) => field.handleChange(val as EquipmentCategory)}
                                >
                                  <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select category" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="appliances">Appliances</SelectItem>
                                    <SelectItem value="hvac">HVAC</SelectItem>
                                    <SelectItem value="electrical">Electrical</SelectItem>
                                    <SelectItem value="security">Security</SelectItem>
                                    <SelectItem value="network-it">Network & IT</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            )}
                          />
                          <form.Field
                            name={`equipment[${index}].warrantyExpiry`}
                            children={(field) => (
                              <div className="space-y-2">
                                <Label htmlFor={field.name}>Warranty Expiry *</Label>
                                <Input
                                  id={field.name}
                                  type="date"
                                  value={field.state.value}
                                  onChange={(e) => field.handleChange(e.target.value)}
                                />
                              </div>
                            )}
                          />
                        </div>
                      </div>
                    ))}
                    {equipmentField.state.value.length === 0 && (
                      <div className="text-center py-12 border-2 border-dashed border-neutral-300 rounded-lg">
                        <Package className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
                        <p className="text-neutral-600">No equipment added yet</p>
                        <Button
                          type="button"
                          variant="link"
                          onClick={() => equipmentField.pushValue({ ...defaultEquipment })}
                          className="mt-4"
                        >
                          Add your first equipment
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              />
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Actions */}
        <div className="lg:col-span-1">
          <div className="sticky top-8 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  type="submit"
                  disabled={createRoom.isPending}
                  className="w-full"
                  size="lg"
                >
                  {createRoom.isPending ? 'Saving...' : 'Save Room Data'}
                </Button>
              </CardContent>
            </Card>

            {showQRCode && qrData && (
              <Card>
                <CardHeader>
                  <CardTitle>QR Code Preview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-neutral-50 rounded-lg p-6 flex justify-center">
                    <QRCodeSVG
                      id="qr-code-svg"
                      value={qrData}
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
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    size="lg"
                    onClick={() => {
                      const svg = document.getElementById('qr-code-svg');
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
                        a.download = `room-${form.state.values.room.roomNumber}-qr.png`;
                        a.href = canvas.toDataURL('image/png');
                        a.click();
                      };
                      img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
                    }}
                  >
                    <Download className="w-4 h-4" />
                    Download QR Code
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
