import { db } from './index';
import { rooms, equipment, inspections, maintenanceSchedules, users } from './schema';
import bcrypt from 'bcryptjs';

const equipmentTypes = [
  'เครื่องปรับอากาศ',
  'โทรทัศน์',
  'ตู้เย็น',
  'เครื่องทำน้ำอุ่น',
  'เครื่องดูดควัน',
  'โคมไฟ',
];

const brands = ['Samsung', 'LG', 'Panasonic', 'Mitsubishi', 'Daikin', 'Sony', 'Philips'];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomDate(start: Date, end: Date): string {
  const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  return date.toISOString().split('T')[0];
}

function generateSerialNumber(): string {
  return `SN${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
}

async function seed() {
  console.log('Seeding database...');

  // Clear existing data
  await db.delete(inspections);
  await db.delete(maintenanceSchedules);
  await db.delete(equipment);
  await db.delete(rooms);
  await db.delete(users);

  // Create admin user
  const passwordHash = await bcrypt.hash('admin123', 10);
  await db.insert(users).values({
    email: 'admin@hotelguard.com',
    passwordHash,
    name: 'Admin',
    role: 'admin',
  });
  console.log('  Created admin user (admin@hotelguard.com / admin123)');

  // Create rooms
  const roomTypes = ['Standard', 'Deluxe', 'Suite'] as const;
  const roomValues: Array<{ roomNumber: string; floor: number; roomType: typeof roomTypes[number] }> = [];

  for (let floor = 1; floor <= 5; floor++) {
    const roomsOnFloor = floor === 5 ? 2 : 5;
    for (let roomIndex = 0; roomIndex < roomsOnFloor; roomIndex++) {
      const roomNumber = `${floor}0${roomIndex + 1}`;
      const roomType = roomIndex === 4 ? 'Suite' : roomIndex >= 2 ? 'Deluxe' : 'Standard';
      roomValues.push({ roomNumber, floor, roomType });
    }
  }

  const createdRooms = await db.insert(rooms).values(roomValues).returning();
  console.log(`  Created ${createdRooms.length} rooms`);

  // Create equipment for each room
  let equipmentId = 1;
  const equipmentValues: Array<{
    code: string;
    roomId: number;
    equipmentType: string;
    brand: string;
    model: string;
    serialNumber: string;
    category: 'appliances' | 'hvac' | 'electrical' | 'security' | 'network-it';
    installDate: string;
    warrantyExpiry: string;
  }> = [];

  for (const room of createdRooms) {
    const count = 4 + Math.floor(Math.random() * 3); // 4-6 equipment per room
    for (let i = 0; i < count; i++) {
      const eqType = randomItem(equipmentTypes);
      const brand = randomItem(brands);
      const installDate = randomDate(new Date('2020-01-01'), new Date('2024-12-31'));

      const installDateObj = new Date(installDate);
      const yearsToAdd = 2 + Math.floor(Math.random() * 4);
      const expiryDateObj = new Date(installDateObj);
      expiryDateObj.setFullYear(expiryDateObj.getFullYear() + yearsToAdd);
      if (Math.random() < 0.3) {
        expiryDateObj.setMonth(expiryDateObj.getMonth() - Math.floor(Math.random() * 24));
      }

      const categoryMap: Record<string, 'appliances' | 'hvac' | 'electrical' | 'security' | 'network-it'> = {
        'เครื่องปรับอากาศ': 'hvac',
        'โทรทัศน์': 'appliances',
        'ตู้เย็น': 'appliances',
        'เครื่องทำน้ำอุ่น': 'electrical',
        'เครื่องดูดควัน': 'hvac',
        'โคมไฟ': 'electrical',
      };

      equipmentValues.push({
        code: `EQ${String(equipmentId).padStart(3, '0')}`,
        roomId: room.id,
        equipmentType: eqType,
        brand,
        model: `${brand}-${Math.floor(Math.random() * 9000) + 1000}`,
        serialNumber: generateSerialNumber(),
        category: categoryMap[eqType] || 'appliances',
        installDate,
        warrantyExpiry: expiryDateObj.toISOString().split('T')[0],
      });
      equipmentId++;
    }
  }

  const createdEquipment = await db.insert(equipment).values(equipmentValues).returning();
  console.log(`  Created ${createdEquipment.length} equipment items`);

  // Create sample inspections
  const inspectors = ['สมชาย ใจดี', 'สมศรี รักงาน', 'ประยุทธ์ ช่างดี', 'วิไล สะอาด', 'สุรชัย มีชัย'];
  const departments = ['Technical Department', 'Housekeeping Department'];
  const results = ['pass', 'minor', 'major'] as const;

  const inspectionValues = createdEquipment.slice(0, 10).map((eq, i) => ({
    equipmentId: eq.id,
    inspectorName: randomItem(inspectors),
    department: randomItem(departments),
    result: randomItem(results),
    notes: `Inspection note ${i + 1}`,
    inspectedAt: new Date(Date.now() - i * 86400000), // stagger by day
  }));

  await db.insert(inspections).values(inspectionValues);
  console.log(`  Created ${inspectionValues.length} inspections`);

  // Create sample maintenance schedules
  const scheduleTypes = ['weekly', 'monthly', 'quarterly'] as const;
  const priorities = ['high', 'medium', 'low'] as const;

  const maintenanceValues = createdEquipment.slice(0, 5).map((eq, i) => ({
    equipmentId: eq.id,
    scheduleType: randomItem(scheduleTypes),
    priority: randomItem(priorities),
    dueDate: new Date(Date.now() + (i + 1) * 7 * 86400000).toISOString().split('T')[0],
  }));

  await db.insert(maintenanceSchedules).values(maintenanceValues);
  console.log(`  Created ${maintenanceValues.length} maintenance schedules`);

  console.log('Seed complete!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
