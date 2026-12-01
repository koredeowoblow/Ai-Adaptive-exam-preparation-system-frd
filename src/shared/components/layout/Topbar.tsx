import * as React from 'react';
import {
  Menu,
  User as UserIcon,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  PanelTopClose,
  PanelTopOpen,
  ChevronDown,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { ThemeToggle } from '../ThemeToggle';
import { Dropdown, type DropdownItem } from '../Dropdown';
import { useAuth } from '../../../features/auth/hooks/useAuth';
import { useRouteMetadata, type BreadcrumbItem } from '../../utils/routeMetadata';
import { useTopbarOverride } from '../../hooks/useTopbar';

export interface TopbarProps {
  onMenuClick?: () => void;
  isSidebarCollapsed?: boolean;
  onToggleSidebarCollapse?: () => void;
  isTopbarCollapsed?: boolean;
  onToggleTopbarCollapse?: () => void;
  title?: string;
  breadcrumbs?: BreadcrumbItem[];
}

export const Topbar: React.FC<TopbarProps> = React.memo(
  ({
    onMenuClick,
    isSidebarCollapsed = false,
    onToggleSidebarCollapse,
    isTopbarCollapsed = false,
    onToggleTopbarCollapse,
    title: propTitle,
    breadcrumbs: propBreadcrumbs,
  }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, logout } = useAuth();
    const routeMeta = useRouteMetadata();
    const topbarOverride = useTopbarOverride();

    const title = propTitle ?? topbarOverride?.title ?? routeMeta.title;
    const breadcrumbs = propBreadcrumbs ?? topbarOverride?.breadcrumbs ?? routeMeta.breadcrumbs;

    const handleLogout = async () => {
      try {
        await logout();
      } catch {
        // Handled in auth provider
      }
    };

    const userMenuItems: DropdownItem[] = [
      {
        id: 'profile',
        label: 'Profile & Settings',
        icon: <UserIcon size={15} />,
        onClick: () => {
          navigate({ to: '/profile' });
        },
      },
      {
        id: 'logout',
        label: 'Log out',
        icon: <LogOut size={15} />,
        destructive: true,
        divider: true,
        onClick: handleLogout,
      },
    ];

    const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'S';
    const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : 'Student';
    const hideQuickPractice =
      location.pathname.startsWith('/exam-prep') || location.pathname.startsWith('/exam');

    const userDropdownHeader = (
      <div className="flex flex-col min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-sm text-text-primary truncate">
            {user?.name || 'Student'}
          </span>
          {user?.level && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary shrink-0">
              {user.level}
            </span>
          )}
        </div>
        <span className="text-xs text-text-muted truncate mt-0.5">
          {user?.email || 'student@eduadapt.edu'}
        </span>
      </div>
    );

    if (isTopbarCollapsed) {
      return (
        <>
          {/* Collapsed topbar spacer keeps ARIA banner landmark cleanly out of the way */}
          <div className="h-0 overflow-hidden" aria-hidden="true" />

          {/* Floating frosted restore capsule */}
          <div
            role="region"
            aria-label="Compact workspace controls"
            className="app-topbar-pill fixed top-3 right-4 z-40 flex items-center gap-1.5 px-2 py-1 rounded-full border border-border/90 shadow-[0_6px_20px_rgba(15,23,42,0.12)]"
          >
            {onMenuClick && (
              <button
                type="button"
                aria-label="Open navigation drawer"
                onClick={onMenuClick}
                className="md:inline-flex lg:hidden items-center justify-center w-8 h-8 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-1 transition-colors"
              >
                <Menu size={16} />
              </button>
            )}

            {onToggleSidebarCollapse && (
              <button
                type="button"
                onClick={onToggleSidebarCollapse}
                aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={isSidebarCollapsed ? 'Expand sidebar (Ctrl+\\)' : 'Collapse sidebar (Ctrl+\\)'}
                className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-1 transition-colors"
              >
                {isSidebarCollapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
              </button>
            )}

            {onToggleTopbarCollapse && (
              <button
                type="button"
                onClick={onToggleTopbarCollapse}
                aria-label="Show top bar"
                title="Show top bar (Ctrl+Shift+\)"
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-xs font-medium text-text-secondary hover:text-primary hover:bg-primary/10 transition-colors"
              >
                <PanelTopOpen size={15} />
                <span className="hidden sm:inline">Top bar</span>
              </button>
            )}

            <div className="h-4 w-px bg-border/80 mx-0.5" aria-hidden="true" />

            <ThemeToggle size="sm" className="border-transparent bg-transparent" />

            <Dropdown
              align="right"
              trigger={
                <div
                  className="w-8 h-8 rounded-full bg-primary/12 border border-primary/25 text-primary flex items-center justify-center font-semibold text-xs transition-transform hover:scale-105"
                  title={user?.name || 'User Account'}
                  aria-label="User account menu"
                >
                  {userInitial}
                </div>
              }
              header={userDropdownHeader}
              items={userMenuItems}
            />
          </div>
        </>
      );
    }

    return (
      <header className="app-topbar sticky top-0 z-40 w-full h-[58px] border-b border-border/80 flex items-center justify-between px-4 sm:px-6 transition-all duration-200">
        {/* Left section: Drawer trigger / Desktop Sidebar toggle + Breadcrumbs / Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          {onMenuClick && (
            <button
              type="button"
              aria-label="Toggle navigation drawer"
              className="md:inline-flex lg:hidden items-center justify-center w-9 h-9 rounded-lg border border-border/70 bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-1 transition-colors shrink-0"
              onClick={onMenuClick}
            >
              <Menu size={18} />
            </button>
          )}

          {onToggleSidebarCollapse && (
            <button
              type="button"
              onClick={onToggleSidebarCollapse}
              aria-label={isSidebarCollapsed ? 'Expand sidebar (Ctrl+\\)' : 'Collapse sidebar (Ctrl+\\)'}
              title={isSidebarCollapsed ? 'Expand sidebar (Ctrl+\\)' : 'Collapse sidebar (Ctrl+\\)'}
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg border border-transparent hover:border-border/80 text-text-secondary hover:text-text-primary hover:bg-surface-1 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {isSidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
          )}

          <span className="hidden sm:inline-block h-4 w-px bg-border/80 shrink-0" aria-hidden="true" />

          <div className="flex items-center gap-2.5 min-w-0">
            {breadcrumbs.length > 0 ? (
              <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] text-text-muted leading-tight min-w-0">
                {breadcrumbs.map((crumb: BreadcrumbItem, idx: number) => (
                  <React.Fragment key={crumb.label + idx}>
                    {crumb.to ? (
                      <Link
                        to={crumb.to}
                        className="hover:text-text-primary transition-colors truncate max-w-[140px] sm:max-w-[200px] px-1.5 py-0.5 rounded-md hover:bg-surface-1/80 no-underline text-text-secondary font-medium"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="truncate max-w-[160px] sm:max-w-[260px] text-text-primary font-semibold px-1">
                        {crumb.label}
                      </span>
                    )}
                    {idx < breadcrumbs.length - 1 && (
                      <ChevronRight size={14} className="text-text-muted/60 shrink-0" aria-hidden="true" />
                    )}
                  </React.Fragment>
                ))}
              </nav>
            ) : (
              <span className="font-outfit font-semibold text-[15px] sm:text-base text-text-primary tracking-[-0.01em] m-0 leading-tight truncate">
                {title}
              </span>
            )}
          </div>
        </div>

        {/* Right section: Quick Practice CTA + Theme Toggle + Collapse Topbar + User Pill */}
        <div className="flex items-center gap-2 shrink-0">
          {!hideQuickPractice && (
            <Link
              to="/exam-prep"
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary/10 hover:bg-primary/15 text-primary border border-primary/20 text-xs font-semibold transition-all no-underline shrink-0"
            >
              <Sparkles size={13} />
              <span>Practice</span>
            </Link>
          )}

          <ThemeToggle />

          {onToggleTopbarCollapse && (
            <button
              type="button"
              onClick={onToggleTopbarCollapse}
              aria-label="Hide top bar (Ctrl+Shift+\\)"
              title="Hide top bar (Ctrl+Shift+\)"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border/80 bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-1 hover:border-border-hover transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <PanelTopClose size={17} />
            </button>
          )}

          {/* User Account Pill */}
          <Dropdown
            align="right"
            trigger={
              <div
                className="inline-flex items-center gap-2 h-9 pl-1 pr-2.5 rounded-full border border-border/80 bg-surface hover:bg-surface-1 hover:border-border-hover transition-all cursor-pointer"
                title={user?.name || 'User Account'}
                aria-label="User account menu"
              >
                <div className="w-7 h-7 rounded-full bg-primary/12 border border-primary/25 text-primary flex items-center justify-center font-semibold text-xs shrink-0">
                  {userInitial}
                </div>
                <span className="hidden md:inline text-[13px] font-medium text-text-primary max-w-[110px] truncate">
                  {firstName}
                </span>
                <ChevronDown size={14} className="hidden md:inline text-text-muted shrink-0" />
              </div>
            }
            header={userDropdownHeader}
            items={userMenuItems}
          />
        </div>
      </header>
    );
  }
);
