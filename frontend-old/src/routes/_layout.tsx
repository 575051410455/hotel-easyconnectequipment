import { createFileRoute, Outlet, Link, useLocation } from '@tanstack/react-router';
import { Bell, Settings, User, Menu } from 'lucide-react';
import { useState } from 'react';

export const Route = createFileRoute('/_layout')({
  component: LayoutComponent,
});

function LayoutComponent() {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Top Navigation */}
      <header className="bg-white border-b border-neutral-200">
        <div className="mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo and Brand */}
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-3">
                <div className="w-9 h-9 bg-neutral-900 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">H</span>
                </div>
                <span className="font-bold text-xl text-neutral-900">HotelGuard</span>
              </Link>

              {/* Desktop Navigation */}
              <nav className="hidden md:flex items-center gap-1">
                <Link
                  to="/"
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    isActive('/') ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600 hover:bg-neutral-50'
                  }`}
                >
                  Dashboard
                </Link>
                <Link
                  to="/admin"
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    isActive('/admin') ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600 hover:bg-neutral-50'
                  }`}
                >
                  Admin
                </Link>
                <Link
                  to="/rooms"
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    isActive('/rooms') ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600 hover:bg-neutral-50'
                  }`}
                >
                  Rooms
                </Link>
                <Link
                  to="/rooms/register"
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    isActive('/rooms/register') ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600 hover:bg-neutral-50'
                  }`}
                >
                  Register
                </Link>
                <Link
                  to="/equipment"
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    isActive('/equipment') ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600 hover:bg-neutral-50'
                  }`}
                >
                  Equipment
                </Link>
              </nav>
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center gap-3">
              <button className="relative p-2 rounded-lg hover:bg-neutral-100 transition-colors">
                <Bell className="w-5 h-5 text-neutral-600" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <button className="p-2 rounded-lg hover:bg-neutral-100 transition-colors">
                <Settings className="w-5 h-5 text-neutral-600" />
              </button>
              <button className="w-9 h-9 bg-neutral-200 rounded-full flex items-center justify-center hover:bg-neutral-300 transition-colors">
                <User className="w-5 h-5 text-neutral-700" />
              </button>
              <button
                className="md:hidden p-2 rounded-lg hover:bg-neutral-100 transition-colors"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                <Menu className="w-5 h-5 text-neutral-600" />
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <nav className="md:hidden py-4 border-t border-neutral-200">
              <div className="flex flex-col gap-2">
                {['/', '/admin', '/rooms', '/rooms/register', '/equipment'].map((path) => (
                  <Link
                    key={path}
                    to={path}
                    className={`px-4 py-2 rounded-lg transition-colors ${
                      isActive(path) ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600'
                    }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {path === '/' ? 'Dashboard' : path.slice(1).replace('/', ' ').replace(/^\w/, (c) => c.toUpperCase())}
                  </Link>
                ))}
              </div>
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main>
        <Outlet />
      </main>
    </div>
  );
}
