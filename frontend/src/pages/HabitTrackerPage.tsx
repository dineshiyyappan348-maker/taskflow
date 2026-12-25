import React, { useMemo, useState } from 'react';
import { format, subDays } from 'date-fns';
import { Check, CheckCircle2, Flame, Plus, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { getHabitStreak } from '@/lib/analytics';
import type { FitnessHabit } from '@/types';
import { EmptyState, PageHeader } from '@/components/shared/SharedUI';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Progress, Select } from '@/components/ui/inputs';
import { Modal } from '@/components/ui/modal';

const COLORS = ['#717171', '#939393', '#10B981', '#F59E0B', '#EC4899', '#7b7b7b'];

export function HabitTrackerPage() {
  const { data, addHabit, deleteHabit, toggleHabitLog } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'fitness' as FitnessHabit['category'],
    target_per_week: 5,
    reminder_time: '08:00',
    color: '#939393',
    is_checklist_item: false,
  });

  const last7Days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = subDays(new Date(), 6 - i);
        return { date: format(d, 'yyyy-MM-dd'), label: format(d, 'EEE'), dayNum: format(d, 'd') };
      }),
    []
  );

  // 28-day heatmap
  const last28Days = useMemo(() => {
    const activeCount = Math.max(1, data.habits.filter((h) => !h.is_archived).length);
    return Array.from({ length: 28 }, (_, i) => {
      const d = subDays(new Date(), 27 - i);
      const key = format(d, 'yyyy-MM-dd');
      const done = data.habitLogs.filter((l) => l.log_date.slice(0, 10) === key && l.completed).length;
      const ratio = done / activeCount;
      return { date: key, label: format(d, 'MMM d'), done, ratio };
    });
  }, [data.habits, data.habitLogs]);

  const activeHabits = data.habits.filter((h) => !h.is_archived);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await addHabit({ ...form, is_archived: false });
    setForm({ ...form, name: '', description: '' });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Habit Tracker"
        description="Build daily routines with 7-day trackers, streaks, progress bars, and a 28-day completion heatmap."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New Habit
          </Button>
        }
      />

      {activeHabits.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No habits yet"
          description="Add custom habits like morning exercise, hydration, reading, stretching, or coding practice."
          action={<Button size="sm" onClick={() => setModalOpen(true)}>Create Habit</Button>}
        />
      ) : (
        <div className="space-y-3">
          {activeHabits.map((h) => {
            const streak = getHabitStreak(h.id, data.habitLogs);
            const weekDone = last7Days.filter((d) =>
              data.habitLogs.some((l) => l.habit_id === h.id && l.log_date.slice(0, 10) === d.date && l.completed)
            ).length;
            const weekPct = Math.min(100, Math.round((weekDone / h.target_per_week) * 100));

            return (
              <Card key={h.id} className="p-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: h.color }} />
                      <h3 className="text-sm font-semibold">{h.name}</h3>
                      <Badge variant="muted">{h.category}</Badge>
                      <Badge variant="warning">
                        <Flame className="h-3 w-3" /> {streak}d streak
                      </Badge>
                    </div>
                    {h.description && <p className="text-xs text-muted-foreground">{h.description}</p>}
                    <div className="flex items-center gap-3 pt-1 max-w-sm">
                      <Progress value={weekPct} className="flex-1" />
                      <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                        {weekDone}/{h.target_per_week} wk ({weekPct}%)
                      </span>
                    </div>
                  </div>

                  {/* 7-day progress checkboxes */}
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    {last7Days.map((d) => {
                      const done = data.habitLogs.some(
                        (l) => l.habit_id === h.id && l.log_date.slice(0, 10) === d.date && l.completed
                      );
                      return (
                        <button
                          key={d.date}
                          onClick={() => toggleHabitLog(h.id, d.date, !done)}
                          className={`flex flex-col items-center justify-center h-12 w-10 rounded-lg border text-[10px] font-medium transition-all ${
                            done
                              ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                              : 'border-border/70 bg-background-secondary/50 text-muted-foreground hover:border-primary/40'
                          }`}
                          title={`${h.name} — ${d.date}`}
                        >
                          <span>{d.label}</span>
                          {done ? <Check className="h-3.5 w-3.5 mt-0.5" /> : <span className="mt-0.5">{d.dayNum}</span>}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => deleteHabit(h.id)}
                      className="ml-2 p-1.5 text-muted-foreground hover:text-red-400"
                      aria-label={`Delete ${h.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* 28-Day Completion Heatmap */}
      <Card>
        <CardHeader>
          <CardTitle>28-Day Consistency Heatmap</CardTitle>
          <CardDescription>Daily share of active habits completed across the past 4 weeks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2 max-w-md">
            {last28Days.map((day) => {
              const bg =
                day.ratio === 0
                  ? 'bg-secondary/60'
                  : day.ratio < 0.4
                  ? 'bg-zinc-500/25'
                  : day.ratio < 0.75
                  ? 'bg-zinc-500/55'
                  : 'bg-emerald-500/85';
              return (
                <div
                  key={day.date}
                  title={`${day.label}: ${day.done} completed`}
                  className={`aspect-square rounded-md border border-border/40 flex items-center justify-center text-[10px] font-medium ${bg}`}
                >
                  {day.done > 0 ? day.done : ''}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Custom Habit">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Habit Name</Label>
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Drinking water, Reading, Meditation" />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as FitnessHabit['category'] })}>
                <option value="fitness">Fitness</option>
                <option value="health">Health</option>
                <option value="learning">Learning</option>
                <option value="mindfulness">Mindfulness</option>
                <option value="productivity">Productivity</option>
                <option value="custom">Custom</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Weekly Target (days)</Label>
              <Input type="number" min={1} max={7} value={form.target_per_week} onChange={(e) => setForm({ ...form, target_per_week: Number(e.target.value) })} />
            </div>
            <div className="space-y-1.5">
              <Label>Reminder Time</Label>
              <Input type="time" value={form.reminder_time} onChange={(e) => setForm({ ...form, reminder_time: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Accent Color</Label>
              <div className="flex items-center gap-1.5 h-9">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm({ ...form, color: c })}
                    className={`h-6 w-6 rounded-full border-2 ${form.color === c ? 'border-white scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={form.is_checklist_item}
              onChange={(e) => setForm({ ...form, is_checklist_item: e.target.checked })}
            />
            Also show in Today's Fitness Checklist
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Habit</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
