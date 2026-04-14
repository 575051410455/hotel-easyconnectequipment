import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { zodValidator } from '@tanstack/zod-form-adapter';
import { ChevronRight, Plus, Trash2, QrCode, Download, Package } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { useCreateRoom } from '@/hooks/useRooms';
import { createRoomSchema, equipmentCategoryEnum } from '@/shared/types';
import type { RoomType } from '@/shared/types';

export const Route = createFileRoute('/_layout/rooms/register')({
  component: RoomRegistrationPage,
});

interface EquipmentEntry {
  id: string;
  equipmentType: string;
  brand: string;
  model: string;
  serialNumber: string;
  category: string;
  installDate: string;
  warrantyExpiry: string;
  notes: string;
}

function RoomRegistrationPage() {
  const createRoom = useCreateRoom();
  const [equipmentList, setEquipmentList] = useState<EquipmentEntry[]>([]);
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrData, setQrData] = useState('');

  const form = useForm({
    defaultValues: {
      roomNumber: '',
      floor: 1,
      roomType: 'Standard' as RoomType,
    },
    validatorAdapter: zodValidator(),
    validators: {
      onChange: createRoomSchema,
    },
    onSubmit: async ({ value }) => {
      if (equipmentList.length === 0) {
        toast.error('Please add at least one equipment');
        return;
      }
      const hasEmpty = equipmentList.some(
        (e) => !e.equipmentType.trim() || !e.brand.trim() || !e.serialNumber.trim()
      );
      if (hasEmpty) {
        toast.error('Please fill in all required equipment fields');
        return;
      }

      try {
        await createRoom.mutateAsync({
          room: value,
          equipment: equipmentList.map((e) => ({
            equipmentType: e.equipmentType,
            brand: e.brand,
            model: e.model,
            serialNumber: e.serialNumber,
            category: e.category as 'appliances' | 'hvac' | 'electrical' | 'security' | 'network-it',
            installDate: e.installDate || new Date().toISOString().split('T')[0],
            warrantyExpiry: e.warrantyExpiry,
            notes: e.notes || undefined,
          })),
        });
        toast.success('Room registered successfully!');

        const data = {
          roomCode: value.roomNumber,
          floor: value.floor,
          roomType: value.roomType,
          equipmentCount: equipmentList.length,
          timestamp: new Date().toISOString(),
        };
        setQrData(JSON.stringify(data));
        setShowQRCode(true);
      } catch {
        toast.error('Failed to register room');
      }
    },
  });

  const addEquipment = () => {
    setEquipmentList([
      ...equipmentList,
      {
        id: Date.now().toString(),
        equipmentType: '',
        brand: '',
        model: '',
        serialNumber: '',
        category: 'appliances',
        installDate: new Date().toISOString().split('T')[0],
        warrantyExpiry: '',
        notes: '',
      },
    ]);
  };

  const removeEquipment = (id: string) => {
    setEquipmentList(equipmentList.filter((e) => e.id !== id));
  };

  const updateEquipment = (id: string, field: keyof EquipmentEntry, value: string) => {
    setEquipmentList(equipmentList.map((e) => (e.id === id ? { ...e, [field]: value } : e)));
  };

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-7xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-neutral-600 mb-6">
        <Link to="/" className="hover:text-indigo-600 transition-colors">Dashboard</Link>
        <ChevronRight className="w-4 h-4" />
        <Link to="/rooms" className="hover:text-indigo-600 transition-colors">Rooms</Link>
        <ChevronRight className="w-4 h-4" />
        <span className="text-neutral-900 font-medium">Register Room</span>
      </nav>

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900">Room Equipment Registration</h1>
        <p className="text-neutral-600 mt-2">
          Enter all equipment information for each hotel room to generate a unique QR code.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Room Information */}
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <h2 className="text-lg font-semibold text-neutral-900 mb-4">Room Information</h2>
            <form
              onSubmit={(e) => { e.preventDefault(); form.handleSubmit(); }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4"
            >
              <form.Field
                name="roomNumber"
                children={(field) => (
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Room Code <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      placeholder="e.g., 101"
                      className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}
              />
              <form.Field
                name="floor"
                children={(field) => (
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Floor <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={field.state.value}
                      onChange={(e) => field.handleChange(parseInt(e.target.value))}
                      className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((f) => (
                        <option key={f} value={f}>Floor {f}</option>
                      ))}
                    </select>
                  </div>
                )}
              />
              <form.Field
                name="roomType"
                children={(field) => (
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Room Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value as RoomType)}
                      className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                      <option value="Standard">Standard</option>
                      <option value="Deluxe">Deluxe</option>
                      <option value="Suite">Suite</option>
                    </select>
                  </div>
                )}
              />
            </form>
          </div>

          {/* Equipment List */}
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-neutral-900">Room Equipment</h2>
              <button
                onClick={addEquipment}
                className="flex items-center gap-2 px-4 py-2 border-2 border-indigo-600 text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Equipment
              </button>
            </div>

            <div className="space-y-4">
              {equipmentList.map((item, index) => (
                <div key={item.id} className="border border-neutral-200 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-4">
                    <span className="text-sm font-medium text-neutral-900">Equipment {index + 1}</span>
                    <button onClick={() => removeEquipment(item.id)} className="p-1 text-red-600 hover:bg-red-50 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">Equipment Name *</label>
                      <input type="text" value={item.equipmentType} onChange={(e) => updateEquipment(item.id, 'equipmentType', e.target.value)} placeholder="e.g., TV, Air Conditioner" className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">Brand *</label>
                      <input type="text" value={item.brand} onChange={(e) => updateEquipment(item.id, 'brand', e.target.value)} placeholder="e.g., Sony" className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">Model *</label>
                      <input type="text" value={item.model} onChange={(e) => updateEquipment(item.id, 'model', e.target.value)} placeholder="e.g., 43X" className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">Serial Number *</label>
                      <input type="text" value={item.serialNumber} onChange={(e) => updateEquipment(item.id, 'serialNumber', e.target.value)} placeholder="e.g., SN-12345" className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">Category *</label>
                      <select value={item.category} onChange={(e) => updateEquipment(item.id, 'category', e.target.value)} className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                        <option value="appliances">Appliances</option>
                        <option value="hvac">HVAC</option>
                        <option value="electrical">Electrical</option>
                        <option value="security">Security</option>
                        <option value="network-it">Network & IT</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">Warranty Expiry</label>
                      <input type="date" value={item.warrantyExpiry} onChange={(e) => updateEquipment(item.id, 'warrantyExpiry', e.target.value)} className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>
                </div>
              ))}
              {equipmentList.length === 0 && (
                <div className="text-center py-12 border-2 border-dashed border-neutral-300 rounded-lg">
                  <Package className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
                  <p className="text-neutral-600">No equipment added yet</p>
                  <button onClick={addEquipment} className="mt-4 text-indigo-600 hover:text-indigo-700 font-medium">
                    Add your first equipment
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Actions */}
        <div className="lg:col-span-1">
          <div className="sticky top-8 space-y-6">
            <div className="bg-white rounded-xl border border-neutral-200 p-6">
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={() => form.handleSubmit()}
                  disabled={createRoom.isPending}
                  className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:opacity-50"
                >
                  {createRoom.isPending ? 'Saving...' : 'Save Room Data'}
                </button>
              </div>
            </div>

            {showQRCode && qrData && (
              <div className="bg-white rounded-xl border border-neutral-200 p-6">
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">QR Code Preview</h3>
                <div className="bg-neutral-50 rounded-lg p-6 flex justify-center mb-4">
                  <QRCodeSVG id="qr-code-svg" value={qrData} size={200} level="H" includeMargin />
                </div>
                <button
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
                      a.download = `room-${form.state.values.roomNumber}-qr.png`;
                      a.href = canvas.toDataURL('image/png');
                      a.click();
                    };
                    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors font-medium"
                >
                  <Download className="w-4 h-4" />
                  Download QR Code
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
