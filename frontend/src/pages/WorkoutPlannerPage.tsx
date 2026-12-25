import React, { useState } from 'react';
import { CheckCircle2, HeartPulse, Pencil, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useData } from '@/context/DataContext';
import { todayISO } from '@/lib/utils';
import { WORKOUT_CATEGORIES, type WorkoutCategory, type WorkoutPlanItem } from '@/types';
import { PageHeader } from '@/components/shared/SharedUI';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select, Textarea } from '@/components/ui/inputs';
import { Modal } from '@/components/ui/modal';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function WorkoutPlannerPage() {
  const { data, updateWorkoutPlanItem, addWorkout } = useData();
  const [editing, setEditing] = useState<WorkoutPlanItem | null>(null);
  const [exercisesText, setExercisesText] = useState('');

  const openEdit = (item: WorkoutPlanItem) => {
    setEditing({ ...item });
    setExercisesText(item.exercises.join('\n'));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await updateWorkoutPlanItem(editing.id, {
      title: editing.title,
      category: editing.category,
      target_duration_minutes: editing.is_recovery_day ? 0 : editing.target_duration_minutes,
      is_recovery_day: editing.is_recovery_day,
      notes: editing.notes,
      exercises: exercisesText.split('\n').map((l) => l.trim()).filter(Boolean),
    });
    setEditing(null);
  };

  const handleMarkCompleted = async (item: WorkoutPlanItem) => {
    await addWorkout({
      title: item.title,
      workout_date: todayISO(),
      category: item.is_recovery_day ? 'Recovery' : item.category,
      duration_minutes: item.is_recovery_day ? 0 : item.target_duration_minutes,
      gym_attended: !item.is_recovery_day,
      is_rest_day: item.is_recovery_day,
      status: item.is_recovery_day ? 'rest' : 'completed',
      notes: item.notes || `Completed from weekly plan (${DAY_NAMES[item.day_of_week]}).`,
      exercises: [],
    });
  };

  const handleSuggestBalanced = () => {
    toast.info(
      `Balanced tip (${data.preferences.fitness_experience}): Aim for 3–5 manageable sessions with 2 recovery days per week and gradual progression. Never train through sharp pain.`
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Weekly Workout Planner"
        description="Plan Monday–Sunday workouts and intentional recovery days. Suggestions stay general, balanced, and non-medical."
        actions={
          <Button variant="outline" size="sm" onClick={handleSuggestBalanced}>
            <Sparkles className="h-4 w-4 text-primary" /> Balanced Planning Tip
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {data.workoutPlan.map((item) => (
          <Card
            key={item.id}
            className={`p-4 flex flex-col gap-3 ${item.is_recovery_day ? 'border-emerald-500/25 bg-emerald-500/5' : ''}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {DAY_NAMES[item.day_of_week]}
                </div>
                <h3 className="text-sm font-bold font-display mt-0.5">{item.title}</h3>
              </div>
              <button onClick={() => openEdit(item)} className="p-1 text-muted-foreground hover:text-foreground" aria-label="Edit day">
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={item.is_recovery_day ? 'success' : 'accent'}>
                {item.is_recovery_day && <HeartPulse className="h-3 w-3" />}
                {item.category}
              </Badge>
              {!item.is_recovery_day && <Badge variant="muted">{item.target_duration_minutes}m</Badge>}
            </div>
            {item.exercises.length > 0 && (
              <ul className="space-y-1 text-xs text-muted-foreground list-disc pl-4">
                {item.exercises.map((ex, i) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            )}
            {item.notes && <p className="text-[11px] text-muted-foreground italic">{item.notes}</p>}
            <Button
              size="sm"
              variant={item.is_recovery_day ? 'outline' : 'secondary'}
              className="mt-auto w-full"
              onClick={() => handleMarkCompleted(item)}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {item.is_recovery_day ? 'Log Recovery Today' : 'Log Completed Today'}
            </Button>
          </Card>
        ))}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing ? `Edit ${DAY_NAMES[editing.day_of_week]}` : ''}>
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={editing.is_recovery_day}
                onChange={(e) => setEditing({ ...editing, is_recovery_day: e.target.checked })}
              />
              Recovery / Rest Day
            </label>
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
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
                <Input
                  type="number"
                  min={0}
                  disabled={editing.is_recovery_day}
                  value={editing.target_duration_minutes}
                  onChange={(e) => setEditing({ ...editing, target_duration_minutes: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Exercises (one per line)</Label>
              <Textarea rows={4} value={exercisesText} onChange={(e) => setExercisesText(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Input value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit">Save Plan</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
