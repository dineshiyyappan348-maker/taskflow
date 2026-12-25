import React, { useMemo, useState } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  isSameMonth,
  isSameDay,
  parseISO,
  addMonths,
  subMonths,
} from 'date-fns';
import { AlertTriangle, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { todayISO } from '@/lib/utils';
import type { CalendarEvent } from '@/types';
import { PageHeader } from '@/components/shared/SharedUI';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select, Textarea } from '@/components/ui/inputs';
import { Modal } from '@/components/ui/modal';

const EVENT_COLORS: Record<CalendarEvent['event_type'], string> = {
  college: '#717171',
  internship: '#939393',
  deep_work: '#6f6f6f',
  workout: '#10B981',
  meeting: '#F59E0B',
  personal: '#EC4899',
  deadline: '#EF4444',
  general: '#727272',
};

export function CalendarPage() {
  const { data, addEvent, deleteEvent } = useData();
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [cursor, setCursor] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    event_type: 'college' as CalendarEvent['event_type'],
    date: todayISO(),
    start: '10:00',
    end: '11:00',
    location: '',
  });

  // Conflict detection
  const conflictingIds = useMemo(() => {
    const conflicts = new Set<string>();
    const sorted = [...data.events].sort((a, b) => a.start_time.localeCompare(b.start_time));
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        if (sorted[j].start_time < sorted[i].end_time && sorted[j].end_time > sorted[i].start_time) {
          conflicts.add(sorted[i].id);
          conflicts.add(sorted[j].id);
        }
      }
    }
    return conflicts;
  }, [data.events]);

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
    const days: Date[] = [];
    let d = start;
    while (d <= end) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [cursor]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursor, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [cursor]);

  const selectedEvents = useMemo(
    () =>
      data.events
        .filter((e) => isSameDay(parseISO(e.start_time), selectedDate))
        .sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [data.events, selectedDate]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await addEvent({
      title: form.title,
      description: form.description,
      event_type: form.event_type,
      start_time: `${form.date}T${form.start}:00`,
      end_time: `${form.date}T${form.end}:00`,
      location: form.location,
      color: EVENT_COLORS[form.event_type],
    });
    setModalOpen(false);
    setForm({ ...form, title: '', description: '', location: '' });
  };

  return (
    <div>
      <PageHeader
        title="Smart Calendar"
        description="Coordinate college classes, internship standups, workouts, and conflict checks."
        actions={
          <>
            <div className="inline-flex rounded-lg border border-border p-0.5 bg-card">
              {(['month', 'week', 'day'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                    view === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> Add Event
            </Button>
          </>
        }
      />

      {conflictingIds.size > 0 && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Schedule conflict detected across {conflictingIds.size} overlapping event(s). Review highlighted items below.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="p-4 xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold font-display">{format(cursor, 'MMMM yyyy')}</h2>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => setCursor(subMonths(cursor, 1))}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => { setCursor(new Date()); setSelectedDate(new Date()); }}>
                Today
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setCursor(addMonths(cursor, 1))}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {view === 'month' && (
            <>
              <div className="grid grid-cols-7 gap-1 mb-1 text-center text-[11px] font-medium text-muted-foreground">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d} className="py-1">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthDays.map((day) => {
                  const dayEvents = data.events.filter((e) => isSameDay(parseISO(e.start_time), day));
                  const isSel = isSameDay(day, selectedDate);
                  return (
                    <button
                      key={day.toISOString()}
                      onClick={() => setSelectedDate(day)}
                      className={`min-h-[76px] rounded-lg border p-1.5 text-left transition-colors ${
                        isSel
                          ? 'border-primary bg-primary/10'
                          : 'border-border/50 hover:border-border bg-background/40'
                      } ${!isSameMonth(day, cursor) ? 'opacity-40' : ''}`}
                    >
                      <div className={`text-[11px] font-semibold ${isSameDay(day, new Date()) ? 'text-primary' : ''}`}>
                        {format(day, 'd')}
                      </div>
                      <div className="mt-1 space-y-0.5">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <div
                            key={ev.id}
                            className="truncate rounded px-1 py-0.5 text-[9px] font-medium text-white"
                            style={{ backgroundColor: ev.color || '#717171' }}
                          >
                            {ev.title}
                          </div>
                        ))}
                        {dayEvents.length > 2 && (
                          <div className="text-[9px] text-muted-foreground">+{dayEvents.length - 2} more</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {view === 'week' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
              {weekDays.map((day) => {
                const evs = data.events.filter((e) => isSameDay(parseISO(e.start_time), day));
                return (
                  <div key={day.toISOString()} className="rounded-lg border border-border/60 p-2 min-h-[180px]">
                    <div className="text-xs font-semibold mb-2">{format(day, 'EEE d')}</div>
                    <div className="space-y-1.5">
                      {evs.map((ev) => (
                        <div key={ev.id} className="rounded p-1.5 text-[10px] text-white" style={{ backgroundColor: ev.color }}>
                          <div className="font-semibold truncate">{ev.title}</div>
                          <div>{format(parseISO(ev.start_time), 'h:mm a')}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {view === 'day' && (
            <div className="space-y-2">
              <div className="text-sm font-semibold">{format(selectedDate, 'EEEE, MMMM d, yyyy')}</div>
              {selectedEvents.length === 0 ? (
                <p className="text-xs text-muted-foreground py-8 text-center">No events scheduled for this day.</p>
              ) : (
                selectedEvents.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between rounded-lg border border-border p-3" style={{ borderLeftColor: ev.color, borderLeftWidth: 4 }}>
                    <div>
                      <div className="text-sm font-semibold">{ev.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {format(parseISO(ev.start_time), 'h:mm a')} – {format(parseISO(ev.end_time), 'h:mm a')}
                        {ev.location ? ` · ${ev.location}` : ''}
                      </div>
                    </div>
                    <button onClick={() => deleteEvent(ev.id)} className="p-1.5 text-muted-foreground hover:text-red-400">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold font-display mb-1">{format(selectedDate, 'EEEE, MMM d')}</h3>
          <p className="text-xs text-muted-foreground mb-4">{selectedEvents.length} event(s) scheduled</p>
          <div className="space-y-2.5">
            {selectedEvents.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">Free day! Click Add Event to schedule a block.</p>
            ) : (
              selectedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className={`rounded-lg border p-3 ${conflictingIds.has(ev.id) ? 'border-amber-500/60 bg-amber-500/5' : 'border-border/70 bg-background-secondary/40'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: ev.color }} />
                        <span className="text-xs font-semibold truncate">{ev.title}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {format(parseISO(ev.start_time), 'h:mm a')} – {format(parseISO(ev.end_time), 'h:mm a')}
                      </p>
                      {ev.location && <p className="text-[10px] text-muted-foreground">{ev.location}</p>}
                    </div>
                    <button onClick={() => deleteEvent(ev.id)} className="text-muted-foreground hover:text-red-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <Badge variant="muted">{ev.event_type.replace('_', ' ')}</Badge>
                    {conflictingIds.has(ev.id) && <Badge variant="warning">Conflict</Badge>}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Event">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Operating Systems Lab" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.event_type} onChange={(e) => setForm({ ...form, event_type: e.target.value as CalendarEvent['event_type'] })}>
                <option value="college">College</option>
                <option value="internship">Internship</option>
                <option value="deep_work">Deep Work</option>
                <option value="workout">Workout</option>
                <option value="meeting">Meeting</option>
                <option value="personal">Personal</option>
                <option value="deadline">Deadline</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Start Time</Label>
              <Input type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>End Time</Label>
              <Input type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Location (optional)</Label>
            <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Room / Remote / Gym" />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Schedule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
