import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { QRCodeGenerator } from '../components/QRCodeGenerator';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  Filter,
  Search,
  Wrench,
  XCircle,
  MapPin,
  User,
  Shield,
  QrCode,
  Building,
  Download
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { equipment as allEquipmentData, rooms as allRooms, stats } from '../data/mockData';

// Mock inspection data
const recentInspections = [
  {
    id: 'INS-001',
    equipment: 'เครื่องปรับอากาศ',
    equipmentId: 'EQ001',
    date: '2026-04-10',
    inspector: 'สมชาย ใจดี',
    result: 'pass',
    notes: 'ระบบทำงานปกติดี',
    location: 'Room 101',
    department: 'Technical Department'
  },
  {
    id: 'INS-002',
    equipment: 'โทรทัศน์',
    equipmentId: 'EQ015',
    date: '2026-04-09',
    inspector: 'สมศรี รักงาน',
    result: 'minor',
    notes: 'รีโมทควรเปลี่ยนแบตเตอรี่',
    location: 'Room 205',
    department: 'Housekeeping Department'
  },
  {
    id: 'INS-003',
    equipment: 'เครื่องทำน้ำอุ่น',
    equipmentId: 'EQ042',
    date: '2026-04-08',
    inspector: 'ประยุทธ์ ช่างดี',
    result: 'major',
    notes: 'ต้องเปลี่ยนฮีตเตอร์',
    location: 'Room 302',
    department: 'Technical Department'
  },
  {
    id: 'INS-004',
    equipment: 'ตู้เย็น',
    equipmentId: 'EQ028',
    date: '2026-04-07',
    inspector: 'วิไล สะอาด',
    result: 'pass',
    notes: 'ตรวจเช็คเรียบร้อย',
    location: 'Room 401',
    department: 'Housekeeping Department'
  },
  {
    id: 'INS-005',
    equipment: 'โคมไฟ',
    equipmentId: 'EQ055',
    date: '2026-04-06',
    inspector: 'สุรชัย มีชัย',
    result: 'minor',
    notes: 'หลอดไฟควรเปลี่ยน',
    location: 'Room 503',
    department: 'Technical Department'
  }
];

const upcomingMaintenance = [
  {
    id: 'EQ006',
    name: 'เครื่องปรับอากาศ Room 105',
    dueDate: '2026-04-20',
    type: 'Quarterly',
    priority: 'high',
    location: 'Room 105'
  },
  {
    id: 'EQ023',
    name: 'โทรทัศน์ Room 210',
    dueDate: '2026-04-22',
    type: 'Monthly',
    priority: 'medium',
    location: 'Room 210'
  },
  {
    id: 'EQ041',
    name: 'ตู้เย็น Room 305',
    dueDate: '2026-04-25',
    type: 'Weekly',
    priority: 'low',
    location: 'Room 305'
  }
];

const warrantyExpirations = allEquipmentData
  .filter(e => e.daysRemaining > 0 && e.daysRemaining <= 60)
  .slice(0, 5)
  .map(e => ({
    id: e.id,
    name: `${e.equipmentType} ${e.roomNumber}`,
    expiryDate: e.expiryDate,
    daysLeft: e.daysRemaining,
    supplier: e.brand,
    location: `Room ${e.roomNumber}`
  }));

// Calculate location data by floor
const locationData = [1, 2, 3, 4, 5].map(floor => {
  const roomsOnFloor = allRooms.filter(r => r.floor === floor);
  const equipmentOnFloor = allEquipmentData.filter(e => e.floor === floor);
  const issues = equipmentOnFloor.filter(e => e.status === 'warning' || e.status === 'expired').length;

  return {
    name: `Floor ${floor}`,
    issues,
    total: equipmentOnFloor.length
  };
});

export default function AdminDashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [inspectorFilter, setInspectorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [warrantyFilter, setWarrantyFilter] = useState('30');
  const [qrDepartmentFilter, setQrDepartmentFilter] = useState('all');

  const getResultBadge = (result: string) => {
    switch (result) {
      case 'pass':
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
            <CheckCircle className="w-3 h-3 mr-1" />
            Pass
          </Badge>
        );
      case 'minor':
        return (
          <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Minor Issue
          </Badge>
        );
      case 'major':
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
            <XCircle className="w-3 h-3 mr-1" />
            Major Issue
          </Badge>
        );
      default:
        return <Badge variant="secondary">{result}</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">High</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Medium</Badge>;
      case 'low':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Low</Badge>;
      default:
        return <Badge variant="secondary">{priority}</Badge>;
    }
  };

  const filteredInspections = recentInspections.filter(inspection => {
    return (
      (searchTerm === '' ||
       inspection.equipment.toLowerCase().includes(searchTerm.toLowerCase()) ||
       inspection.inspector.toLowerCase().includes(searchTerm.toLowerCase()) ||
       inspection.equipmentId.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (locationFilter === '' || locationFilter === 'all' || inspection.location === locationFilter) &&
      (inspectorFilter === '' || inspectorFilter === 'all' || inspection.inspector === inspectorFilter) &&
      (statusFilter === '' || statusFilter === 'all' || inspection.result === statusFilter) &&
      (departmentFilter === '' || departmentFilter === 'all' || inspection.department === departmentFilter)
    );
  });

  const filteredEquipment = allEquipmentData.filter(equipment => {
    return qrDepartmentFilter === '' || qrDepartmentFilter === 'all' || equipment.roomType === qrDepartmentFilter;
  });

  const filteredWarranties = warrantyExpirations.filter(item => {
    const days = parseInt(warrantyFilter);
    return item.daysLeft <= days;
  });

  const pieData = [
    { name: 'Pass', value: recentInspections.filter(i => i.result === 'pass').length, color: '#00C49F' },
    { name: 'Minor Issues', value: recentInspections.filter(i => i.result === 'minor').length, color: '#FFBB28' },
    { name: 'Major Issues', value: recentInspections.filter(i => i.result === 'major').length, color: '#FF8042' }
  ];

  const downloadAllQRCodes = () => {
    alert(`Generating QR codes for ${filteredEquipment.length} equipment items...`);
  };

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-neutral-600 text-sm">Total Equipment</p>
                <p className="text-2xl font-bold">{stats.totalEquipment}</p>
              </div>
              <Wrench className="w-8 h-8 text-indigo-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-neutral-600 text-sm">Active</p>
                <p className="text-2xl font-bold text-emerald-600">{stats.active}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-neutral-600 text-sm">Warning</p>
                <p className="text-2xl font-bold text-amber-600">{stats.warning}</p>
              </div>
              <Activity className="w-8 h-8 text-amber-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-neutral-600 text-sm">Critical Issues</p>
                <p className="text-2xl font-bold text-red-600">{stats.expired}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="inspections">Inspections</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          <TabsTrigger value="warranty">Warranty</TabsTrigger>
          <TabsTrigger value="qrcodes">QR Codes</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Issues by Floor</CardTitle>
              </CardHeader>
              <CardContent>
                <div style={{ width: '100%', height: '300px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={locationData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <RechartsTooltip />
                      <Bar dataKey="issues" fill="#FF8042" name="Issues" />
                      <Bar dataKey="total" fill="#0088FE" name="Total Equipment" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Inspection Results Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div style={{ width: '100%', height: '300px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="inspections" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="w-5 h-5" />
                Filters
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="space-y-2">
                  <Label>Search</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                    <Input
                      placeholder="Search equipment..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Inspector</Label>
                  <Select value={inspectorFilter} onValueChange={setInspectorFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All inspectors" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All inspectors</SelectItem>
                      <SelectItem value="สมชาย ใจดี">สมชาย ใจดี</SelectItem>
                      <SelectItem value="สมศรี รักงาน">สมศรี รักงาน</SelectItem>
                      <SelectItem value="ประยุทธ์ ช่างดี">ประยุทธ์ ช่างดี</SelectItem>
                      <SelectItem value="วิไล สะอาด">วิไล สะอาด</SelectItem>
                      <SelectItem value="สุรชัย มีชัย">สุรชัย มีชัย</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All statuses</SelectItem>
                      <SelectItem value="pass">Pass</SelectItem>
                      <SelectItem value="minor">Minor Issue</SelectItem>
                      <SelectItem value="major">Major Issue</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All departments" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All departments</SelectItem>
                      <SelectItem value="Technical Department">Technical Department</SelectItem>
                      <SelectItem value="Housekeeping Department">Housekeeping Department</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>&nbsp;</Label>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchTerm('');
                      setLocationFilter('all');
                      setInspectorFilter('all');
                      setStatusFilter('all');
                      setDepartmentFilter('all');
                    }}
                    className="w-full"
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Inspections Table */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Inspections</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Equipment</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Inspector</TableHead>
                    <TableHead>Result</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInspections.map((inspection) => (
                    <TableRow key={inspection.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{inspection.equipment}</p>
                          <p className="text-sm text-neutral-600">{inspection.equipmentId}</p>
                        </div>
                      </TableCell>
                      <TableCell>{inspection.date}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4" />
                          {inspection.inspector}
                        </div>
                      </TableCell>
                      <TableCell>{getResultBadge(inspection.result)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          {inspection.location}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{inspection.notes}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Upcoming Maintenance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Equipment</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {upcomingMaintenance.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{item.name}</p>
                          <p className="text-sm text-neutral-600">{item.id}</p>
                        </div>
                      </TableCell>
                      <TableCell>{item.dueDate}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{item.type}</Badge>
                      </TableCell>
                      <TableCell>{getPriorityBadge(item.priority)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          {item.location}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline">
                          Schedule
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="warranty" className="space-y-6">
          {/* Warranty Filter */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Warranty Expiration Alerts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 mb-4">
                <Label className="flex items-center">Filter by days:</Label>
                <Select value={warrantyFilter} onValueChange={setWarrantyFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">Next 30 days</SelectItem>
                    <SelectItem value="60">Next 60 days</SelectItem>
                    <SelectItem value="90">Next 90 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Equipment</TableHead>
                    <TableHead>Expiry Date</TableHead>
                    <TableHead>Days Left</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWarranties.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{item.name}</p>
                          <p className="text-sm text-neutral-600">{item.id}</p>
                        </div>
                      </TableCell>
                      <TableCell>{item.expiryDate}</TableCell>
                      <TableCell>
                        <Badge className={item.daysLeft <= 30 ? 'bg-red-100 text-red-800 hover:bg-red-100' : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100'}>
                          {item.daysLeft} days
                        </Badge>
                      </TableCell>
                      <TableCell>{item.supplier}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          {item.location}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline">
                          Renew
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="qrcodes" className="space-y-6">
          {/* QR Code Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="w-5 h-5" />
                Equipment QR Code Generator
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="space-y-2 flex-1">
                  <Label>Filter by Room Type</Label>
                  <Select value={qrDepartmentFilter} onValueChange={setQrDepartmentFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All room types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All room types</SelectItem>
                      <SelectItem value="Standard">Standard</SelectItem>
                      <SelectItem value="Deluxe">Deluxe</SelectItem>
                      <SelectItem value="Suite">Suite</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>&nbsp;</Label>
                  <Button
                    onClick={downloadAllQRCodes}
                    className="flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Download All ({filteredEquipment.length})
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredEquipment.slice(0, 12).map((equipment) => (
                  <Card key={equipment.id} className="p-4">
                    <div className="space-y-3">
                      <div className="text-center">
                        <QRCodeGenerator
                          equipmentId={equipment.id}
                          equipmentName={equipment.equipmentType}
                          size={150}
                          showDetails={false}
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline">{equipment.id}</Badge>
                          <Badge className={
                            equipment.roomType === 'Suite' ? 'bg-purple-100 text-purple-800' :
                            equipment.roomType === 'Deluxe' ? 'bg-indigo-100 text-indigo-800' :
                            'bg-neutral-100 text-neutral-800'
                          }>
                            {equipment.roomType}
                          </Badge>
                        </div>
                        <h4 className="font-medium text-sm">{equipment.equipmentType}</h4>
                        <div className="flex items-center gap-2 text-xs text-neutral-600">
                          <MapPin className="w-3 h-3" />
                          Room {equipment.roomNumber}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-neutral-600">
                          <Building className="w-3 h-3" />
                          {equipment.brand} {equipment.model}
                        </div>
                      </div>

                      <QRCodeGenerator
                        equipmentId={equipment.id}
                        equipmentName={equipment.equipmentType}
                        size={150}
                        showDetails={true}
                      />
                    </div>
                  </Card>
                ))}
              </div>

              {filteredEquipment.length === 0 && (
                <div className="text-center py-12">
                  <QrCode className="w-12 h-12 mx-auto text-neutral-400 mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Equipment Found</h3>
                  <p className="text-neutral-600">
                    {qrDepartmentFilter
                      ? `No equipment found in ${qrDepartmentFilter} rooms`
                      : 'No equipment available for QR code generation'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
