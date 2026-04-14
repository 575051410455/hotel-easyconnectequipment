import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useLocation, Link } from '@tanstack/react-router';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

interface BreadcrumbEntry {
  label: string;
  href?: string;
}

function getBreadcrumbs(pathname: string): BreadcrumbEntry[] {
  if (pathname === '/') return [{ label: 'Dashboard' }];
  if (pathname === '/admin') return [{ label: 'Dashboard', href: '/' }, { label: 'Maintenance Schedule' }];
  if (pathname === '/equipment') return [{ label: 'Dashboard', href: '/' }, { label: 'Equipment Checklist' }];
  if (pathname === '/users') return [{ label: 'Dashboard', href: '/' }, { label: 'Users' }];
  if (pathname === '/notifications') return [{ label: 'Dashboard', href: '/' }, { label: 'Notifications' }];
  if (pathname === '/settings') return [{ label: 'Dashboard', href: '/' }, { label: 'Settings' }];
  if (pathname === '/manager') return [{ label: 'Dashboard', href: '/' }, { label: 'Team Management' }];
  if (pathname === '/rooms') return [{ label: 'Dashboard', href: '/' }, { label: 'Room List' }];
  if (pathname === '/rooms/register') return [{ label: 'Dashboard', href: '/' }, { label: 'Room List', href: '/rooms' }, { label: 'QR Print' }];
  if (pathname.startsWith('/rooms/')) return [{ label: 'Dashboard', href: '/' }, { label: 'Room List', href: '/rooms' }, { label: 'Room Detail' }];
  return [{ label: 'Asset Ledger' }];
}

export function SiteHeader() {
  const location = useLocation();
  const crumbs = getBreadcrumbs(location.pathname);

  return (
    <header
      className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b shadow-sm"
      style={{
        backgroundImage: 'url(/Cloud-Server-Cover-BG.webp)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* semi-transparent overlay so text stays readable */}
      <div className="absolute inset-0 bg-slate-50/80 backdrop-blur-md" />

      <div className="relative flex w-full items-center justify-between gap-2 px-4 lg:px-6">
        {/* Left: trigger + breadcrumb */}
        <div className="flex items-center gap-2">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              {crumbs.map((crumb, i) => (
                <BreadcrumbItem key={i}>
                  {i < crumbs.length - 1 ? (
                    <>
                      <BreadcrumbLink asChild>
                        <Link to={crumb.href!}>{crumb.label}</Link>
                      </BreadcrumbLink>
                      <BreadcrumbSeparator />
                    </>
                  ) : (
                    <BreadcrumbPage className="font-semibold text-foreground">{crumb.label}</BreadcrumbPage>
                  )}
                </BreadcrumbItem>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Right: hotel logo */}
        <div className="flex items-center">
          <img
            src="/LogoGRM.svg"
            alt="Grand Richmond Hotel"
            className="h-8 w-auto object-contain"
          />
        </div>
      </div>
    </header>
  );
}
