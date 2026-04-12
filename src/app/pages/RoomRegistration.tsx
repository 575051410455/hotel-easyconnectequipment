import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Plus, Trash2, QrCode, Download, Tv, AirVent, Phone, Shield, Wifi, Package, Info } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import type { RoomType } from '../data/mockData';

interface EquipmentEntry {
  id: string;
  name: string;
  brand: string;
  serialNumber: string;
  category: string;
  warrantyExpiry: string;
  notes: string;
}

const categories = [
  { value: 'appliances', label: 'Appliances', icon: Tv },
  { value: 'hvac', label: 'HVAC', icon: AirVent },
  { value: 'electrical', label: 'Electrical', icon: Phone },
  { value: 'security', label: 'Security', icon: Shield },
  { value: 'network-it', label: 'Network & IT', icon: Wifi },
];

export default function RoomRegistration() {
  const [roomCode, setRoomCode] = useState('101');
  const [floor, setFloor] = useState('1');
  const [roomType, setRoomType] = useState<RoomType>('Deluxe');
  const [equipment, setEquipment] = useState<EquipmentEntry[]>([
    {
      id: '1',
      name: 'TV',
      brand: 'Sony 43X',
      serialNumber: 'SN-12345',
      category: 'appliances',
      warrantyExpiry: '2027-06-15',
      notes: '',
    },
    {
      id: '2',
      name: 'Air Conditioner',
      brand: 'Daikin X',
      serialNumber: 'SN-88771',
      category: 'hvac',
      warrantyExpiry: '2028-03-20',
      notes: '',
    },
    {
      id: '3',
      name: 'Telephone',
      brand: 'NEC DTL',
      serialNumber: 'SN-22881',
      category: 'electrical',
      warrantyExpiry: '2026-12-10',
      notes: '',
    },
  ]);
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrData, setQrData] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const addEquipment = () => {
    const newEquipment: EquipmentEntry = {
      id: Date.now().toString(),
      name: '',
      brand: '',
      serialNumber: '',
      category: 'appliances',
      warrantyExpiry: '',
      notes: '',
    };
    setEquipment([...equipment, newEquipment]);
  };

  const removeEquipment = (id: string) => {
    setEquipment(equipment.filter(e => e.id !== id));
  };

  const updateEquipment = (id: string, field: keyof EquipmentEntry, value: string) => {
    setEquipment(equipment.map(e => (e.id === id ? { ...e, [field]: value } : e)));
  };

  const getCategoryIcon = (category: string) => {
    const cat = categories.find(c => c.value === category);
    return cat ? cat.icon : Package;
  };

  const handleSave = () => {
    // Validation
    if (!roomCode.trim()) {
      toast.error('Please enter a room code');
      return;
    }

    if (equipment.length === 0) {
      toast.error('Please add at least one equipment');
      return;
    }

    const hasEmptyFields = equipment.some(
      e => !e.name.trim() || !e.brand.trim() || !e.serialNumber.trim()
    );

    if (hasEmptyFields) {
      toast.error('Please fill in all required equipment fields');
      return;
    }

    setLastUpdated(new Date());
    toast.success('Room data saved successfully!');
  };

  const handleGenerateQR = () => {
    if (!lastUpdated) {
      toast.error('Please save room data first');
      return;
    }

    const data = {
      roomCode,
      floor,
      roomType,
      equipmentCount: equipment.length,
      timestamp: new Date().toISOString(),
    };

    setQrData(JSON.stringify(data));
    setShowQRCode(true);
    toast.success('QR Code generated successfully!');
  };

  const handleDownloadQR = () => {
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
      const pngFile = canvas.toDataURL('image/png');

      const downloadLink = document.createElement('a');
      downloadLink.download = `room-${roomCode}-qr.png`;
      downloadLink.href = pngFile;
      downloadLink.click();

      toast.success('QR Code downloaded!');
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-7xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-neutral-600 mb-6">
        <Link to="/" className="hover:text-indigo-600 transition-colors">
          Dashboard
        </Link>
        <ChevronRight className="w-4 h-4" />
        <Link to="/rooms" className="hover:text-indigo-600 transition-colors">
          Rooms
        </Link>
        <ChevronRight className="w-4 h-4" />
        <span className="text-neutral-900 font-medium">Register Room</span>
      </nav>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900">Room Equipment Registration</h1>
        <p className="text-neutral-600 mt-2">
          Enter all equipment information for each hotel room to generate a unique QR code.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section 1 - Room Information */}
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <h2 className="text-lg font-semibold text-neutral-900 mb-4">Room Information</h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <div>
                <label htmlFor="roomCode" className="block text-sm font-medium text-neutral-700 mb-2">
                  Room Code <span className="text-red-500">*</span>
                </label>
                <input
                  id="roomCode"
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  placeholder="e.g., 101"
                  className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="floor" className="block text-sm font-medium text-neutral-700 mb-2">
                  Floor <span className="text-red-500">*</span>
                </label>
                <select
                  id="floor"
                  value={floor}
                  onChange={(e) => setFloor(e.target.value)}
                  className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(f => (
                    <option key={f} value={f}>Floor {f}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="roomType" className="block text-sm font-medium text-neutral-700 mb-2">
                  Room Type <span className="text-red-500">*</span>
                </label>
                <select
                  id="roomType"
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value as RoomType)}
                  className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="Standard">Standard</option>
                  <option value="Deluxe">Deluxe</option>
                  <option value="Suite">Suite</option>
                </select>
              </div>
            </div>

            <div className="flex items-start gap-2 bg-indigo-50 border border-indigo-200 rounded-lg p-3">
              <Info className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-indigo-900">
                Each room has one QR Code linking to its full equipment list.
              </p>
            </div>
          </div>

          {/* Section 2 - Equipment List */}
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
              {equipment.map((item, index) => {
                const Icon = getCategoryIcon(item.category);
                return (
                  <div key={item.id} className="border border-neutral-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
                          <Icon className="w-4 h-4 text-indigo-600" />
                        </div>
                        <span className="text-sm font-medium text-neutral-900">Equipment {index + 1}</span>
                      </div>
                      <button
                        onClick={() => removeEquipment(item.id)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-2">
                          Equipment Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateEquipment(item.id, 'name', e.target.value)}
                          placeholder="e.g., TV, Air Conditioner"
                          className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-2">
                          Brand / Model <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={item.brand}
                          onChange={(e) => updateEquipment(item.id, 'brand', e.target.value)}
                          placeholder="e.g., Sony 43X"
                          className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-2">
                          Serial Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={item.serialNumber}
                          onChange={(e) => updateEquipment(item.id, 'serialNumber', e.target.value)}
                          placeholder="e.g., SN-12345"
                          className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-2">
                          Category <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={item.category}
                          onChange={(e) => updateEquipment(item.id, 'category', e.target.value)}
                          className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                        >
                          {categories.map(cat => (
                            <option key={cat.value} value={cat.value}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-2">
                          Warranty Expiry Date
                        </label>
                        <input
                          type="date"
                          value={item.warrantyExpiry}
                          onChange={(e) => updateEquipment(item.id, 'warrantyExpiry', e.target.value)}
                          className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-2">
                          Notes
                        </label>
                        <input
                          type="text"
                          value={item.notes}
                          onChange={(e) => updateEquipment(item.id, 'notes', e.target.value)}
                          placeholder="Optional notes"
                          className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              {equipment.length === 0 && (
                <div className="text-center py-12 border-2 border-dashed border-neutral-300 rounded-lg">
                  <Package className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
                  <p className="text-neutral-600">No equipment added yet</p>
                  <button
                    onClick={addEquipment}
                    className="mt-4 text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    Add your first equipment
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Last Updated */}
          {lastUpdated && (
            <div className="text-sm text-neutral-500">
              Last updated: {lastUpdated.toLocaleString()}
            </div>
          )}
        </div>

        {/* Right Column - Actions & QR Code */}
        <div className="lg:col-span-1">
          <div className="sticky top-8 space-y-6">
            {/* Actions Card */}
            <div className="bg-white rounded-xl border border-neutral-200 p-6">
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={handleSave}
                  className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
                >
                  Save Room Data
                </button>
                <button
                  onClick={handleGenerateQR}
                  className="w-full flex items-center justify-center gap-2 py-3 border-2 border-indigo-600 text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors font-medium"
                >
                  <QrCode className="w-4 h-4" />
                  Generate QR Code
                </button>
              </div>
            </div>

            {/* QR Code Preview */}
            {showQRCode && qrData && (
              <div className="bg-white rounded-xl border border-neutral-200 p-6">
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">QR Code Preview</h3>
                <div className="bg-neutral-50 rounded-lg p-6 flex justify-center mb-4">
                  <QRCodeSVG
                    id="qr-code-svg"
                    value={qrData}
                    size={200}
                    level="H"
                    includeMargin={true}
                  />
                </div>
                <div className="bg-indigo-50 rounded-lg p-3 mb-4">
                  <p className="text-xs text-indigo-900 text-center">
                    Room {roomCode} • {equipment.length} Equipment
                  </p>
                </div>
                <button
                  onClick={handleDownloadQR}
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
