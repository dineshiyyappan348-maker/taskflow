import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, subDays, isToday, parseISO } from 'date-fns';
import {
  Activity,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  CheckSquare,
  Clock,
  Dumbbell,
  Flame,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '@/context/DataContext';
import { getWeeklyWorkoutStats, getWorkoutStreak, computeClientMLAnalysis } from '@/lib/analytics';
import { formatMinutes, safeFormatDate, todayISO } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/inputs';
import { CircularProgress, StatCard } from '@/components/shared/SharedUI';
import {
  AnimatedCounter,
  MagneticButton,
  SpotlightCard,
  StaggerGroup,
  StaggerItem,
  TiltCard3D,
} from '@/components/motion/MotionPrimitives';

const TOOLTIP_STYLE = {
  backgroundColor: '#171717',
  borderColor: 'rgba(255,255,255,0.1)',
  borderRadius: 12,
  fontSize: 12,
  boxShadow: '0 12px 32px -12px rgba(0,0,0,0.75)',
};

export function DashboardPage() {
  const { data, updateTask, toggleHabitLog } = useData();
  const navigate = useNavigate();
  const today = todayISO();
  const now = new Date();

  const greeting =
    now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';

  const stats = useMemo(() => {
    const totalTasks = data.tasks.length;
    const completedTasks = data.tasks.filter((t) => t.status === 'done').length;
    const pendingTasks = totalTasks - completedTasks;
    const todayTasks = data.tasks.filter((t) => t.due_date === today || (t.status !== 'done' && !t.due_date));
    const upcomingDeadlines = data.tasks
      .filter((t) => t.status !== 'done' && t.due_date && t.due_date >= today)
      .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''))
      .slice(0, 4);

    const todayWorkout = data.workouts.find((w) => w.workout_date.slice(0, 10) === today);
    const activeHabits = data.habits.filter((h) => !h.is_archived);
    const todayHabitsDone = activeHabits.filter((h) =>
      data.habitLogs.some((l) => l.habit_id === h.id && l.log_date.slice(0, 10) === today && l.completed)
    ).length;
    const habitPct = activeHabits.length ? Math.round((todayHabitsDone / activeHabits.length) * 100) : 0;

    const weeklyFitness = getWeeklyWorkoutStats(data.workouts);
    const workoutStreak = getWorkoutStreak(data.workouts);
    const productivityScore = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const weeklyProductivity = Array.from({ length: 7 }, (_, i) => {
      const d = subDays(now, 6 - i);
      const key = format(d, 'yyyy-MM-dd');
      const doneCount = data.tasks.filter(
        (t) => t.status === 'done' && (t.completed_at ?? t.due_date ?? '').slice(0, 10) === key
      ).length;
      return { day: format(d, 'EEE'), completed: doneCount };
    });

    const ml = computeClientMLAnalysis(data.tasks, data.workouts, data.habits, data.habitLogs);
    const upcomingReminders = data.reminders
      .filter((r) => !r.is_completed && r.is_active)
      .sort((a, b) => a.remind_at.localeCompare(b.remind_at))
      .slice(0, 4);

    const pendingApprovals = data.approvals.filter((a) => a.status === 'pending').length;

    return {
      totalTasks,
      completedTasks,
      pendingTasks,
      todayTasks,
      upcomingDeadlines,
      todayWorkout,
      activeHabits,
      todayHabitsDone,
      habitPct,
      weeklyFitness,
      workoutStreak,
      productivityScore,
      weeklyProductivity,
      suggestions: ml.insights.slice(0, 3),
      upcomingReminders,
      pendingApprovals,
    };
  }, [data, today]);

  const weeklyGoalPct = Math.min(
    100,
    Math.round((stats.weeklyFitness.sessions / Math.max(1, data.preferences.weekly_workout_goal)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Hero Greeting */}
      <div className="dashboard-welcome flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {format(now, 'EEEE, MMMM d, yyyy · h:mm a')}
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold font-display tracking-tight">
            {greeting}, <span className="text-gradient-ai">{data.preferences.full_name}</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live productivity, fitness momentum, and AI suggestions from your stored records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <MagneticButton>
            <Button variant="outline" size="sm" onClick={() => navigate('/fitness')}>
              <Dumbbell className="h-3.5 w-3.5 text-zinc-400" />
              Check in Gym
            </Button>
          </MagneticButton>
          <MagneticButton>
            <Button size="sm" onClick={() => navigate('/planner')}>
              <Sparkles className="h-3.5 w-3.5" />
              AI Daily Plan
            </Button>
          </MagneticButton>
        </div>
      </div>

      {/* Dual 3D Tilt Overview Cards */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <TiltCard3D maxTilt={3.5}>
          <SpotlightCard className="p-5 sm:p-6 bg-gradient-to-br from-[#171717] via-[#171717] to-zinc-950/35" spotlightColor="rgba(113, 113, 113, 0.2)">
            <div className="flex items-center justify-between mb-5">
              <div>
                <Badge variant="default">Productivity Overview</Badge>
                <h2 className="mt-2.5 text-xl font-bold font-display">Tasks & Execution</h2>
              </div>
              <CircularProgress value={stats.productivityScore} size={82} strokeWidth={7} color="#717171" sublabel="done" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                <div className="text-[11px] text-muted-foreground">Total Tasks</div>
                <div className="text-2xl font-bold font-display mt-1 tabular-nums">
                  <AnimatedCounter value={stats.totalTasks} />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                <div className="text-[11px] text-muted-foreground">Completed</div>
                <div className="text-2xl font-bold font-display text-emerald-400 mt-1 tabular-nums">
                  <AnimatedCounter value={stats.completedTasks} />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                <div className="text-[11px] text-muted-foreground">Pending</div>
                <div className="text-2xl font-bold font-display text-amber-400 mt-1 tabular-nums">
                  <AnimatedCounter value={stats.pendingTasks} />
                </div>
              </div>
            </div>
          </SpotlightCard>
        </TiltCard3D>

        <TiltCard3D maxTilt={3.5}>
          <SpotlightCard className="p-5 sm:p-6 bg-gradient-to-br from-[#171717] via-[#171717] to-zinc-950/35" spotlightColor="rgba(175, 175, 175, 0.18)">
            <div className="flex items-center justify-between mb-5">
              <div>
                <Badge variant="accent">Fitness Overview</Badge>
                <h2 className="mt-2.5 text-xl font-bold font-display">Gym & Daily Habits</h2>
              </div>
              <CircularProgress value={stats.habitPct} size={82} strokeWidth={7} color="#afafaf" sublabel="habits" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                <div className="text-[11px] text-muted-foreground">Today</div>
                <div className="text-sm font-semibold mt-1.5 truncate">
                  {stats.todayWorkout
                    ? stats.todayWorkout.is_rest_day
                      ? 'Rest Day'
                      : stats.todayWorkout.status === 'completed'
                      ? 'Completed'
                      : 'Planned'
                    : 'Not logged'}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                <div className="text-[11px] text-muted-foreground">Habits</div>
                <div className="text-xl font-bold font-display mt-1 tabular-nums">
                  {stats.todayHabitsDone}/{stats.activeHabits.length}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                <div className="text-[11px] text-muted-foreground">This Week</div>
                <div className="text-xl font-bold font-display text-zinc-400 mt-1 tabular-nums">
                  <AnimatedCounter value={stats.weeklyFitness.sessions} />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                <div className="text-[11px] text-muted-foreground">Duration</div>
                <div className="text-xl font-bold font-display text-emerald-400 mt-1">
                  {formatMinutes(stats.weeklyFitness.totalMinutes)}
                </div>
              </div>
            </div>
          </SpotlightCard>
        </TiltCard3D>
      </div>

      {/* Staggered KPI Row */}
      <StaggerGroup className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StaggerItem>
          <StatCard label="Workout Streak" value={`${stats.workoutStreak}d`} sublabel="Consecutive active days" icon={Flame} accent="amber" />
        </StaggerItem>
        <StaggerItem>
          <StatCard label="Weekly Goal" value={`${stats.weeklyFitness.sessions}/${data.preferences.weekly_workout_goal}`} sublabel={`${weeklyGoalPct}% completed`} icon={Target} accent="cyan" />
        </StaggerItem>
        <StaggerItem>
          <StatCard label="Today's Tasks" value={stats.todayTasks.length} sublabel={`${stats.todayTasks.filter((t) => t.status === 'done').length} completed`} icon={CheckSquare} accent="primary" />
        </StaggerItem>
        <StaggerItem>
          <StatCard label="Pending Approvals" value={stats.pendingApprovals} sublabel="Awaiting review" icon={ShieldCheck} accent="emerald" />
        </StaggerItem>
      </StaggerGroup>

      {/* Luminous Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Weekly Productivity</CardTitle>
              <CardDescription>Completed tasks over the last 7 days</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/tasks')}>
              Tasks <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.weeklyProductivity}>
                <defs>
                  <linearGradient id="dashProdGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#717171" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#717171" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="day" stroke="#a2a2a2" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} stroke="#a2a2a2" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Tasks Completed"
                  stroke="#999999"
                  strokeWidth={2.5}
                  fill="url(#dashProdGrad)"
                  dot={{ r: 3.5, fill: '#717171', strokeWidth: 0 }}
                  activeDot={{ r: 5.5, fill: '#afafaf' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Weekly Fitness Activity</CardTitle>
              <CardDescription>Workout minutes logged Mon–Sun</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/reports')}>
              Reports <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weeklyFitness.daily}>
                <defs>
                  <linearGradient id="dashFitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#afafaf" stopOpacity={1} />
                    <stop offset="100%" stopColor="#6f6f6f" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="day" stroke="#a2a2a2" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#a2a2a2" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(175, 175, 175,0.06)' }} />
                <Bar dataKey="minutes" name="Minutes" fill="url(#dashFitGrad)" radius={[8, 8, 2, 2]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Lower Detail Row */}
      <StaggerGroup className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <StaggerItem>
          <SpotlightCard className="p-5 h-full">
            <div className="flex items-center gap-2 font-display text-sm font-semibold mb-4">
              <Clock className="h-4 w-4 text-zinc-400" />
              Today's Tasks & Deadlines
            </div>
            <div className="space-y-2.5">
              {stats.upcomingDeadlines.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">No upcoming pending deadlines.</p>
              ) : (
                stats.upcomingDeadlines.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5 hover:border-primary/40 transition-colors"
                  >
                    <button
                      onClick={() => updateTask(t.id, { status: 'done' })}
                      className="h-4 w-4 shrink-0 rounded-md border border-zinc-400/60 hover:bg-zinc-500/25 transition-colors"
                      aria-label={`Complete ${t.title}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium">{t.title}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {t.due_date ? safeFormatDate(t.due_date, 'MMM d') : 'No date'} · {t.category}
                      </div>
                    </div>
                    <Badge variant={t.priority === 'urgent' || t.priority === 'high' ? 'danger' : 'muted'}>
                      {t.priority}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard className="p-5 h-full" spotlightColor="rgba(175, 175, 175, 0.14)">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 font-display text-sm font-semibold">
                <CheckCircle2 className="h-4 w-4 text-zinc-400" />
                Daily Habit Check-in
              </div>
              <span className="text-[11px] font-mono text-zinc-300">{stats.habitPct}%</span>
            </div>
            <Progress value={stats.habitPct} className="mb-4" indicatorClassName="bg-gradient-to-r from-zinc-400 to-emerald-400" />
            <div className="space-y-2">
              {stats.activeHabits.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">Add habits in Habit Tracker.</p>
              ) : (
                stats.activeHabits.slice(0, 5).map((h) => {
                  const done = data.habitLogs.some(
                    (l) => l.habit_id === h.id && l.log_date.slice(0, 10) === today && l.completed
                  );
                  return (
                    <button
                      key={h.id}
                      onClick={() => toggleHabitLog(h.id, today, !done)}
                      className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-left hover:border-zinc-400/40 transition-colors"
                    >
                      <span className="text-xs font-medium truncate">{h.name}</span>
                      <Badge variant={done ? 'success' : 'muted'}>{done ? 'Done' : 'Pending'}</Badge>
                    </button>
                  );
                })
              )}
            </div>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard className="p-5 h-full" spotlightColor="rgba(111, 111, 111, 0.16)">
            <div className="flex items-center gap-2 font-display text-sm font-semibold mb-4">
              <Sparkles className="h-4 w-4 text-amber-400" />
              AI Insights & Reminders
            </div>
            <div className="space-y-2.5">
              {stats.suggestions.map((s, idx) => (
                <div key={idx} className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5">
                  <div className="text-xs font-semibold text-foreground">{s.title}</div>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">{s.body}</p>
                </div>
              ))}
              {stats.upcomingReminders.slice(0, 2).map((r) => (
                <div key={r.id} className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
                  <Bell className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                  <span className="truncate flex-1">{r.title}</span>
                  <span className="text-[10px]">
                    {isToday(parseISO(r.remind_at)) ? safeFormatDate(r.remind_at, 'h:mm a') : safeFormatDate(r.remind_at, 'MMM d')}
                  </span>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </StaggerItem>
      </StaggerGroup>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-400" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.activityLogs.length === 0 ? (
            <p className="text-xs text-muted-foreground py-3">Activity appears here as you manage tasks and workouts.</p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {data.activityLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs hover:border-white/15 transition-colors"
                >
                  <span className="truncate">{log.description}</span>
                  <Badge variant="muted">{log.entity_type}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
export default DashboardPage;
