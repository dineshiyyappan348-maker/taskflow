import React, { useMemo, useState } from 'react';
import { Calendar, History, List, Pencil, Search, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { formatMinutes, safeFormatDate } from '@/lib/utils';
import { WORKOUT_CATEGORIES, type WorkoutCategory, type WorkoutSession } from '@/types';
import { EmptyState, PageHeader } from '@/components/shared/SharedUI';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select, Textarea } from '@/components/ui/inputs';
import { Modal } from '@/components/ui/modal';

export function WorkoutHistoryPage() {
  const { data, updateWorkout, deleteWorkout } = useData();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [month, setMonth] = useState('all');
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [editing, setEditing] = useState<WorkoutSession | null>(null);

  const months = useMemo(
    () => Array.from(new Set(data.workouts.map((w) => w.workout_date.slice(0, 7)))).sort().reverse(),
    [data.workouts]
  );

  const filtered = useMemo(() => {
    return [...data.workouts]
      .filter((w) => {
        if (category !== 'all' && w.category !== category) return false;
        if (month !== 'all' && !w.workout_date.startsWith(month)) return false;
        if (search && !`${w.title} ${w.category} ${w.notes}`.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => b.workout_date.localeCompare(a.workout_date));
  }, [data.workouts, search, category, month]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await updateWorkout(editing.id, {
      title: editing.title,
      category: editing.category,
      duration_minutes: editing.duration_minutes,
      workout_date: editing.workout_date,
      notes: editing.notes,
      status: editing.status,
    });
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Workout History"
        description="Search, filter, edit, and review all logged workout and recovery sessions."
        actions={
          <div className="inline-flex rounded-lg border border-border p-0.5 bg-card">
            <button
              onClick={() => setView('list')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${view === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              onClick={() => setView('calendar')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${view === 'calendar' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
            >
              <Calendar className="h-3.5 w-3.5" /> Grid
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search workouts or notes..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All Categories</option>
          {WORKOUT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
        <Select value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="all">All Months</option>
          {months.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title="No matching workout records"
          description="Log a workout in Gym & Fitness or adjust your filters."
        />
      ) : view === 'list' ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="p-3">Date</th>
                <th className="p-3">Session</th>
                <th className="p-3">Category</th>
                <th className="p-3">Duration</th>
                <th className="p-3">Status</th>
                <th className="p-3">Notes</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((w) => (
                <tr key={w.id} className="border-b border-border/50 last:border-0 hover:bg-secondary/30">
                  <td className="p-3 text-xs whitespace-nowrap">{safeFormatDate(w.workout_date, 'MMM d, yyyy')}</td>
                  <td className="p-3 font-medium">
                    <div>{w.title}</div>
                    {w.exercises.length > 0 && (
                      <div className="text-[11px] text-muted-foreground">
                        {w.exercises.map((e) => e.name).join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="p-3"><Badge variant="muted">{w.category}</Badge></td>
                  <td className="p-3 text-xs">{w.is_rest_day ? '—' : formatMinutes(w.duration_minutes)}</td>
                  <td className="p-3">
                    <Badge variant={w.is_rest_day ? 'accent' : w.status === 'completed' ? 'success' : 'warning'}>
                      {w.status}
                    </Badge>
                  </td>
                  <td className="p-3 text-xs text-muted-foreground max-w-[220px] truncate">{w.notes || '—'}</td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <button onClick={() => setEditing({ ...w })} className="p-1 text-muted-foreground hover:text-foreground mr-1">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => deleteWorkout(w.id)} className="p-1 text-muted-foreground hover:text-red-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((w) => (
            <Card key={w.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] text-muted-foreground">{safeFormatDate(w.workout_date, 'EEE, MMM d, yyyy')}</div>
                  <h3 className="text-sm font-semibold">{w.title}</h3>
                </div>
                <Badge variant={w.is_rest_day ? 'accent' : 'success'}>{w.status}</Badge>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="muted">{w.category}</Badge>
                {!w.is_rest_day && <span>{formatMinutes(w.duration_minutes)}</span>}
              </div>
              {w.notes && <p className="text-xs text-muted-foreground line-clamp-2">{w.notes}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="ghost" size="sm" onClick={() => setEditing({ ...w })}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="sm" onClick={() => deleteWorkout(w.id)}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Workout Record">
        {editing && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input type="date" value={editing.workout_date} onChange={(e) => setEditing({ ...editing, workout_date: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value as WorkoutCategory })}>
                  {WORKOUT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Duration (min)</Label>
                <Input type="number" min={0} value={editing.duration_minutes} onChange={(e) => setEditing({ ...editing, duration_minutes: Number(e.target.value) })} />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as WorkoutSession['status'] })}>
                  <option value="completed">Completed</option>
                  <option value="planned">Planned</option>
                  <option value="skipped">Skipped</option>
                  <option value="rest">Rest</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
