import * as React from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { useAuth } from '../../../features/auth/hooks/useAuth';
import { EduAdaptLogo } from '../../../features/auth/components/EduAdaptLogo';
import {
  LayoutDashboard,
  ClipboardList,
  BarChart3,
  Trophy,
  Award,
  User,
  BookOpen,
  MessageSquare,
  CalendarDays,
  LogOut,
  History,
  ShieldAlert,
  Brain,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

interface HoverTooltipState {
  label: string;
  tag?: string;
  top: number;
}

interface NavItemProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  tag?: string;
  showDot?: boolean;
  compact?: boolean;
  onClick?: () => void;
  onTooltipShow?: (tooltip: HoverTooltipState) => void;
  onTooltipHide?: () => void;
}

const NavItem: React.FC<NavItemProps> = ({
  to,
  icon,
  label,
  tag,
  showDot,
  compact = false,
  onClick,
  onTooltipShow,
  onTooltipHide,
}) => {
  const location = useLocation();
  const isActive =
    to === '/dashboard' || to === '/'
      ? location.pathname === '/dashboard' || location.pathname === '/'
      : location.pathname.startsWith(to);

  const handleMouseEnter = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!compact || !onTooltipShow) return;
    const rect = e.currentTarget.getBoundingClientRect();
    onTooltipShow({
      label,
      tag,
      top: rect.top + rect.height / 2,
    });
  };

  const handleFocus = (e: React.FocusEvent<HTMLAnchorElement>) => {
    if (!compact || !onTooltipShow) return;
    const rect = e.currentTarget.getBoundingClientRect();
    onTooltipShow({
      label,
      tag,
      top: rect.top + rect.height / 2,
    });
  };

  if (compact) {
    return (
      <Link
        to={to}
        onClick={() => {
          onTooltipHide?.();
          onClick?.();
        }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={onTooltipHide}
        onFocus={handleFocus}
        onBlur={onTooltipHide}
        aria-label={label}
        aria-current={isActive ? 'page' : undefined}
        className={`group relative mx-auto flex items-center justify-center w-11 h-10 rounded-[10px] transition-all duration-150 select-none ${
          isActive
            ? 'bg-primary/20 text-sky-300 ring-1 ring-primary/40 shadow-[0_2px_10px_rgba(2,132,199,0.22)]'
            : 'text-slate-400 hover:text-white hover:bg-white/[0.07]'
        }`}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute -left-[9px] top-2 bottom-2 w-[3px] rounded-r-full bg-primary"
          />
        )}
        <span className="shrink-0 transition-transform duration-150 group-hover:scale-105">
          {icon}
        </span>
        {showDot && (
          <span
            className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-sky-400 ring-2 ring-[#091a33]"
            aria-label="New feature indicator"
          />
        )}
      </Link>
    );
  }

  return (
    <Link
      to={to}
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={`app-nav-item group relative flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13.5px] font-medium transition-all duration-150 select-none ${
        isActive
          ? 'bg-primary/20 text-white font-semibold ring-1 ring-primary/30 shadow-[0_1px_8px_rgba(2,132,199,0.16)]'
          : 'text-slate-300/90 hover:text-white hover:bg-white/[0.06]'
      }`}
    >
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-sky-400"
        />
      )}
      <span
        className={`shrink-0 transition-colors ${
          isActive ? 'text-sky-400' : 'text-slate-400 group-hover:text-slate-200'
        }`}
      >
        {icon}
      </span>
      <span className="flex-1 truncate">{label}</span>

      {showDot && (
        <span
          className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0"
          title="New feature"
          aria-label="New feature indicator"
        />
      )}

      {tag && (
        <span className="text-[10px] font-semibold tracking-wide text-sky-300 bg-sky-400/10 border border-sky-400/20 px-1.5 py-0.5 rounded-full shrink-0">
          {tag}
        </span>
      )}
    </Link>
  );
};

interface NavSectionProps {
  label: string;
  compact?: boolean;
  showDivider?: boolean;
  children: React.ReactNode;
}

const NavSection: React.FC<NavSectionProps> = ({
  label,
  compact = false,
  showDivider = true,
  children,
}) => {
  if (compact) {
    return (
      <div className="mb-1.5">
        {showDivider && (
          <div className="w-6 h-px bg-white/10 mx-auto my-2" aria-hidden="true" />
        )}
        <div className="space-y-1">{children}</div>
      </div>
    );
  }

  return (
    <div className="mb-3">
      <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400/80 px-3 mb-1.5 mt-3 block select-none">
        {label}
      </span>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
};

export interface SidebarProps {
  onClose?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  className?: string;
}

export const Sidebar: React.FC<SidebarProps> = React.memo(
  ({ onClose, collapsed = false, onToggleCollapse, className = '' }) => {
    const { logout, user } = useAuth();
    const location = useLocation();
    const [tooltip, setTooltip] = React.useState<HoverTooltipState | null>(null);

    // Drawers on mobile/tablet always render expanded
    const isCompact = Boolean(collapsed && !onClose);

    const [hasVisitedAiTutor, setHasVisitedAiTutor] = React.useState<boolean>(() => {
      if (typeof window === 'undefined') return true;
      return localStorage.getItem('visited_ai_tutor') === 'true';
    });

    React.useEffect(() => {
      if (location.pathname === '/ai-chat' && !hasVisitedAiTutor) {
        setHasVisitedAiTutor(true);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('visited_ai_tutor', 'true');
          } catch {
            // Ignore storage errors
          }
        }
      }
    }, [location.pathname, hasVisitedAiTutor]);

    // Clear stale tooltip when sidebar mode or route changes
    React.useEffect(() => {
      setTooltip(null);
    }, [isCompact, location.pathname]);

    const handleAiTutorClick = () => {
      if (!hasVisitedAiTutor) {
        try {
          localStorage.setItem('visited_ai_tutor', 'true');
        } catch {
          // Ignore storage errors
        }
        setHasVisitedAiTutor(true);
      }
      if (onClose) onClose();
    };

    const handleLogout = async () => {
      try {
        await logout();
      } catch {
        // Handled in auth provider
      }
    };

    const ICON_SIZE = 18;
    const STROKE_WIDTH = 1.9;
    const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'S';

    return (
      <div
        className={`app-sidebar-shell h-full flex flex-col border-r border-[var(--sidebar-border)] text-[var(--sidebar-text)] select-none relative ${className}`}
      >
        {/* Brand Header */}
        <div
          className={`h-[58px] flex items-center border-b border-white/[0.08] shrink-0 transition-all duration-200 ${
            isCompact ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <Link
            to="/dashboard"
            onClick={onClose}
            className={`flex items-center gap-2.5 text-inherit no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-lg p-1 ${
              isCompact ? 'justify-center' : '-ml-1 min-w-0'
            }`}
            aria-label="EduAdapt Home"
            title={isCompact ? 'EduAdapt Home' : undefined}
          >
            <div className="shrink-0">
              <EduAdaptLogo size={28} />
            </div>
            {!isCompact && (
              <div className="flex flex-col min-w-0">
                <span className="font-outfit font-semibold text-[15px] text-white tracking-tight leading-none truncate">
                  EduAdapt
                </span>
                <span className="text-[10px] text-slate-400 leading-none mt-1 tracking-wide truncate">
                  Adaptive Learning
                </span>
              </div>
            )}
          </Link>

          {onClose && (
            <button
              id="drawer-close-btn"
              type="button"
              aria-label="Close navigation"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors md:flex lg:hidden items-center justify-center min-w-[36px] min-h-[36px]"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          )}

          {!onClose && onToggleCollapse && !isCompact && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar (Ctrl+\\)"
              title="Collapse sidebar (Ctrl+\)"
              className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 shrink-0"
            >
              <PanelLeftClose size={16} />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label="Main Navigation"
          className={`app-sidebar-scroll flex-1 overflow-y-auto py-3 ${
            isCompact ? 'px-1.5' : 'px-2.5'
          }`}
        >
          <NavSection label="Overview" compact={isCompact} showDivider={false}>
            <NavItem
              to="/dashboard"
              icon={<LayoutDashboard size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
              label="Dashboard"
              compact={isCompact}
              onClick={onClose}
              onTooltipShow={setTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
          </NavSection>

          <NavSection label="Learn" compact={isCompact}>
            <NavItem
              to="/exam-prep"
              icon={<ClipboardList size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
              label="Practice"
              tag="AI"
              compact={isCompact}
              onClick={onClose}
              onTooltipShow={setTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
            <NavItem
              to="/review-deck"
              icon={<Brain size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
              label="Review Deck"
              tag="Leitner"
              compact={isCompact}
              onClick={onClose}
              onTooltipShow={setTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
            <NavItem
              to="/courses"
              icon={<BookOpen size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
              label="Courses"
              compact={isCompact}
              onClick={onClose}
              onTooltipShow={setTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
            <NavItem
              to="/ai-chat"
              icon={<MessageSquare size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
              label="AI Tutor"
              showDot={!hasVisitedAiTutor}
              compact={isCompact}
              onClick={handleAiTutorClick}
              onTooltipShow={setTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
          </NavSection>

          <NavSection label="Progress" compact={isCompact}>
            <NavItem
              to="/practice/history"
              icon={<History size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
              label="History"
              compact={isCompact}
              onClick={onClose}
              onTooltipShow={setTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
            <NavItem
              to="/analytics"
              icon={<BarChart3 size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
              label="Analytics"
              compact={isCompact}
              onClick={onClose}
              onTooltipShow={setTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
            <NavItem
              to="/achievements"
              icon={<Award size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
              label="Achievements"
              compact={isCompact}
              onClick={onClose}
              onTooltipShow={setTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
            <NavItem
              to="/leaderboard"
              icon={<Trophy size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
              label="Leaderboard"
              compact={isCompact}
              onClick={onClose}
              onTooltipShow={setTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
          </NavSection>

          <NavSection label="Tools" compact={isCompact}>
            <NavItem
              to="/study-planner"
              icon={<CalendarDays size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
              label="Study Planner"
              compact={isCompact}
              onClick={onClose}
              onTooltipShow={setTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
          </NavSection>

          <NavSection label="Account" compact={isCompact}>
            {(user?.role === 'admin' || user?.role === 'superAdmin') && (
              <NavItem
                to="/admin"
                icon={<ShieldAlert size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
                label="Admin Console"
                tag="Staff"
                compact={isCompact}
                onClick={onClose}
                onTooltipShow={setTooltip}
                onTooltipHide={() => setTooltip(null)}
              />
            )}
            <NavItem
              to="/profile"
              icon={<User size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />}
              label="Profile"
              compact={isCompact}
              onClick={onClose}
              onTooltipShow={setTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
          </NavSection>
        </nav>

        {/* Pinned Footer: Expand/Collapse + Student Card + Logout */}
        <div
          className={`shrink-0 border-t border-white/[0.08] bg-black/15 ${
            isCompact ? 'p-2 flex flex-col items-center gap-1.5' : 'p-2.5 space-y-2'
          }`}
        >
          {isCompact ? (
            <>
              {onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setTooltip({ label: 'Expand sidebar', tag: 'Ctrl+\\', top: rect.top + rect.height / 2 });
                  }}
                  onMouseLeave={() => setTooltip(null)}
                  aria-label="Expand sidebar"
                  className="w-11 h-9 rounded-[10px] flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                >
                  <PanelLeftOpen size={17} />
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setTooltip({ label: 'Log out', top: rect.top + rect.height / 2 });
                }}
                onMouseLeave={() => setTooltip(null)}
                aria-label="Log out"
                className="w-11 h-9 rounded-[10px] flex items-center justify-center text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40"
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.07]">
              <Link
                to="/profile"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-primary/25 border border-sky-400/30 text-sky-200 flex items-center justify-center font-semibold text-xs shrink-0 hover:bg-primary/35 transition-colors no-underline"
                title="View profile"
              >
                {userInitial}
              </Link>
              <Link
                to="/profile"
                onClick={onClose}
                className="flex-1 min-w-0 no-underline group"
              >
                <div className="text-[12.5px] font-semibold text-white truncate group-hover:text-sky-200 transition-colors leading-tight">
                  {user?.name || 'Student'}
                </div>
                <div className="text-[10.5px] text-slate-400 truncate mt-0.5 leading-tight">
                  {user?.level ? `${user.level} Level` : 'Adaptive Learner'}
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                title="Log out"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40"
              >
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>

        {/* Fixed Floating Tooltip for Compact Rail (never clipped by overflow-y-auto) */}
        {isCompact && tooltip && (
          <div
            role="tooltip"
            style={{ top: `${tooltip.top}px` }}
            className="hidden lg:flex items-center gap-2 fixed left-[80px] -translate-y-1/2 z-[70] px-2.5 py-1.5 rounded-lg bg-slate-900/95 backdrop-blur-md text-white text-xs font-medium shadow-lg border border-white/10 pointer-events-none whitespace-nowrap"
          >
            <span>{tooltip.label}</span>
            {tooltip.tag && (
              <span className="text-[10px] font-semibold text-sky-300 bg-sky-400/15 px-1.5 py-0.5 rounded">
                {tooltip.tag}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }
);
