import React, { useState } from 'react';
import { Bell, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { safeFormatDate, todayISO } from '@/lib/utils';
import type { Reminder } from '@/types';
import { PageHeader, EmptyState } from '@/components/shared/SharedUI';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select } from '@/components/ui/inputs';
import { Modal } from '@/components/ui/modal';

export function RemindersPage() {
  const { data, addReminder, updateReminder, deleteReminder } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    reminder_type: 'workout' as Reminder['reminder_type'],
    date: todayISO(),
    time: '18:00',
    recurrence: 'daily' as Reminder['recurrence'],
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await addReminder({
      title: form.title,
      description: form.description,
      reminder_type: form.reminder_type,
      remind_at: `${form.date}T${form.time}:00`,
      recurrence: form.recurrence,
      is_completed: false,
      is_active: true,
    });
    setForm({ ...form, title: '', description: '' });
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Reminders"
        description="Task, workout, habit, and calendar reminders in one unified notification list."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add Reminder
          </Button>
        }
      />

      {data.reminders.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No reminders scheduled"
          description="Set recurring reminders for workouts, hydration, or deadlines."
          action={<Button size="sm" onClick={() => setModalOpen(true)}>Create Reminder</Button>}
        />
      ) : (
        <div className="space-y-2.5">
          {data.reminders.map((r) => (
            <Card key={r.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <button
                  onClick={() => updateReminder(r.id, { is_completed: !r.is_completed })}
                  className="mt-0.5 text-muted-foreground hover:text-primary shrink-0"
                  aria-label="Toggle reminder"
                >
                  {r.is_completed ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <Circle className="h-4 w-4" />}
                </button>
                <div className="min-w-0">
                  <div className={`text-sm font-semibold ${r.is_completed ? 'line-through text-muted-foreground' : ''}`}>
                    {r.title}
                  </div>
                  {r.description && <p className="text-xs text-muted-foreground mt-0.5">{r.description}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Badge variant="default">{r.reminder_type}</Badge>
                    <Badge variant="muted">{safeFormatDate(r.remind_at, 'MMM d, h:mm a')}</Badge>
                    {r.recurrence !== 'none' && <Badge variant="accent">{r.recurrence}</Badge>}
                  </div>
                </div>
              </div>
              <button onClick={() => deleteReminder(r.id)} className="p-1.5 text-muted-foreground hover:text-red-400" aria-label="Delete reminder">
                <Trash2 className="h-4 w-4" />
              </button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Reminder">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Evening gym check-in" />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.reminder_type} onChange={(e) => setForm({ ...form, reminder_type: e.target.value as Reminder['reminder_type'] })}>
                <option value="task">Task</option>
                <option value="workout">Workout</option>
                <option value="habit">Habit</option>
                <option value="calendar">Calendar</option>
                <option value="custom">Custom</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Recurrence</Label>
              <Select value={form.recurrence} onChange={(e) => setForm({ ...form, recurrence: e.target.value as Reminder['recurrence'] })}>
                <option value="none">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option>
                <option value="weekly">Weekly</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Time</Label>
              <Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Reminder</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
