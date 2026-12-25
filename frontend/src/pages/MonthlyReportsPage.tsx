import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Clock,
  Download,
  Dumbbell,
  Flame,
  HeartPulse,
  Printer,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '@/context/DataContext';
import {
  computeMonthlyReport,
  computeYearlySeries,
  getAvailableMonths,
} from '@/lib/analytics';
import { exportMonthlyReportCSV, exportMonthlyReportPDF } from '@/lib/export';
import { currentMonthISO, formatMinutes } from '@/lib/utils';
import { EmptyState, PageHeader, StatCard } from '@/components/shared/SharedUI';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/inputs';

const CHART_COLORS = ['#717171', '#afafaf', '#10B981', '#6f6f6f', '#F59E0B', '#EC4899'];
const TOOLTIP_STYLE = {
  backgroundColor: '#171717',
  borderColor: 'rgba(255,255,255,0.1)',
  borderRadius: 12,
  fontSize: 12,
  boxShadow: '0 12px 32px -12px rgba(0,0,0,0.75)',
};

export function MonthlyReportsPage() {
  const { data } = useData();
  const availableMonths = useMemo(
    () => getAvailableMonths(data.workouts, data.habitLogs, data.tasks),
    [data.workouts, data.habitLogs, data.tasks]
  );
  const [selectedMonth, setSelectedMonth] = useState(currentMonthISO());
  const [granularity, setGranularity] = useState<'monthly' | 'weekly' | 'yearly'>('monthly');

  const report = useMemo(
    () => computeMonthlyReport(selectedMonth, data.workouts, data.habits, data.habitLogs, data.tasks),
    [selectedMonth, data.workouts, data.habits, data.habitLogs, data.tasks]
  );

  const selectedYear = Number(selectedMonth.slice(0, 4)) || new Date().getFullYear();
  const yearlySeries = useMemo(
    () => computeYearlySeries(selectedYear, data.workouts, data.habitLogs, data.tasks),
    [selectedYear, data.workouts, data.habitLogs, data.tasks]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monthly Reports"
        description="Real productivity & fitness analytics computed directly from stored records. Never fabricated."
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <div className="inline-flex rounded-lg border border-border p-0.5 bg-card">
              {(['weekly', 'monthly', 'yearly'] as const).map((g) => (
                <button
                  key={g}
                  onClick={() => setGranularity(g)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                    granularity === g ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            <Select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-36"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </Select>
            <Button variant="outline" size="sm" onClick={() => exportMonthlyReportCSV(report)}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={exportMonthlyReportPDF}>
              <Printer className="h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        }
      />

      {/* Summary Report Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total Sessions" value={report.summary.totalSessions} sublabel={`${report.summary.completionRate}% completion rate`} icon={Dumbbell} accent="primary" />
        <StatCard label="Total Duration" value={formatMinutes(report.summary.totalDurationMinutes)} sublabel={`Avg ${report.summary.avgDurationMinutes}m / session`} icon={Clock} accent="cyan" />
        <StatCard label="Active / Rest Days" value={`${report.summary.activeDays} / ${report.summary.restDays}`} sublabel={`Best streak: ${report.summary.bestStreakDays}d`} icon={HeartPulse} accent="emerald" />
        <StatCard label="Habit Completion" value={`${report.summary.habitCompletionRate}%`} sublabel={`Top: ${report.summary.topCategory ?? 'None yet'}`} icon={Award} accent="amber" />
      </div>

      {!report.hasData ? (
        <EmptyState
          icon={BarChart3}
          title={`No records logged for ${selectedMonth}`}
          description="Log workouts, habits, or completed tasks during this month to generate real charts and summaries."
        />
      ) : granularity === 'yearly' ? (
        <Card>
          <CardHeader>
            <CardTitle>Yearly Overview ({selectedYear})</CardTitle>
            <CardDescription>Monthly workout sessions, habits completed, and tasks finished</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Bar dataKey="sessions" name="Workout Sessions" fill="#717171" radius={[4, 4, 0, 0]} />
                <Bar dataKey="habits" name="Habits Completed" fill="#939393" radius={[4, 4, 0, 0]} />
                <Bar dataKey="tasks" name="Tasks Completed" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Chart 1: Monthly Workout Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                Chart 1 · Monthly Workout Activity
              </CardTitle>
              <CardDescription>
                {granularity === 'weekly' ? 'Workout sessions grouped by week' : `Workout sessions per day in ${selectedMonth}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={granularity === 'weekly' ? report.weeklySeries : report.dailySeries}>
                  <defs>
                    <linearGradient id="repWorkoutGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#999999" />
                      <stop offset="100%" stopColor="#6f6f6f" stopOpacity={0.8} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey={granularity === 'weekly' ? 'week' : 'day'} stroke="#a2a2a2" fontSize={11} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} stroke="#a2a2a2" fontSize={11} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(113, 113, 113,0.08)' }} />
                  <Bar
                    dataKey={granularity === 'weekly' ? 'sessions' : 'workouts'}
                    name="Workout Sessions"
                    fill="url(#repWorkoutGrad)"
                    radius={[6, 6, 2, 2]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Chart 2: Monthly Habit Completion */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-zinc-400" />
                Chart 2 · Monthly Habit Completion
              </CardTitle>
              <CardDescription>Completed habits logged per {granularity === 'weekly' ? 'week' : 'day'}</CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={granularity === 'weekly' ? report.weeklySeries : report.dailySeries}>
                  <defs>
                    <linearGradient id="repHabitGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#afafaf" />
                      <stop offset="100%" stopColor="#767676" stopOpacity={0.8} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey={granularity === 'weekly' ? 'week' : 'day'} stroke="#a2a2a2" fontSize={11} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} stroke="#a2a2a2" fontSize={11} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(175, 175, 175,0.07)' }} />
                  <Bar dataKey="habits" name="Habits Completed" fill="url(#repHabitGrad)" radius={[6, 6, 2, 2]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Chart 3: Weekly Activity Comparison */}
          <Card>
            <CardHeader>
              <CardTitle>Chart 3 · Weekly Activity Comparison</CardTitle>
              <CardDescription>Compare workout sessions across weeks of {selectedMonth}</CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.weeklySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                  <XAxis dataKey="week" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Bar dataKey="sessions" name="Sessions" fill="#10B981" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="tasks" name="Tasks Done" fill="#F59E0B" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Chart 4: Monthly Duration */}
          <Card>
            <CardHeader>
              <CardTitle>Chart 4 · Weekly Workout Duration</CardTitle>
              <CardDescription>Total minutes trained each week</CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.weeklySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                  <XAxis dataKey="week" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="duration" name="Duration (min)" fill="#717171" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Chart 5: Habit Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Chart 5 · Habit Performance</CardTitle>
              <CardDescription>Completion percentage across individual active habits</CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              {report.habitPerformance.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No habits tracked yet.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.habitPerformance} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                    <XAxis type="number" domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                    <YAxis type="category" dataKey="name" width={110} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="completionPct" name="Completion %" radius={[0, 5, 5, 0]}>
                      {report.habitPerformance.map((h, i) => (
                        <Cell key={h.habitId} fill={h.color || CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Chart 6: Productivity vs Fitness */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                Chart 6 · Productivity vs Fitness
              </CardTitle>
              <CardDescription>Daily completed tasks compared with completed workouts</CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                  <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Line type="monotone" dataKey="tasksCompleted" name="Tasks Completed" stroke="#717171" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="workouts" name="Workouts" stroke="#939393" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Category Distribution Donut */}
      {report.categoryBreakdown.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Workout Category Distribution</CardTitle>
            <CardDescription>Breakdown of completed sessions in {selectedMonth}</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={report.categoryBreakdown}
                    dataKey="sessions"
                    nameKey="category"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {report.categoryBreakdown.map((entry, idx) => (
                      <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {report.categoryBreakdown.map((item, idx) => (
                <div key={item.category} className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                    <span className="font-medium">{item.category}</span>
                  </div>
                  <Badge variant="muted">{item.sessions} session(s)</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
