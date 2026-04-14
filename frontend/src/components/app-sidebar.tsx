import { Link, useLocation } from '@tanstack/react-router';
import {
  LayoutDashboard, Building2, ClipboardCheck, QrCode,
  Wrench, Bell, Settings, Plus, Users,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import { NavUser } from '@/components/nav-user';
import { useCurrentUser, useLogout } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

const navItems = [
  { title: 'Dashboard',            url: '/',                   icon: LayoutDashboard },
  { title: 'Room List',            url: '/rooms',              icon: Building2 },
  { title: 'Equipment Checklist',  url: '/equipment',          icon: ClipboardCheck },
  { title: 'QR Print',             url: '/rooms/register',     icon: QrCode },
  { title: 'Maintenance Schedule', url: '/admin',              icon: Wrench },
  { title: 'Notifications',        url: '/notifications',      icon: Bell },
  { title: 'Settings',             url: '/settings',           icon: Settings },
];

const managementNavItems = [
  { title: 'User Management', url: '/users', icon: Users },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const location = useLocation();
  const { data: user } = useCurrentUser();
  const logout = useLogout();

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link to="/">
                <div
                  className="flex aspect-square size-8 items-center justify-center rounded-md"
                  style={{ background: 'linear-gradient(135deg, #162839 0%, #293e53 100%)' }}
                >
                  <span className="font-bold text-sm text-amber-300" style={{ fontFamily: 'Manrope, sans-serif' }}>AL</span>
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-bold text-foreground" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>Asset Ledger</span>
                  <span className="text-xs text-muted-foreground">Grand Richmond Hotel</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.url}>
                <SidebarMenuButton
                  asChild
                  isActive={
                    item.url === '/'
                      ? location.pathname === '/'
                      : location.pathname.startsWith(item.url)
                  }
                  tooltip={item.title}
                >
                  <Link to={item.url}>
                    <item.icon className="size-4" />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>

        {(user?.role === 'admin' || user?.role === 'manager') && (
          <SidebarGroup>
            <SidebarGroupLabel>Management</SidebarGroupLabel>
            <SidebarMenu>
              {managementNavItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={location.pathname === item.url}
                    tooltip={item.title}
                  >
                    <Link to={item.url}>
                      <item.icon className="size-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter>
        <div className="px-2 pb-2">
          <Button
            asChild
            className="w-full gap-2 font-semibold"
            style={{ background: '#162839', color: '#ffffff' }}
          >
            <Link to="/admin">
              <Plus className="size-4" />
              <span className="group-data-[collapsible=icon]:hidden">New Maintenance Task</span>
            </Link>
          </Button>
        </div>
        {user ? (
          <NavUser
            user={{ name: user.name, email: user.email, avatar: '' }}
            onLogout={() => logout.mutate()}
          />
        ) : null}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
