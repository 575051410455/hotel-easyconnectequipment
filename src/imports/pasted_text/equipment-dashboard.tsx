import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { QRCodeGenerator } from './QRCodeGenerator';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Filter, 
  Search, 
  Wrench,
  XCircle,
  CalendarIcon,
  MapPin,
  User,
  Shield,
  QrCode,
  Building,
  Download
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

// Mock data
const equipmentData = {
  total: 124,
  online: 98,
  offline: 15,
  critical: 11
};

const recentInspections = [
  {
    id: 'INS-001',
    equipment: 'Pump Unit A1',
    equipmentId: 'EQ-2024-001',
    date: '2024-01-15',
    inspector: 'John Smith',
    result: 'pass',
    notes: 'All systems functioning normally',
    location: 'Building A',
    department: 'Technical Department'
  },
  {
    id: 'INS-002',
    equipment: 'Generator B2',
    equipmentId: 'EQ-2024-002',
    date: '2024-01-14',
    inspector: 'Sarah Johnson',
    result: 'minor',
    notes: 'Minor oil leak detected, scheduled for repair',
    location: 'Building B',
    department: 'Technical Department'
  },
  {
    id: 'INS-003',
    equipment: 'HVAC System C1',
    equipmentId: 'EQ-2024-003',
    date: '2024-01-14',
    inspector: 'Mike Wilson',
    result: 'major',
    notes: 'Critical compressor failure, immediate attention required',
    location: 'Building C',
    department: 'Housekeeping Department'
  },
  {
    id: 'INS-004',
    equipment: 'Elevator Motor D1',
    equipmentId: 'EQ-2024-004',
    date: '2024-01-13',
    inspector: 'Lisa Brown',
    result: 'pass',
    notes: 'Regular maintenance completed successfully',
    location: 'Building D',
    department: 'Bank Quest Department'
  },
  {
    id: 'INS-005',
    equipment: 'Fire Pump E1',
    equipmentId: 'EQ-2024-005',
    date: '2024-01-12',
    inspector: 'David Lee',
    result: 'minor',
    notes: 'Pressure gauge needs calibration',
    location: 'Building E',
    department: 'Technical Department'
  }
];

const allEquipmentList = [
  { id: 'EQ-2024-001', name: 'Industrial Pump Unit A1', department: 'Technical Department', location: 'Building A' },
  { id: 'EQ-2024-002', name: 'Generator B2', department: 'Technical Department', location: 'Building B' },
  { id: 'EQ-2024-003', name: 'HVAC System C1', department: 'Housekeeping Department', location: 'Building C' },
  { id: 'EQ-2024-004', name: 'Elevator Motor D1', department: 'Bank Quest Department', location: 'Building D' },
  { id: 'EQ-2024-005', name: 'Fire Pump E1', department: 'Technical Department', location: 'Building E' },
  { id: 'EQ-2024-006', name: 'Boiler System F1', department: 'Technical Department', location: 'Building F' },
  { id: 'EQ-2024-007', name: 'Chiller Unit G1', department: 'Housekeeping Department', location: 'Building G' },
  { id: 'EQ-2024-008', name: 'Backup Generator H1', department: 'Bank Quest Department', location: 'Building H' },
  { id: 'EQ-2024-009', name: 'UPS System I1', department: 'Technical Department', location: 'Building I' },
  { id: 'EQ-2024-010', name: 'Security System J1', department: 'Bank Quest Department', location: 'Building J' }
];

const locationData = [
  { name: 'Building A', issues: 3, total: 25 },
  { name: 'Building B', issues: 7, total: 32 },
  { name: 'Building C', issues: 12, total: 28 },
  { name: 'Building D', issues: 2, total: 20 },
  { name: 'Building E', issues: 5, total: 19 }
];

const upcomingMaintenance = [
  {
    id: 'EQ-2024-006',
    name: 'Boiler System F1',
    dueDate: '2024-01-20',
    type: 'Quarterly',
    priority: 'high',
    location: 'Building F'
  },
  {
    id: 'EQ-2024-007',
    name: 'Chiller Unit G1',
    dueDate: '2024-01-22',
    type: 'Monthly',
    priority: 'medium',
    location: 'Building G'
  },
  {
    id: 'EQ-2024-008',
    name: 'Backup Generator H1',
    dueDate: '2024-01-25',
    type: 'Weekly',
    priority: 'low',
    location: 'Building H'
  }
];

const warrantyExpirations = [
  {
    id: 'EQ-2024-009',
    name: 'UPS System I1',
    expiryDate: '2024-02-10',
    daysLeft: 26,
    supplier: 'PowerTech Solutions',
    location: 'Building I'
  },
  {
    id: 'EQ-2024-010',
    name: 'Security System J1',
    expiryDate: '2024-02-15',
    daysLeft: 31,
    supplier: 'SecureMax Inc.',
    location: 'Building J'
  },
  {
    id: 'EQ-2024-011',
    name: 'Network Router K1',
    expiryDate: '2024-03-01',
    daysLeft: 45,
    supplier: 'NetworkPro Ltd.',
    location: 'Building K'
  }
];

const chartColors = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export function AdminDashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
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

  const filteredEquipment = allEquipmentList.filter(equipment => {
    return (
      qrDepartmentFilter === '' || qrDepartmentFilter === 'all' || equipment.department === qrDepartmentFilter
    );
  });

  const getDepartmentBadge = (department: string) => {
    switch (department) {
      case 'Technical Department':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Technical</Badge>;
      case 'Housekeeping Department':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Housekeeping</Badge>;
      case 'Bank Quest Department':
        return <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100">Bank Quest</Badge>;
      default:
        return <Badge variant="secondary">{department}</Badge>;
    }
  };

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
    // This would generate and download all QR codes as a zip file in a real implementation
    alert(`Generating QR codes for ${filteredEquipment.length} equipment items...`);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground">Total Equipment</p>
                <p className="text-2xl font-bold">{equipmentData.total}</p>
              </div>
              <Wrench className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground">Online</p>
                <p className="text-2xl font-bold text-green-600">{equipmentData.online}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground">Offline</p>
                <p className="text-2xl font-bold text-gray-600">{equipmentData.offline}</p>
              </div>
              <Activity className="w-8 h-8 text-gray-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground">Critical Issues</p>
                <p className="text-2xl font-bold text-red-600">{equipmentData.critical}</p>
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
                <CardTitle>Issues by Location</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={locationData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="issues" fill="#FF8042" name="Issues" key="issues-bar" />
                    <Bar dataKey="total" fill="#0088FE" name="Total Equipment" key="total-bar" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Inspection Results Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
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
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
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
                    <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search equipment..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Select value={locationFilter} onValueChange={setLocationFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All locations" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All locations</SelectItem>
                      <SelectItem value="Building A">Building A</SelectItem>
                      <SelectItem value="Building B">Building B</SelectItem>
                      <SelectItem value="Building C">Building C</SelectItem>
                      <SelectItem value="Building D">Building D</SelectItem>
                      <SelectItem value="Building E">Building E</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Inspector</Label>
                  <Select value={inspectorFilter} onValueChange={setInspectorFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All inspectors" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All inspectors</SelectItem>
                      <SelectItem value="John Smith">John Smith</SelectItem>
                      <SelectItem value="Sarah Johnson">Sarah Johnson</SelectItem>
                      <SelectItem value="Mike Wilson">Mike Wilson</SelectItem>
                      <SelectItem value="Lisa Brown">Lisa Brown</SelectItem>
                      <SelectItem value="David Lee">David Lee</SelectItem>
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
                      <SelectItem value="Bank Quest Department">Bank Quest Department</SelectItem>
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
                          <p className="text-sm text-muted-foreground">{inspection.equipmentId}</p>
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
                          <p className="text-sm text-muted-foreground">{item.id}</p>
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
                          <p className="text-sm text-muted-foreground">{item.id}</p>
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
                  <Label>Filter by Department</Label>
                  <Select value={qrDepartmentFilter} onValueChange={setQrDepartmentFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All departments" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All departments</SelectItem>
                      <SelectItem value="Technical Department">Technical Department</SelectItem>
                      <SelectItem value="Housekeeping Department">Housekeeping Department</SelectItem>
                      <SelectItem value="Bank Quest Department">Bank Quest Department</SelectItem>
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
                {filteredEquipment.map((equipment) => (
                  <Card key={equipment.id} className="p-4">
                    <div className="space-y-3">
                      <div className="text-center">
                        <QRCodeGenerator 
                          equipmentId={equipment.id}
                          equipmentName={equipment.name}
                          size={150}
                          showDetails={false}
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{equipment.id}</Badge>
                          {getDepartmentBadge(equipment.department)}
                        </div>
                        <h4 className="font-medium text-sm">{equipment.name}</h4>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <MapPin className="w-3 h-3" />
                          {equipment.location}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Building className="w-3 h-3" />
                          {equipment.department}
                        </div>
                      </div>
                      
                      <QRCodeGenerator 
                        equipmentId={equipment.id}
                        equipmentName={equipment.name}
                        size={150}
                        showDetails={true}
                      />
                    </div>
                  </Card>
                ))}
              </div>

              {filteredEquipment.length === 0 && (
                <div className="text-center py-12">
                  <QrCode className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Equipment Found</h3>
                  <p className="text-muted-foreground">
                    {qrDepartmentFilter 
                      ? `No equipment found in ${qrDepartmentFilter}` 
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