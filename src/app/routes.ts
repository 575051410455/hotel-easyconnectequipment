import { createBrowserRouter } from 'react-router';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import Equipment from './pages/Equipment';
import Rooms from './pages/Rooms';
import RoomRegistration from './pages/RoomRegistration';
import Login from './pages/Login';
import MobileScan from './pages/MobileScan';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Dashboard },
      { path: 'admin', Component: AdminDashboard },
      { path: 'equipment', Component: Equipment },
      { path: 'rooms', Component: Rooms },
      { path: 'register-room', Component: RoomRegistration },
    ],
  },
  { path: 'login', Component: Login },
  { path: 'mobile-scan', Component: MobileScan },
]);
