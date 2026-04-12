export type EquipmentStatus = 'active' | 'warning' | 'expired';

export type RoomType = 'Standard' | 'Deluxe' | 'Suite';

export interface Equipment {
  id: string;
  roomNumber: string;
  floor: number;
  roomType: RoomType;
  equipmentType: string;
  brand: string;
  model: string;
  serialNumber: string;
  installDate: string;
  expiryDate: string;
  status: EquipmentStatus;
  daysRemaining: number;
}

export interface Room {
  roomNumber: string;
  floor: number;
  roomType: RoomType;
  equipmentCount: number;
  statusCounts: {
    active: number;
    warning: number;
    expired: number;
  };
  equipment: Equipment[];
}

// Generate mock equipment data
const equipmentTypes = [
  'เครื่องปรับอากาศ',
  'โทรทัศน์',
  'ตู้เย็น',
  'เครื่องทำน้ำอุ่น',
  'เครื่องดูดควัน',
  'โคมไฟ',
];

const brands = ['Samsung', 'LG', 'Panasonic', 'Mitsubishi', 'Daikin', 'Sony', 'Philips'];

function generateSerialNumber(): string {
  return `SN${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
}

function getRandomDate(start: Date, end: Date): string {
  const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  return date.toISOString().split('T')[0];
}

function calculateDaysRemaining(expiryDate: string): number {
  const today = new Date('2026-04-12');
  const expiry = new Date(expiryDate);
  const diff = expiry.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function getStatus(daysRemaining: number): EquipmentStatus {
  if (daysRemaining < 0) return 'expired';
  if (daysRemaining <= 30) return 'warning';
  return 'active';
}

// Generate equipment for all rooms
const allEquipment: Equipment[] = [];
let equipmentId = 1;

for (let floor = 1; floor <= 5; floor++) {
  const roomsOnFloor = floor === 5 ? 2 : 5; // 22 rooms total: 5+5+5+5+2

  for (let roomIndex = 0; roomIndex < roomsOnFloor; roomIndex++) {
    const roomNumber = `${floor}0${roomIndex + 1}`;
    const roomType: RoomType =
      roomIndex === 4 ? 'Suite' :
      roomIndex >= 2 ? 'Deluxe' :
      'Standard';

    // Each room has 4-6 equipment items
    const equipmentCount = 4 + Math.floor(Math.random() * 3);

    for (let i = 0; i < equipmentCount; i++) {
      const equipmentType = equipmentTypes[Math.floor(Math.random() * equipmentTypes.length)];
      const brand = brands[Math.floor(Math.random() * brands.length)];
      const installDate = getRandomDate(new Date('2020-01-01'), new Date('2024-12-31'));

      // Create varied expiry dates
      const installDateObj = new Date(installDate);
      const yearsToAdd = 2 + Math.floor(Math.random() * 4); // 2-5 years
      const expiryDateObj = new Date(installDateObj);
      expiryDateObj.setFullYear(expiryDateObj.getFullYear() + yearsToAdd);

      // Randomly adjust some dates to create more variety
      if (Math.random() < 0.3) {
        expiryDateObj.setMonth(expiryDateObj.getMonth() - Math.floor(Math.random() * 24));
      }

      const expiryDate = expiryDateObj.toISOString().split('T')[0];
      const daysRemaining = calculateDaysRemaining(expiryDate);
      const status = getStatus(daysRemaining);

      allEquipment.push({
        id: `EQ${String(equipmentId).padStart(3, '0')}`,
        roomNumber,
        floor,
        roomType,
        equipmentType,
        brand,
        model: `${brand}-${Math.floor(Math.random() * 9000) + 1000}`,
        serialNumber: generateSerialNumber(),
        installDate,
        expiryDate,
        status,
        daysRemaining,
      });

      equipmentId++;
    }
  }
}

// Group equipment by room
export const rooms: Room[] = [];
const roomMap = new Map<string, Equipment[]>();

allEquipment.forEach(equipment => {
  if (!roomMap.has(equipment.roomNumber)) {
    roomMap.set(equipment.roomNumber, []);
  }
  roomMap.get(equipment.roomNumber)!.push(equipment);
});

roomMap.forEach((equipmentList, roomNumber) => {
  const statusCounts = {
    active: equipmentList.filter(e => e.status === 'active').length,
    warning: equipmentList.filter(e => e.status === 'warning').length,
    expired: equipmentList.filter(e => e.status === 'expired').length,
  };

  rooms.push({
    roomNumber,
    floor: parseInt(roomNumber[0]),
    roomType: equipmentList[0].roomType,
    equipmentCount: equipmentList.length,
    statusCounts,
    equipment: equipmentList,
  });
});

export const equipment = allEquipment;

// Calculate overall stats
export const stats = {
  totalRooms: rooms.length,
  totalEquipment: equipment.length,
  active: equipment.filter(e => e.status === 'active').length,
  warning: equipment.filter(e => e.status === 'warning').length,
  expired: equipment.filter(e => e.status === 'expired').length,
};

// Get expiring soon (expired or warning, sorted by days remaining)
export const expiringEquipment = equipment
  .filter(e => e.status === 'warning' || e.status === 'expired')
  .sort((a, b) => a.daysRemaining - b.daysRemaining)
  .slice(0, 10);
