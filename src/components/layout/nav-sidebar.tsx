'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser, useClerk } from '@clerk/nextjs';
import { useTheme } from 'next-themes';
import { useSidebarStore } from '@/stores/sidebar-store';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { BrandLogo } from '@/components/brand/brand-logo';
import {
  LayoutDashboard,
  Building2,
  FolderKanban,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  User,
  Moon,
  Sun,
  ChevronUp,
  PanelLeftClose,
  PanelLeftOpen,
  FileSpreadsheet,
} from 'lucide-react';
import { useState, useEffect } from 'react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
  { label: 'Companies', href: '/dashboard/companies', icon: <Building2 className="w-5 h-5" /> },
  { label: 'Projects', href: '/dashboard/projects', icon: <FolderKanban className="w-5 h-5" /> },
  { label: 'Team', href: '/dashboard/team', icon: <Users className="w-5 h-5" /> },
  { label: 'SOW Templates', href: '/dashboard/settings/sow-template', icon: <FileSpreadsheet className="w-5 h-5" /> },
];

// Hardcoded admin email
const ADMIN_EMAIL = 'james@arkitex.ai';

export function NavSidebar() {
  const pathname = usePathname();
  const { isExpanded, toggle } = useSidebarStore();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Check if user is admin - hardcode james@arkitex.ai as admin
  const userEmail = user?.primaryEmailAddress?.emailAddress?.toLowerCase();
  const isAdmin = userEmail === ADMIN_EMAIL || 
    user?.publicMetadata?.role === 'admin' || 
    user?.organizationMemberships?.some((membership) => membership.role === 'org:admin');

  const userInitials = user?.firstName && user?.lastName 
    ? `${user.firstName[0]}${user.lastName[0]}` 
    : user?.emailAddresses?.[0]?.emailAddress?.[0]?.toUpperCase() || '?';

  // Use resolvedTheme for accurate theme detection (accounts for system)
  const isDark = resolvedTheme === 'dark';

  const renderNavItem = (item: NavItem) => {
    const isActive = pathname === item.href;

    const linkContent = (
      <Link
        href={item.href}
        className={cn(
          'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
          'hover:bg-muted/80',
          isActive && 'bg-primary/10 text-primary font-medium',
          !isExpanded && 'justify-center px-2'
        )}
      >
        <span className={cn(isActive && 'text-primary')}>{item.icon}</span>
        {isExpanded && <span className="truncate">{item.label}</span>}
      </Link>
    );

    if (!isExpanded) {
      return (
        <Tooltip key={item.href} delayDuration={0}>
          <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
          <TooltipContent side="right" className="font-medium">
            {item.label}
          </TooltipContent>
        </Tooltip>
      );
    }

    return <div key={item.href}>{linkContent}</div>;
  };

  return (
    <TooltipProvider>
      <aside
        className={cn(
          'fixed left-0 top-0 z-40 h-screen bg-card border-r border-border flex flex-col transition-all duration-300',
          isExpanded ? 'w-60' : 'w-16'
        )}
      >
        {/* Logo & Toggle Header */}
        <div className={cn(
          'flex items-center h-16 px-4 border-b border-border shrink-0 gap-2 relative',
          !isExpanded && 'justify-center px-0'
        )}>
          <div className={cn(
            "flex items-center overflow-hidden",
            isExpanded ? "flex-1" : "justify-center"
          )}>
            {isExpanded ? (
              <BrandLogo variant="full" width={120} />
            ) : (
              <div className="flex items-center justify-center w-full">
                <BrandLogo variant="icon" width={28} height={28} />
              </div>
            )}
          </div>
          
          <Button
            variant="ghost" 
            size="icon"
            onClick={toggle}
            className={cn(
              "h-8 w-8 text-muted-foreground hover:text-foreground transition-all",
              !isExpanded && "absolute -right-3 top-1/2 -translate-y-1/2 bg-background border rounded-full shadow-sm z-50 h-6 w-6"
            )}
          >
            {isExpanded ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-3 w-3" />
            )}
          </Button>
        </div>

        {/* Main Navigation */}
        <ScrollArea className="flex-1 py-4">
          <nav className="px-2 space-y-1">
            {navItems.map(renderNavItem)}
          </nav>
        </ScrollArea>

        {/* Bottom Section - User Menu */}
        <div className="mt-auto border-t border-border p-2">
          {/* User Menu Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={cn(
                  'w-full flex items-center gap-3 px-2 py-2 rounded-lg transition-all duration-200',
                  'hover:bg-muted/80 focus:outline-none focus:ring-2 focus:ring-primary/20',
                  !isExpanded && 'justify-center'
                )}
              >
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarImage src={user?.imageUrl} alt={user?.fullName || 'User'} />
                  <AvatarFallback className="text-xs">{userInitials}</AvatarFallback>
                </Avatar>
                {isExpanded && (
                  <>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-sm font-medium truncate">{user?.fullName || 'User'}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {user?.primaryEmailAddress?.emailAddress}
                      </p>
                    </div>
                    <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent 
              side="top" 
              align={isExpanded ? 'start' : 'center'}
              sideOffset={8}
              className="w-56"
            >
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">{user?.fullName || 'User'}</p>
                  <p className="text-xs text-muted-foreground">
                    {user?.primaryEmailAddress?.emailAddress}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />

              {/* User Settings */}
              <DropdownMenuItem asChild>
                <Link href="/dashboard/profile" className="cursor-pointer">
                  <User className="mr-2 h-4 w-4" />
                  User Settings
                </Link>
              </DropdownMenuItem>

              {/* Theme Toggle */}
              {mounted && (
                <DropdownMenuItem onClick={() => setTheme(isDark ? 'light' : 'dark')}>
                  {isDark ? (
                    <>
                      <Sun className="mr-2 h-4 w-4" />
                      Switch to Light Mode
                    </>
                  ) : (
                    <>
                      <Moon className="mr-2 h-4 w-4" />
                      Switch to Dark Mode
                    </>
                  )}
                </DropdownMenuItem>
              )}

              {/* Admin Settings - Conditional */}
              {isAdmin && (
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/settings" className="cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" />
                    App Settings
                  </Link>
                </DropdownMenuItem>
              )}

              <DropdownMenuSeparator />

              {/* Sign Out */}
              <DropdownMenuItem 
                onClick={() => signOut()}
                className="text-destructive focus:text-destructive focus:bg-destructive/10"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
    </TooltipProvider>
  );
}
