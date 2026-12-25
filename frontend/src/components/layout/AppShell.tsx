import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  Bot,
  Brain,
  Calendar,
  CalendarRange,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  ExternalLink,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { cn, safeFormatDate } from '@/lib/utils';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/inputs';
import { AmbientBackground, CursorSpotlight } from '@/components/motion/MotionPrimitives';
import { BrandLogo } from '@/components/shared/BrandLogo';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'approvals' | 'tasks';
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/assistant', label: 'AI Assistant', icon: Bot },
    ],
  },
  {
    title: 'Productivity',
    items: [
      { to: '/tasks', label: 'Tasks', icon: CheckSquare, badgeKey: 'tasks' },
      { to: '/calendar', label: 'Smart Calendar', icon: Calendar },
      { to: '/planner', label: 'Daily Planner', icon: Clock },
      { to: '/notes', label: 'Smart Notes', icon: FileText },
      { to: '/reminders', label: 'Reminders', icon: Bell },
    ],
  },
  {
    title: 'Fitness',
    items: [
      { to: '/fitness', label: 'Gym & Fitness', icon: Dumbbell },
      { to: '/habits', label: 'Habit Tracker', icon: CheckCircle2 },
      { to: '/workout-planner', label: 'Workout Planner', icon: CalendarRange },
      { to: '/workout-history', label: 'Workout History', icon: History },
    ],
  },
  {
    title: 'Analytics & AI',
    items: [
      { to: '/reports', label: 'Monthly Reports', icon: BarChart3 },
      { to: '/insights', label: 'AI Insights', icon: Brain },
      { to: '/approvals', label: 'Approval Center', icon: ShieldCheck, badgeKey: 'approvals' },
    ],
  },
  {
    title: 'System',
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
];

const ALL_PAGES = NAV_GROUPS.flatMap((g) => g.items);

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const { theme, toggleTheme } = useTheme();
  const { isDemoMode, user, signOut } = useAuth();
  const { data } = useData();
  const location = useLocation();
  const navigate = useNavigate();

  const pendingApprovals = data.approvals.filter((a) => a.status === 'pending');
  const pendingTasksCount = data.tasks.filter((t) => t.status !== 'done').length;
  const activeReminders = data.reminders.filter((r) => !r.is_completed && r.is_active).slice(0, 4);
  const totalNotifications = pendingApprovals.length + activeReminders.length;

  // Cmd/Ctrl+K shortcut for global quick search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pages = ALL_PAGES.filter((p) => !q || p.label.toLowerCase().includes(q)).slice(0, 5);
    const tasks = q
      ? data.tasks.filter((t) => t.title.toLowerCase().includes(q)).slice(0, 4)
      : [];
    const workouts = q
      ? data.workouts.filter((w) => w.title.toLowerCase().includes(q) || w.category.toLowerCase().includes(q)).slice(0, 3)
      : [];
    const notes = q
      ? data.notes.filter((n) => n.title.toLowerCase().includes(q)).slice(0, 3)
      : [];
    return { pages, tasks, workouts, notes };
  }, [searchQuery, data.tasks, data.workouts, data.notes]);

  const renderNavContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-white/[0.06]">
        <button
          onClick={() => {
            navigate('/');
            setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 overflow-hidden text-left group"
        >
          <BrandLogo size="md" className="transition-transform duration-300 group-hover:scale-105" />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="font-display text-sm font-bold leading-tight tracking-tight">
                Task <span className="text-gradient-violet">Flow</span>
              </div>
              <div className="text-[10px] text-muted-foreground truncate">
                Workspace OS
              </div>
            </div>
          )}
        </button>
        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/[0.06]"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex rounded-lg p-1.5 text-muted-foreground hover:bg-white/[0.06] hover:text-foreground transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            {(!collapsed || isMobile) && (
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
                {group.title}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const badgeVal =
                  item.badgeKey === 'approvals'
                    ? pendingApprovals.length
                    : item.badgeKey === 'tasks'
                    ? pendingTasksCount
                    : 0;
                const active = location.pathname === item.to;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={cn(
                      'relative group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150',
                      active
                        ? 'text-white'
                        : 'text-muted-foreground hover:text-foreground hover:bg-white/[0.04]',
                      collapsed && !isMobile && 'justify-center px-2'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={isMobile ? 'activeNavMobile' : 'activeNavDesktop'}
                        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-zinc-600/30 via-zinc-500/20 to-zinc-400/10 ring-1 ring-inset ring-zinc-400/30 shadow-[0_0_20px_-8px_rgba(113, 113, 113,0.7)]"
                      />
                    )}
                    <Icon
                      className={cn(
                        'relative z-10 h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110',
                        active && 'text-zinc-300'
                      )}
                    />
                    {(!collapsed || isMobile) && (
                      <>
                        <span className="relative z-10 flex-1 truncate text-[13px]">{item.label}</span>
                        {badgeVal > 0 && (
                          <span
                            className={cn(
                              'relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                              item.badgeKey === 'approvals'
                                ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/30'
                                : 'bg-white/[0.07] text-muted-foreground'
                            )}
                          >
                            {badgeVal}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Landing Page Tour Shortcut */}
      {(!collapsed || isMobile) && (
        <div className="px-3 pb-2">
          <button
            onClick={() => {
              navigate('/landing');
              setMobileOpen(false);
            }}
            className="flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-zinc-400" />
              Landing Showcase
            </span>
            <ExternalLink className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Profile Footer */}
      <div className="border-t border-white/[0.06] p-3">
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] p-2',
            collapsed && !isMobile && 'justify-center'
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-zinc-500/30 to-zinc-400/30 ring-1 ring-white/10 text-xs font-bold text-white">
            {(data.preferences.full_name || 'U').slice(0, 1).toUpperCase()}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold">{data.preferences.full_name}</div>
              <div className="truncate text-[10px] text-muted-foreground">
                {user?.email ?? (isDemoMode ? 'Demo Workspace' : data.preferences.role_label)}
              </div>
            </div>
          )}
          {(!collapsed || isMobile) && (
            <button
              onClick={async () => {
                await signOut();
                navigate('/auth');
              }}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-background hover:text-foreground"
              title="Sign out to login page"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="workspace-shell relative flex min-h-screen bg-background text-foreground">
      <AmbientBackground intensity="subtle" />
      <CursorSpotlight />

      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 256 }}
        transition={{ type: 'spring', stiffness: 280, damping: 30 }}
        className="workspace-sidebar relative z-20 hidden lg:block shrink-0 backdrop-blur-xl sticky"
      >
        {renderNavContent(false)}
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -288 }}
              animate={{ x: 0 }}
              exit={{ x: -288 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 w-72 max-w-[85vw] border-r border-white/[0.08] bg-background-secondary h-full shadow-2xl"
            >
              {renderNavContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="workspace-topbar sticky top-0 z-30 flex h-16 items-center justify-between gap-3 px-4 lg:px-7 backdrop-blur-xl no-print">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl p-2 text-muted-foreground hover:bg-white/[0.06]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Quick Search Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden sm:flex items-center gap-2.5 w-full max-w-sm rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/40 hover:bg-white/[0.05] transition-all"
            >
              <Search className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="flex-1 text-left">Search tasks, workouts, pages...</span>
              <kbd className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-mono">
                Ctrl K
              </kbd>
            </button>

            {isDemoMode && (
              <Badge variant="warning" className="shrink-0">
                DEMO · Local
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2 relative">
            <Button
              variant="ghost"
              size="icon"
              className="sm:hidden"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </Button>

            {/* Notification Center */}
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {totalNotifications > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-zinc-400 ring-2 ring-background" />
                )}
              </Button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-white/[0.1] bg-[#171717]/95 p-3 shadow-2xl backdrop-blur-xl z-50"
                  >
                    <div className="flex items-center justify-between px-1 pb-2 border-b border-white/[0.06]">
                      <span className="text-xs font-semibold font-display">Notifications</span>
                      <Badge variant="muted">{totalNotifications}</Badge>
                    </div>
                    <div className="mt-2 max-h-72 overflow-y-auto space-y-2">
                      {pendingApprovals.map((a) => (
                        <button
                          key={a.id}
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('/approvals');
                          }}
                          className="w-full rounded-xl border border-amber-500/25 bg-amber-500/10 p-2.5 text-left text-xs hover:bg-amber-500/15 transition-colors"
                        >
                          <div className="font-semibold text-amber-200 truncate">{a.title}</div>
                          <div className="text-[10px] text-amber-300/80 mt-0.5">Pending AI Approval</div>
                        </button>
                      ))}
                      {activeReminders.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('/reminders');
                          }}
                          className="w-full rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5 text-left text-xs hover:bg-white/[0.06] transition-colors"
                        >
                          <div className="font-medium truncate">{r.title}</div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            {safeFormatDate(r.remind_at, 'MMM d, h:mm a')}
                          </div>
                        </button>
                      ))}
                      {totalNotifications === 0 && (
                        <p className="py-6 text-center text-xs text-muted-foreground">All caught up.</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {pendingApprovals.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/approvals')}
                className="hidden sm:inline-flex border-amber-500/35 text-amber-300 hover:bg-amber-500/10"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {pendingApprovals.length} Pending
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <div className="relative">
              <button type="button" className="workspace-avatar" aria-label="Profile menu" aria-expanded={profileOpen}
                onClick={() => { setProfileOpen(v => !v); setNotifOpen(false); }}>
                {(data.preferences.full_name || 'U').slice(0, 1).toUpperCase()}
              </button>
              {profileOpen && <div className="workspace-profile-menu">
                <strong>{data.preferences.full_name}</strong>
                <button onClick={() => { setProfileOpen(false); navigate('/settings'); }}>Settings</button>
                <button onClick={async () => { setProfileOpen(false); await signOut(); navigate('/auth'); }}>Sign out</button>
              </div>}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Global Command Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setSearchOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -8 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-lg rounded-2xl border border-white/[0.12] bg-[#171717]/95 p-3 shadow-2xl backdrop-blur-xl"
            >
              <div className="flex items-center gap-2 border-b border-white/[0.08] pb-2.5 px-1">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Jump to page or search tasks, workouts, notes..."
                  className="border-0 bg-transparent focus-visible:ring-0 h-8 px-1"
                />
                <button
                  onClick={() => setSearchOpen(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 max-h-80 overflow-y-auto space-y-3 p-1">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2 mb-1">
                    Pages
                  </div>
                  {searchResults.pages.map((p) => {
                    const Icon = p.icon;
                    return (
                      <button
                        key={p.to}
                        onClick={() => {
                          navigate(p.to);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs hover:bg-white/[0.06] transition-colors"
                      >
                        <Icon className="h-3.5 w-3.5 text-primary" />
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>
                {searchResults.tasks.length > 0 && (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2 mb-1">
                      Tasks
                    </div>
                    {searchResults.tasks.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          navigate('/tasks');
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs hover:bg-white/[0.06]"
                      >
                        <span className="truncate">{t.title}</span>
                        <Badge variant="muted">{t.status}</Badge>
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.workouts.length > 0 && (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2 mb-1">
                      Workouts
                    </div>
                    {searchResults.workouts.map((w) => (
                      <button
                        key={w.id}
                        onClick={() => {
                          navigate('/workout-history');
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs hover:bg-white/[0.06]"
                      >
                        <span className="truncate">{w.title}</span>
                        <Badge variant="accent">{w.category}</Badge>
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.notes.length > 0 && (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2 mb-1">
                      Notes
                    </div>
                    {searchResults.notes.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          navigate('/notes');
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-white/[0.06]"
                      >
                        <FileText className="h-3.5 w-3.5 text-zinc-400" />
                        <span className="truncate">{n.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
