import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Columns3,
  List,
  Plus,
  Search,
  Trash2,
  Pencil,
} from 'lucide-react';
import { useData } from '@/context/DataContext';
import { safeFormatDate, todayISO } from '@/lib/utils';
import type { Task, TaskPriority, TaskStatus } from '@/types';
import { PageHeader, EmptyState } from '@/components/shared/SharedUI';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select, Textarea } from '@/components/ui/inputs';
import { Modal } from '@/components/ui/modal';

const PRIORITY_BADGE: Record<TaskPriority, 'muted' | 'default' | 'warning' | 'danger'> = {
  low: 'muted',
  medium: 'default',
  high: 'warning',
  urgent: 'danger',
};

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'todo', label: 'To Do' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'done', label: 'Completed' },
];

export function TasksPage() {
  const { data, addTask, updateTask, deleteTask } = useData();
  const [view, setView] = useState<'list' | 'kanban'>('kanban');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium' as TaskPriority,
    category: 'college',
    due_date: todayISO(),
    estimated_minutes: 45,
    recurrence: 'none' as Task['recurrence'],
    status: 'todo' as TaskStatus,
  });

  const categories = useMemo(
    () => Array.from(new Set(['college', 'internship', 'learning', 'personal', 'general', ...data.tasks.map((t) => t.category)])),
    [data.tasks]
  );

  const filtered = useMemo(() => {
    return data.tasks.filter((t) => {
      if (search && !`${t.title} ${t.description} ${t.category}`.toLowerCase().includes(search.toLowerCase())) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      return true;
    });
  }, [data.tasks, search, priorityFilter, categoryFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      priority: 'medium',
      category: 'college',
      due_date: todayISO(),
      estimated_minutes: 45,
      recurrence: 'none',
      status: 'todo',
    });
    setModalOpen(true);
  };

  const openEdit = (t: Task) => {
    setEditing(t);
    setForm({
      title: t.title,
      description: t.description,
      priority: t.priority,
      category: t.category,
      due_date: t.due_date ?? todayISO(),
      estimated_minutes: t.estimated_minutes ?? 45,
      recurrence: t.recurrence,
      status: t.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editing) {
      await updateTask(editing.id, form);
    } else {
      await addTask({
        ...form,
        completed_at: form.status === 'done' ? new Date().toISOString() : null,
      });
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Manage college, internship, and personal tasks with Kanban board and list views."
        actions={
          <>
            <div className="inline-flex rounded-lg border border-border p-0.5 bg-card">
              <button
                onClick={() => setView('kanban')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  view === 'kanban' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" /> Board
              </button>
              <button
                onClick={() => setView('list')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  view === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <List className="h-3.5 w-3.5" /> List
              </button>
            </div>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> New Task
            </Button>
          </>
        }
      />

      {/* Filters */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </Select>
        <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No tasks match"
          description="Create a task or adjust your search and filter criteria."
          action={<Button size="sm" onClick={openCreate}>Create Task</Button>}
        />
      ) : view === 'kanban' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const colTasks = filtered.filter((t) => t.status === col.status);
            return (
              <div key={col.status} className="rounded-xl border border-border/70 bg-background-secondary/50 p-3 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {col.label}
                  </span>
                  <Badge variant="muted">{colTasks.length}</Badge>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <Card key={t.id} className="p-3.5 hover:border-primary/40 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <button
                            onClick={() => updateTask(t.id, { status: t.status === 'done' ? 'todo' : 'done' })}
                            className="mt-0.5 text-muted-foreground hover:text-primary shrink-0"
                            aria-label="Toggle task complete"
                          >
                            {t.status === 'done' ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              <Circle className="h-4 w-4" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <p className={`text-sm font-medium leading-snug ${t.status === 'done' ? 'line-through text-muted-foreground' : ''}`}>
                              {t.title}
                            </p>
                            {t.description && (
                              <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{t.description}</p>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={PRIORITY_BADGE[t.priority]}>{t.priority}</Badge>
                          <Badge variant="muted">{t.category}</Badge>
                          {t.due_date && (
                            <span className="text-[10px] text-muted-foreground">{safeFormatDate(t.due_date, 'MMM d')}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <select
                            value={t.status}
                            onChange={(e) => updateTask(t.id, { status: e.target.value as TaskStatus })}
                            className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground"
                            aria-label="Change task status"
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">Doing</option>
                            <option value="done">Done</option>
                          </select>
                          <button onClick={() => openEdit(t)} className="p-1 text-muted-foreground hover:text-foreground" aria-label="Edit task">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => deleteTask(t.id)} className="p-1 text-muted-foreground hover:text-red-400" aria-label="Delete task">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="p-3">Task</th>
                <th className="p-3">Category</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Due Date</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id} className="border-b border-border/50 last:border-0 hover:bg-secondary/30">
                  <td className="p-3 font-medium">
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateTask(t.id, { status: t.status === 'done' ? 'todo' : 'done' })}>
                        {t.status === 'done' ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                      </button>
                      <span className={t.status === 'done' ? 'line-through text-muted-foreground' : ''}>{t.title}</span>
                    </div>
                  </td>
                  <td className="p-3"><Badge variant="muted">{t.category}</Badge></td>
                  <td className="p-3"><Badge variant={PRIORITY_BADGE[t.priority]}>{t.priority}</Badge></td>
                  <td className="p-3 text-xs text-muted-foreground">{safeFormatDate(t.due_date, 'MMM d, yyyy')}</td>
                  <td className="p-3 text-xs capitalize">{t.status.replace('_', ' ')}</td>
                  <td className="p-3 text-right">
                    <button onClick={() => openEdit(t)} className="p-1 text-muted-foreground hover:text-foreground mr-1"><Pencil className="h-3.5 w-3.5" /></button>
                    <button onClick={() => deleteTask(t.id)} className="p-1 text-muted-foreground hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Task' : 'Create Task'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Complete internship PR review" />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional notes or subtasks context" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Due Date</Label>
              <Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Recurrence</Label>
              <Select value={form.recurrence} onChange={(e) => setForm({ ...form, recurrence: e.target.value as Task['recurrence'] })}>
                <option value="none">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Create Task'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
