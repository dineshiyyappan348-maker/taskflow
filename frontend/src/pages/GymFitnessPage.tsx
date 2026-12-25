import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  HeartPulse,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useData } from '@/context/DataContext';
import {
  computeMonthlyReport,
  getWeeklyWorkoutStats,
  getWorkoutStreak,
} from '@/lib/analytics';
import { currentMonthISO, formatMinutes, todayISO, uid } from '@/lib/utils';
import { WORKOUT_CATEGORIES, type WorkoutCategory, type WorkoutExercise } from '@/types';
import { CircularProgress, PageHeader, StatCard } from '@/components/shared/SharedUI';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Progress, Select, Textarea } from '@/components/ui/inputs';
import { Modal } from '@/components/ui/modal';

const CHECKLIST_KEYS = [
  { key: 'gym', label: 'Gym attendance' },
  { key: 'workout', label: 'Complete planned workout' },
  { key: 'stretch', label: 'Stretching & mobility' },
  { key: 'recovery', label: 'Recovery activity / rest respect' },
  { key: 'goal', label: 'Complete personal fitness goal' },
];

export function GymFitnessPage() {
  const { data, addWorkout, toggleHabitLog, addFitnessGoal, deleteFitnessGoal } = useData();
  const today = todayISO();
  const month = currentMonthISO();
  const [modalOpen, setModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: 'Strength Session',
    workout_date: today,
    category: 'Strength Training' as WorkoutCategory,
    duration_minutes: 45,
    gym_attended: true,
    is_rest_day: false,
    notes: '',
    exerciseName: '',
    sets: 3,
    reps: 10,
    weight_kg: 40,
  });
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
  const [goalForm, setGoalForm] = useState({ title: '', target_value: 4, unit: 'sessions' });

  const todayWorkout = data.workouts.find((w) => w.workout_date.slice(0, 10) === today);
  const weekly = useMemo(() => getWeeklyWorkoutStats(data.workouts), [data.workouts]);
  const monthly = useMemo(
    () => computeMonthlyReport(month, data.workouts, data.habits, data.habitLogs, data.tasks),
    [month, data.workouts, data.habits, data.habitLogs, data.tasks]
  );
  const streak = useMemo(() => getWorkoutStreak(data.workouts), [data.workouts]);
  const totalSessions = data.workouts.filter((w) => w.status === 'completed' && !w.is_rest_day).length;
  const totalDuration = data.workouts
    .filter((w) => w.status === 'completed' && !w.is_rest_day)
    .reduce((s, w) => s + (w.duration_minutes || 0), 0);

  const checklistHabits = data.habits.filter((h) => !h.is_archived && h.is_checklist_item);
  const activeHabits = data.habits.filter((h) => !h.is_archived);
  const todayHabitsDone = activeHabits.filter((h) =>
    data.habitLogs.some((l) => l.habit_id === h.id && l.log_date.slice(0, 10) === today && l.completed)
  ).length;
  const habitPct = activeHabits.length ? Math.round((todayHabitsDone / activeHabits.length) * 100) : 0;

  const weeklyGoalPct = Math.min(
    100,
    Math.round((weekly.sessions / Math.max(1, data.preferences.weekly_workout_goal)) * 100)
  );

  // Quick local state for optional daily fitness checklist (persists per day via localStorage)
  const checklistStorageKey = `taskflow_gym_checklist_${today}`;
  const [localChecks, setLocalChecks] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(checklistStorageKey) ?? '{}');
    } catch {
      return {};
    }
  });
  const toggleLocalCheck = (key: string) => {
    setLocalChecks((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem(checklistStorageKey, JSON.stringify(next));
      return next;
    });
  };

  const addExerciseToDraft = () => {
    if (!form.exerciseName.trim()) return;
    setExercises((prev) => [
      ...prev,
      {
        id: uid(),
        name: form.exerciseName.trim(),
        sets: Array.from({ length: Math.max(1, form.sets) }, (_, i) => ({
          set_number: i + 1,
          reps: form.reps,
          weight_kg: form.weight_kg,
          completed: true,
        })),
      },
    ]);
    setForm({ ...form, exerciseName: '' });
  };

  const handleSaveWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    await addWorkout({
      title: form.is_rest_day ? 'Rest & Recovery Day' : form.title || `${form.category} Session`,
      workout_date: form.workout_date,
      category: form.is_rest_day ? 'Recovery' : form.category,
      duration_minutes: form.is_rest_day ? 0 : form.duration_minutes,
      gym_attended: form.is_rest_day ? false : form.gym_attended,
      is_rest_day: form.is_rest_day,
      status: form.is_rest_day ? 'rest' : 'completed',
      notes: form.notes,
      exercises: form.is_rest_day ? [] : exercises,
    });
    setExercises([]);
    setForm({ ...form, title: 'Strength Session', notes: '', is_rest_day: false });
    setModalOpen(false);
  };

  const handleQuickRestDay = async () => {
    await addWorkout({
      title: 'Scheduled Rest & Recovery',
      workout_date: today,
      category: 'Recovery',
      duration_minutes: 0,
      gym_attended: false,
      is_rest_day: true,
      status: 'rest',
      notes: 'Intentionally prioritized rest and recovery.',
      exercises: [],
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gym & Fitness"
        description="Track gym attendance, workout sessions, exercises, rest days, and weekly consistency."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleQuickRestDay}>
              <HeartPulse className="h-4 w-4 text-emerald-400" /> Log Rest Day
            </Button>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> Log Workout
            </Button>
          </>
        }
      />

      <section className="fitness-banner">
        <div className="fitness-banner-copy">
          <div className="experience-eyebrow"><HeartPulse size={15} /> WEEKLY FITNESS</div>
          <h2>Your training overview</h2>
          <p>{weekly.sessions} of {data.preferences.weekly_workout_goal} planned weekly sessions recorded.</p>
          <Progress value={weeklyGoalPct} className="mt-3 max-w-xs" />
          <Link to="/workout-planner" className="fitness-planner-link">Open workout planner →</Link>
        </div>
        <img src="/fitness-visual.svg" alt="" className="fitness-illustration" />
      </section>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Current Streak" value={`${streak}d`} sublabel="Consecutive active days" icon={Flame} accent="amber" />
        <StatCard label="Weekly Frequency" value={`${weekly.sessions} / ${data.preferences.weekly_workout_goal}`} sublabel={`${formatMinutes(weekly.totalMinutes)} this week`} icon={Target} accent="cyan" />
        <StatCard label="Total Sessions" value={totalSessions} sublabel="All recorded workouts" icon={Dumbbell} accent="primary" />
        <StatCard label="Total Duration" value={formatMinutes(totalDuration)} sublabel={`Avg ${monthly.summary.avgDurationMinutes}m / mo`} icon={Clock} accent="emerald" />
      </div>

      {/* Circular Rings + Today's Check-in */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold font-display">Today's Status</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {todayWorkout
                ? todayWorkout.is_rest_day
                  ? 'Intentional recovery day logged.'
                  : `${todayWorkout.title} · ${todayWorkout.duration_minutes} min`
                : 'No workout logged yet today — rest days are always welcome.'}
            </p>
          </div>
          <div className="flex items-center justify-around py-5">
            <CircularProgress value={weeklyGoalPct} size={102} strokeWidth={9} color="#939393" sublabel="wk goal" />
            <CircularProgress value={habitPct} size={102} strokeWidth={9} color="#10B981" sublabel="habits" />
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Monthly active days: <strong className="text-foreground">{monthly.summary.activeDays}</strong></span>
            <span>Rest days: <strong className="text-foreground">{monthly.summary.restDays}</strong></span>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-semibold font-display">Today's Fitness Checklist</h2>
          <p className="text-xs text-muted-foreground mt-0.5 mb-3">Optional — rest and recovery days are supported.</p>
          <div className="space-y-2">
            {CHECKLIST_KEYS.map((item) => {
              const checked = Boolean(localChecks[item.key]);
              return (
                <button
                  key={item.key}
                  onClick={() => toggleLocalCheck(item.key)}
                  className="flex w-full items-center gap-2.5 rounded-lg border border-border/60 bg-background-secondary/50 px-3 py-2 text-left text-xs hover:border-zinc-500/40 transition-colors"
                >
                  <CheckCircle2 className={`h-4 w-4 shrink-0 ${checked ? 'text-emerald-400' : 'text-muted-foreground'}`} />
                  <span className={checked ? 'line-through text-muted-foreground' : 'font-medium'}>{item.label}</span>
                </button>
              );
            })}
            {checklistHabits.map((h) => {
              const done = data.habitLogs.some(
                (l) => l.habit_id === h.id && l.log_date.slice(0, 10) === today && l.completed
              );
              return (
                <button
                  key={h.id}
                  onClick={() => toggleHabitLog(h.id, today, !done)}
                  className="flex w-full items-center justify-between rounded-lg border border-border/60 bg-background-secondary/50 px-3 py-2 text-left text-xs hover:border-primary/40 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${done ? 'text-zinc-400' : 'text-muted-foreground'}`} />
                    <span className={done ? 'line-through text-muted-foreground' : 'font-medium'}>{h.name}</span>
                  </span>
                  <Badge variant="muted">Custom</Badge>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-semibold font-display">Fitness Goals</h2>
              <p className="text-xs text-muted-foreground">Personal targets</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setGoalModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
          <div className="space-y-3 flex-1">
            {data.fitnessGoals.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">No fitness goals set yet.</p>
            ) : (
              data.fitnessGoals.map((g) => {
                const current =
                  g.metric === 'sessions_per_week'
                    ? weekly.sessions
                    : g.metric === 'minutes_per_week'
                    ? weekly.totalMinutes
                    : g.metric === 'streak_days'
                    ? streak
                    : todayHabitsDone;
                const pct = Math.min(100, Math.round((current / Math.max(1, g.target_value)) * 100));
                return (
                  <div key={g.id} className="rounded-lg border border-border/60 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{g.title}</span>
                      <button onClick={() => deleteFitnessGoal(g.id)} className="text-muted-foreground hover:text-red-400">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <Progress value={pct} indicatorClassName="bg-zinc-500" />
                    <div className="text-[10px] text-muted-foreground flex justify-between">
                      <span>{current} / {g.target_value} {g.unit}</span>
                      <span>{pct}%</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>

      {/* Weekly Activity Overview Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Weekly Activity Overview</CardTitle>
          <CardDescription>Minutes trained each day (Monday – Sunday)</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekly.daily}>
              <defs>
                <linearGradient id="gymWkGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#afafaf" />
                  <stop offset="100%" stopColor="#717171" stopOpacity={0.85} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="day" stroke="#a2a2a2" fontSize={12} axisLine={false} tickLine={false} />
              <YAxis stroke="#a2a2a2" fontSize={12} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(113, 113, 113,0.08)' }}
                contentStyle={{
                  backgroundColor: '#171717',
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: 12,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="minutes" name="Minutes" fill="url(#gymWkGrad)" radius={[8, 8, 2, 2]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Log Workout Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Workout Session" className="max-w-xl">
        <form onSubmit={handleSaveWorkout} className="space-y-4">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.is_rest_day}
                onChange={(e) => setForm({ ...form, is_rest_day: e.target.checked })}
              />
              Mark as Rest / Recovery Day
            </label>
            {!form.is_rest_day && (
              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={form.gym_attended}
                  onChange={(e) => setForm({ ...form, gym_attended: e.target.checked })}
                />
                Gym Attended
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Workout Title</Label>
              <Input value={form.title} disabled={form.is_rest_day} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={form.workout_date} onChange={(e) => setForm({ ...form, workout_date: e.target.value })} />
            </div>
            {!form.is_rest_day && (
              <>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as WorkoutCategory })}>
                    {WORKOUT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Duration (minutes)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={600}
                    value={form.duration_minutes}
                    onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                  />
                </div>
              </>
            )}
          </div>

          {!form.is_rest_day && (
            <div className="rounded-lg border border-border/70 p-3 space-y-2.5 bg-background-secondary/40">
              <div className="text-xs font-semibold">Exercises (optional sets & reps)</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <Input
                  placeholder="Exercise name"
                  value={form.exerciseName}
                  onChange={(e) => setForm({ ...form, exerciseName: e.target.value })}
                  className="col-span-2"
                />
                <Input
                  type="number"
                  min={1}
                  placeholder="Sets"
                  value={form.sets}
                  onChange={(e) => setForm({ ...form, sets: Number(e.target.value) })}
                />
                <Input
                  type="number"
                  min={1}
                  placeholder="Reps"
                  value={form.reps}
                  onChange={(e) => setForm({ ...form, reps: Number(e.target.value) })}
                />
                <Button type="button" variant="outline" size="sm" onClick={addExerciseToDraft}>
                  Add
                </Button>
              </div>
              {exercises.length > 0 && (
                <div className="space-y-1">
                  {exercises.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between text-xs bg-card rounded px-2.5 py-1.5">
                      <span>{ex.name} · {ex.sets.length}×{ex.sets[0]?.reps ?? 0}</span>
                      <button type="button" onClick={() => setExercises((prev) => prev.filter((x) => x.id !== ex.id))} className="text-muted-foreground hover:text-red-400">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="How did energy, form, or recovery feel?" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Entry</Button>
          </div>
        </form>
      </Modal>

      <Modal open={goalModalOpen} onClose={() => setGoalModalOpen(false)} title="Add Fitness Goal">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!goalForm.title.trim()) return;
            await addFitnessGoal({
              title: goalForm.title,
              metric: 'sessions_per_week',
              target_value: goalForm.target_value,
              unit: goalForm.unit,
              status: 'active',
            });
            setGoalForm({ title: '', target_value: 4, unit: 'sessions' });
            setGoalModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label>Goal Title</Label>
            <Input required value={goalForm.title} onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })} placeholder="e.g., 4 gym sessions every week" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Target</Label>
              <Input type="number" min={1} value={goalForm.target_value} onChange={(e) => setGoalForm({ ...goalForm, target_value: Number(e.target.value) })} />
            </div>
            <div className="space-y-1.5">
              <Label>Unit</Label>
              <Input value={goalForm.unit} onChange={(e) => setGoalForm({ ...goalForm, unit: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setGoalModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Goal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
