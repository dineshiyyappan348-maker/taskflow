import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from './AuthContext';
import { supabase } from '@/lib/supabase';
import { createDemoWorkspace, createEmptyWorkspace } from '@/data/demoSeed';
import { uid } from '@/lib/utils';
import type {
  ActivityLog,
  ApprovalItem,
  CalendarEvent,
  ChatMessage,
  DailyPlan,
  FitnessGoal,
  FitnessHabit,
  HabitLog,
  Note,
  Reminder,
  Task,
  UserPreferences,
  WorkoutPlanItem,
  WorkoutSession,
  WorkspaceData,
} from '@/types';

const STORAGE_KEY = 'taskflow_ai_workspace_v1';

interface DataContextValue {
  data: WorkspaceData;
  loading: boolean;
  // Tasks
  addTask: (input: Omit<Task, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  // Calendar
  addEvent: (input: Omit<CalendarEvent, 'id'>) => Promise<void>;
  updateEvent: (id: string, updates: Partial<CalendarEvent>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  // Notes
  addNote: (input: Omit<Note, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateNote: (id: string, updates: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  // Reminders
  addReminder: (input: Omit<Reminder, 'id'>) => Promise<void>;
  updateReminder: (id: string, updates: Partial<Reminder>) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
  // Workouts
  addWorkout: (input: Omit<WorkoutSession, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateWorkout: (id: string, updates: Partial<WorkoutSession>) => Promise<void>;
  deleteWorkout: (id: string) => Promise<void>;
  // Habits
  addHabit: (input: Omit<FitnessHabit, 'id' | 'created_at'>) => Promise<void>;
  updateHabit: (id: string, updates: Partial<FitnessHabit>) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  toggleHabitLog: (habitId: string, logDate: string, completed: boolean) => Promise<void>;
  // Workout Plan & Goals
  updateWorkoutPlanItem: (id: string, updates: Partial<WorkoutPlanItem>) => Promise<void>;
  addFitnessGoal: (input: Omit<FitnessGoal, 'id'>) => Promise<void>;
  deleteFitnessGoal: (id: string) => Promise<void>;
  // AI Chat, Daily Plans & Approvals
  addChatMessage: (msg: Omit<ChatMessage, 'id' | 'created_at'>) => Promise<void>;
  createNewConversation: (title: string) => string;
  queueApproval: (item: Omit<ApprovalItem, 'id' | 'created_at' | 'status'>) => Promise<ApprovalItem>;
  decideApproval: (
    id: string,
    decision: 'approved' | 'edited' | 'rejected',
    editedPayload?: Record<string, unknown>,
    note?: string
  ) => Promise<void>;
  addDailyPlan: (plan: Omit<DailyPlan, 'id' | 'created_at'>) => Promise<void>;
  updateDailyPlan: (id: string, updates: Partial<DailyPlan>) => Promise<void>;
  // Preferences & Workspace controls
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<void>;
  resetDemoData: () => void;
  clearToEmptyWorkspace: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

function loadLocalWorkspace(): WorkspaceData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as WorkspaceData;
    }
  } catch {
    // ignore corrupt local state
  }
  return createDemoWorkspace();
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user, isDemoMode } = useAuth();
  const [data, setData] = useState<WorkspaceData>(() => loadLocalWorkspace());
  const [loading, setLoading] = useState<boolean>(false);

  // Persist Demo Mode changes to localStorage
  useEffect(() => {
    if (isDemoMode) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        // storage quota fallback
      }
    }
  }, [data, isDemoMode]);

  // Load real user records from Supabase when authenticated
  useEffect(() => {
    if (!supabase || !user || isDemoMode) {
      setData(loadLocalWorkspace());
      return;
    }

    let cancelled = false;
    setLoading(true);

    (async () => {
      try {
        const [
          tasksRes,
          eventsRes,
          notesRes,
          remindersRes,
          workoutsRes,
          habitsRes,
          habitLogsRes,
          approvalsRes,
          activityRes,
          prefRes,
          profileRes,
          goalsRes,
        ] = await Promise.all([
          supabase.from('tasks').select('*').order('created_at', { ascending: false }),
          supabase.from('calendar_events').select('*').order('start_time', { ascending: true }),
          supabase.from('notes').select('*').order('is_pinned', { ascending: false }),
          supabase.from('reminders').select('*').order('remind_at', { ascending: true }),
          supabase.from('workout_sessions').select('*').order('workout_date', { ascending: false }),
          supabase.from('fitness_habits').select('*').order('created_at', { ascending: true }),
          supabase.from('habit_logs').select('*').order('log_date', { ascending: false }),
          supabase.from('approvals').select('*').order('created_at', { ascending: false }),
          supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(30),
          supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle(),
          supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
          supabase.from('fitness_goals').select('*').order('created_at', { ascending: false }),
        ]);

        if (cancelled) return;

        const base = createEmptyWorkspace(profileRes.data?.full_name || user.email?.split('@')[0] || 'User');
        setData({
          ...base,
          tasks: (tasksRes.data ?? []) as Task[],
          events: (eventsRes.data ?? []) as CalendarEvent[],
          notes: (notesRes.data ?? []) as Note[],
          reminders: (remindersRes.data ?? []) as Reminder[],
          workouts: ((workoutsRes.data ?? []) as WorkoutSession[]).map((w) => ({
            ...w,
            exercises: Array.isArray(w.exercises) ? w.exercises : [],
          })),
          habits: (habitsRes.data ?? []) as FitnessHabit[],
          habitLogs: (habitLogsRes.data ?? []) as HabitLog[],
          approvals: (approvalsRes.data ?? []) as ApprovalItem[],
          activityLogs: (activityRes.data ?? []) as ActivityLog[],
          fitnessGoals: (goalsRes.data ?? []) as FitnessGoal[],
          preferences: {
            full_name: profileRes.data?.full_name || user.email?.split('@')[0] || 'User',
            role_label: profileRes.data?.role_label || 'Student & Builder',
            weekly_workout_goal: prefRes.data?.weekly_workout_goal ?? 4,
            daily_task_focus_limit: prefRes.data?.daily_task_focus_limit ?? 5,
            fitness_experience: prefRes.data?.fitness_experience ?? 'intermediate',
            ai_require_approval: prefRes.data?.ai_require_approval ?? true,
            notifications_enabled: prefRes.data?.notifications_enabled ?? true,
          },
          isDemoSeeded: false,
        });
      } catch (err) {
        toast.error('Failed to load some records from Supabase. Verify migrations are applied.');
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, isDemoMode]);

  const appendActivity = useCallback(
    async (entity_type: string, action: string, description: string) => {
      const entry: ActivityLog = {
        id: uid(),
        entity_type,
        action,
        description,
        created_at: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        activityLogs: [entry, ...prev.activityLogs].slice(0, 40),
      }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('activity_logs').insert({
          user_id: user.id,
          entity_type,
          action,
          description,
        });
      }
    },
    [user, isDemoMode]
  );

  // ---------------- Tasks ----------------
  const addTask = useCallback(
    async (input: Omit<Task, 'id' | 'created_at' | 'updated_at'>) => {
      const now = new Date().toISOString();
      const newTask: Task = { ...input, id: uid(), created_at: now, updated_at: now };
      if (supabase && user && !isDemoMode) {
        const { data: row, error } = await supabase
          .from('tasks')
          .insert({
            user_id: user.id,
            title: input.title,
            description: input.description,
            status: input.status,
            priority: input.priority,
            category: input.category,
            due_date: input.due_date,
            completed_at: input.completed_at,
            estimated_minutes: input.estimated_minutes ?? null,
            recurrence: input.recurrence,
          })
          .select()
          .single();
        if (error) {
          toast.error(error.message);
          return;
        }
        setData((prev) => ({ ...prev, tasks: [row as Task, ...prev.tasks] }));
      } else {
        setData((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
      }
      await appendActivity('task', 'created', `Created task "${input.title}"`);
      toast.success('Task added');
    },
    [user, isDemoMode, appendActivity]
  );

  const updateTask = useCallback(
    async (id: string, updates: Partial<Task>) => {
      const nextUpdates: Partial<Task> = {
        ...updates,
        updated_at: new Date().toISOString(),
        ...(updates.status === 'done' ? { completed_at: new Date().toISOString() } : {}),
        ...(updates.status && updates.status !== 'done' ? { completed_at: null } : {}),
      };
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...nextUpdates } : t)),
      }));
      if (supabase && user && !isDemoMode) {
        const { error } = await supabase.from('tasks').update(nextUpdates).eq('id', id).eq('user_id', user.id);
        if (error) toast.error(error.message);
      }
      if (updates.status === 'done') {
        const taskTitle = data.tasks.find((t) => t.id === id)?.title ?? 'task';
        await appendActivity('task', 'completed', `Completed "${taskTitle}"`);
      }
    },
    [user, isDemoMode, data.tasks, appendActivity]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      setData((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('tasks').delete().eq('id', id).eq('user_id', user.id);
      }
      toast.success('Task deleted');
    },
    [user, isDemoMode]
  );

  // ---------------- Calendar ----------------
  const addEvent = useCallback(
    async (input: Omit<CalendarEvent, 'id'>) => {
      const newEv: CalendarEvent = { ...input, id: uid() };
      if (supabase && user && !isDemoMode) {
        const { data: row, error } = await supabase
          .from('calendar_events')
          .insert({ ...input, user_id: user.id })
          .select()
          .single();
        if (error) {
          toast.error(error.message);
          return;
        }
        setData((prev) => ({ ...prev, events: [...prev.events, row as CalendarEvent] }));
      } else {
        setData((prev) => ({ ...prev, events: [...prev.events, newEv] }));
      }
      await appendActivity('calendar', 'created', `Scheduled "${input.title}"`);
      toast.success('Event scheduled');
    },
    [user, isDemoMode, appendActivity]
  );

  const updateEvent = useCallback(
    async (id: string, updates: Partial<CalendarEvent>) => {
      setData((prev) => ({
        ...prev,
        events: prev.events.map((e) => (e.id === id ? { ...e, ...updates } : e)),
      }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('calendar_events').update(updates).eq('id', id).eq('user_id', user.id);
      }
    },
    [user, isDemoMode]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      setData((prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== id) }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('calendar_events').delete().eq('id', id).eq('user_id', user.id);
      }
      toast.success('Event removed');
    },
    [user, isDemoMode]
  );

  // ---------------- Notes ----------------
  const addNote = useCallback(
    async (input: Omit<Note, 'id' | 'created_at' | 'updated_at'>) => {
      const now = new Date().toISOString();
      const note: Note = { ...input, id: uid(), created_at: now, updated_at: now };
      if (supabase && user && !isDemoMode) {
        const { data: row, error } = await supabase
          .from('notes')
          .insert({ ...input, user_id: user.id })
          .select()
          .single();
        if (error) {
          toast.error(error.message);
          return;
        }
        setData((prev) => ({ ...prev, notes: [row as Note, ...prev.notes] }));
      } else {
        setData((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
      }
      toast.success('Note saved');
    },
    [user, isDemoMode]
  );

  const updateNote = useCallback(
    async (id: string, updates: Partial<Note>) => {
      const patched = { ...updates, updated_at: new Date().toISOString() };
      setData((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patched } : n)),
      }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('notes').update(patched).eq('id', id).eq('user_id', user.id);
      }
    },
    [user, isDemoMode]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      setData((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('notes').delete().eq('id', id).eq('user_id', user.id);
      }
      toast.success('Note deleted');
    },
    [user, isDemoMode]
  );

  // ---------------- Reminders ----------------
  const addReminder = useCallback(
    async (input: Omit<Reminder, 'id'>) => {
      const r: Reminder = { ...input, id: uid() };
      if (supabase && user && !isDemoMode) {
        const { data: row, error } = await supabase
          .from('reminders')
          .insert({ ...input, user_id: user.id })
          .select()
          .single();
        if (error) {
          toast.error(error.message);
          return;
        }
        setData((prev) => ({ ...prev, reminders: [...prev.reminders, row as Reminder] }));
      } else {
        setData((prev) => ({ ...prev, reminders: [...prev.reminders, r] }));
      }
      toast.success('Reminder created');
    },
    [user, isDemoMode]
  );

  const updateReminder = useCallback(
    async (id: string, updates: Partial<Reminder>) => {
      setData((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) => (r.id === id ? { ...r, ...updates } : r)),
      }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('reminders').update(updates).eq('id', id).eq('user_id', user.id);
      }
    },
    [user, isDemoMode]
  );

  const deleteReminder = useCallback(
    async (id: string) => {
      setData((prev) => ({ ...prev, reminders: prev.reminders.filter((r) => r.id !== id) }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('reminders').delete().eq('id', id).eq('user_id', user.id);
      }
      toast.success('Reminder deleted');
    },
    [user, isDemoMode]
  );

  // ---------------- Workouts ----------------
  const addWorkout = useCallback(
    async (input: Omit<WorkoutSession, 'id' | 'created_at' | 'updated_at'>) => {
      const now = new Date().toISOString();
      const workout: WorkoutSession = { ...input, id: uid(), created_at: now, updated_at: now };
      if (supabase && user && !isDemoMode) {
        const { data: row, error } = await supabase
          .from('workout_sessions')
          .insert({
            user_id: user.id,
            title: input.title,
            workout_date: input.workout_date,
            category: input.category,
            duration_minutes: input.duration_minutes,
            gym_attended: input.gym_attended,
            is_rest_day: input.is_rest_day,
            status: input.status,
            notes: input.notes,
            perceived_effort: input.perceived_effort ?? null,
          })
          .select()
          .single();
        if (error) {
          toast.error(error.message);
          return;
        }
        setData((prev) => ({
          ...prev,
          workouts: [{ ...(row as WorkoutSession), exercises: input.exercises }, ...prev.workouts],
        }));
      } else {
        setData((prev) => ({ ...prev, workouts: [workout, ...prev.workouts] }));
      }
      await appendActivity(
        'workout',
        input.is_rest_day ? 'rest_day' : 'logged',
        input.is_rest_day
          ? `Logged recovery / rest day (${input.workout_date})`
          : `Logged ${input.category}: "${input.title}" (${input.duration_minutes}m)`
      );
      toast.success(input.is_rest_day ? 'Rest day logged' : 'Workout saved');
    },
    [user, isDemoMode, appendActivity]
  );

  const updateWorkout = useCallback(
    async (id: string, updates: Partial<WorkoutSession>) => {
      const patched = { ...updates, updated_at: new Date().toISOString() };
      setData((prev) => ({
        ...prev,
        workouts: prev.workouts.map((w) => (w.id === id ? { ...w, ...patched } : w)),
      }));
      if (supabase && user && !isDemoMode) {
        const { exercises: _ex, ...dbUpdates } = patched;
        await supabase.from('workout_sessions').update(dbUpdates).eq('id', id).eq('user_id', user.id);
      }
      toast.success('Workout updated');
    },
    [user, isDemoMode]
  );

  const deleteWorkout = useCallback(
    async (id: string) => {
      setData((prev) => ({ ...prev, workouts: prev.workouts.filter((w) => w.id !== id) }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('workout_sessions').delete().eq('id', id).eq('user_id', user.id);
      }
      toast.success('Workout deleted');
    },
    [user, isDemoMode]
  );

  // ---------------- Habits ----------------
  const addHabit = useCallback(
    async (input: Omit<FitnessHabit, 'id' | 'created_at'>) => {
      const habit: FitnessHabit = { ...input, id: uid(), created_at: new Date().toISOString() };
      if (supabase && user && !isDemoMode) {
        const { data: row, error } = await supabase
          .from('fitness_habits')
          .insert({ ...input, user_id: user.id })
          .select()
          .single();
        if (error) {
          toast.error(error.message);
          return;
        }
        setData((prev) => ({ ...prev, habits: [...prev.habits, row as FitnessHabit] }));
      } else {
        setData((prev) => ({ ...prev, habits: [...prev.habits, habit] }));
      }
      toast.success('Habit created');
    },
    [user, isDemoMode]
  );

  const updateHabit = useCallback(
    async (id: string, updates: Partial<FitnessHabit>) => {
      setData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === id ? { ...h, ...updates } : h)),
      }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('fitness_habits').update(updates).eq('id', id).eq('user_id', user.id);
      }
    },
    [user, isDemoMode]
  );

  const deleteHabit = useCallback(
    async (id: string) => {
      setData((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== id),
        habitLogs: prev.habitLogs.filter((l) => l.habit_id !== id),
      }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('fitness_habits').delete().eq('id', id).eq('user_id', user.id);
      }
      toast.success('Habit deleted');
    },
    [user, isDemoMode]
  );

  const toggleHabitLog = useCallback(
    async (habitId: string, logDate: string, completed: boolean) => {
      setData((prev) => {
        const existing = prev.habitLogs.find(
          (l) => l.habit_id === habitId && l.log_date.slice(0, 10) === logDate.slice(0, 10)
        );
        if (existing) {
          return {
            ...prev,
            habitLogs: prev.habitLogs.map((l) => (l.id === existing.id ? { ...l, completed } : l)),
          };
        }
        return {
          ...prev,
          habitLogs: [{ id: uid(), habit_id: habitId, log_date: logDate, completed }, ...prev.habitLogs],
        };
      });
      if (supabase && user && !isDemoMode) {
        await supabase.from('habit_logs').upsert(
          { user_id: user.id, habit_id: habitId, log_date: logDate.slice(0, 10), completed },
          { onConflict: 'habit_id,log_date' }
        );
      }
    },
    [user, isDemoMode]
  );

  // ---------------- Workout Plan & Goals ----------------
  const updateWorkoutPlanItem = useCallback(async (id: string, updates: Partial<WorkoutPlanItem>) => {
    setData((prev) => ({
      ...prev,
      workoutPlan: prev.workoutPlan.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    }));
    toast.success('Weekly plan updated');
  }, []);

  const addFitnessGoal = useCallback(
    async (input: Omit<FitnessGoal, 'id'>) => {
      const g: FitnessGoal = { ...input, id: uid() };
      if (supabase && user && !isDemoMode) {
        const { data: row, error } = await supabase
          .from('fitness_goals')
          .insert({ ...input, user_id: user.id })
          .select()
          .single();
        if (error) {
          toast.error(error.message);
          return;
        }
        setData((prev) => ({ ...prev, fitnessGoals: [row as FitnessGoal, ...prev.fitnessGoals] }));
      } else {
        setData((prev) => ({ ...prev, fitnessGoals: [g, ...prev.fitnessGoals] }));
      }
      toast.success('Fitness goal added');
    },
    [user, isDemoMode]
  );

  const deleteFitnessGoal = useCallback(
    async (id: string) => {
      setData((prev) => ({ ...prev, fitnessGoals: prev.fitnessGoals.filter((g) => g.id !== id) }));
      if (supabase && user && !isDemoMode) {
        await supabase.from('fitness_goals').delete().eq('id', id).eq('user_id', user.id);
      }
    },
    [user, isDemoMode]
  );

  // ---------------- AI Chat, Daily Plans & Approval Center ----------------
  const createNewConversation = useCallback((title: string) => {
    const id = uid();
    setData((prev) => ({
      ...prev,
      conversations: [{ id, title, updated_at: new Date().toISOString() }, ...prev.conversations],
    }));
    return id;
  }, []);

  const addChatMessage = useCallback(async (msg: Omit<ChatMessage, 'id' | 'created_at'>) => {
    const entry: ChatMessage = { ...msg, id: uid(), created_at: new Date().toISOString() };
    setData((prev) => ({
      ...prev,
      messages: [...prev.messages, entry],
      conversations: prev.conversations.map((c) =>
        c.id === msg.conversation_id ? { ...c, updated_at: entry.created_at } : c
      ),
    }));
  }, []);

  const queueApproval = useCallback(
    async (item: Omit<ApprovalItem, 'id' | 'created_at' | 'status'>): Promise<ApprovalItem> => {
      const entry: ApprovalItem = {
        ...item,
        id: uid(),
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      if (supabase && user && !isDemoMode) {
        const { data: row } = await supabase
          .from('approvals')
          .insert({
            user_id: user.id,
            action_type: item.action_type,
            title: item.title,
            summary: item.summary,
            proposed_payload: item.proposed_payload,
            status: 'pending',
          })
          .select()
          .single();
        if (row) {
          const typed = row as ApprovalItem;
          setData((prev) => ({ ...prev, approvals: [typed, ...prev.approvals] }));
          return typed;
        }
      }
      setData((prev) => ({ ...prev, approvals: [entry, ...prev.approvals] }));
      await appendActivity('approval', 'queued', `AI proposed "${item.title}"`);
      return entry;
    },
    [user, isDemoMode, appendActivity]
  );

  const decideApproval = useCallback(
    async (
      id: string,
      decision: 'approved' | 'edited' | 'rejected',
      editedPayload?: Record<string, unknown>,
      note?: string
    ) => {
      const item = data.approvals.find((a) => a.id === id);
      if (!item) return;

      const decidedAt = new Date().toISOString();
      const payload = editedPayload ?? item.proposed_payload;

      if (decision !== 'rejected') {
        if (item.action_type === 'create_task') {
          await addTask({
            title: String(payload.title ?? item.title),
            description: String(payload.description ?? item.summary ?? ''),
            status: 'todo',
            priority: (payload.priority as Task['priority']) ?? 'medium',
            category: String(payload.category ?? 'general'),
            due_date: (payload.due_date as string) ?? new Date().toISOString().slice(0, 10),
            completed_at: null,
            estimated_minutes: Number(payload.estimated_minutes) || 45,
            recurrence: 'none',
          });
        } else if (item.action_type === 'create_workout') {
          await addWorkout({
            title: String(payload.title ?? 'Workout Session'),
            workout_date: String(payload.workout_date ?? new Date().toISOString().slice(0, 10)),
            category: (payload.category as WorkoutSession['category']) ?? 'Strength Training',
            duration_minutes: Number(payload.duration_minutes) || 45,
            gym_attended: Boolean(payload.gym_attended ?? false),
            is_rest_day: Boolean(payload.is_rest_day ?? false),
            status: (payload.status as WorkoutSession['status']) ?? 'planned',
            notes: String(payload.notes ?? item.summary ?? ''),
            exercises: [],
          });
        } else if (item.action_type === 'create_habit') {
          await addHabit({
            name: String(payload.name ?? 'Daily Habit'),
            description: String(payload.description ?? item.summary ?? ''),
            category: (payload.category as FitnessHabit['category']) ?? 'health',
            target_per_week: Number(payload.target_per_week) || 5,
            color: String(payload.color ?? '#939393'),
            is_checklist_item: true,
            is_archived: false,
          });
        } else if (item.action_type === 'create_event' || item.action_type === 'apply_daily_plan') {
          const blocks = Array.isArray(payload.blocks) ? payload.blocks : [];
          const planDate = String(payload.plan_date ?? new Date().toISOString().slice(0, 10));
          for (const b of blocks as { start: string; end: string; title: string; type: string }[]) {
            if (b.type === 'break') continue;
            await addEvent({
              title: b.title,
              description: 'Applied from approved AI Daily Plan',
              event_type: b.type === 'fitness' ? 'workout' : b.type === 'deep_work' ? 'deep_work' : 'general',
              start_time: `${planDate}T${b.start}:00`,
              end_time: `${planDate}T${b.end}:00`,
              location: '',
              color: b.type === 'fitness' ? '#10B981' : '#717171',
            });
          }
        }
      }

      const finalStatus: ApprovalItem['status'] = decision === 'rejected' ? 'rejected' : 'executed';
      setData((prev) => ({
        ...prev,
        approvals: prev.approvals.map((a) =>
          a.id === id
            ? {
                ...a,
                status: finalStatus,
                edited_payload: editedPayload ?? a.edited_payload,
                decision_note: note ?? null,
                decided_at: decidedAt,
              }
            : a
        ),
      }));

      if (supabase && user && !isDemoMode) {
        await supabase
          .from('approvals')
          .update({
            status: finalStatus,
            edited_payload: editedPayload ?? null,
            decision_note: note ?? null,
            decided_at: decidedAt,
          })
          .eq('id', id)
          .eq('user_id', user.id);
      }
      await appendActivity('approval', finalStatus, `${finalStatus.toUpperCase()}: "${item.title}"`);
      if (decision === 'rejected') toast.info('AI proposal rejected');
    },
    [data.approvals, addTask, addWorkout, addHabit, addEvent, user, isDemoMode, appendActivity]
  );

  const addDailyPlan = useCallback(async (plan: Omit<DailyPlan, 'id' | 'created_at'>) => {
    const entry: DailyPlan = { ...plan, id: uid(), created_at: new Date().toISOString() };
    setData((prev) => ({ ...prev, dailyPlans: [entry, ...prev.dailyPlans] }));
  }, []);

  const updateDailyPlan = useCallback(async (id: string, updates: Partial<DailyPlan>) => {
    setData((prev) => ({
      ...prev,
      dailyPlans: prev.dailyPlans.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    }));
  }, []);

  const updatePreferences = useCallback(
    async (updates: Partial<UserPreferences>) => {
      setData((prev) => ({ ...prev, preferences: { ...prev.preferences, ...updates } }));
      if (supabase && user && !isDemoMode) {
        if (updates.full_name !== undefined || updates.role_label !== undefined) {
          await supabase
            .from('profiles')
            .update({
              ...(updates.full_name !== undefined ? { full_name: updates.full_name } : {}),
              ...(updates.role_label !== undefined ? { role_label: updates.role_label } : {}),
            })
            .eq('id', user.id);
        }
        await supabase
          .from('user_preferences')
          .update({
            ...(updates.weekly_workout_goal !== undefined ? { weekly_workout_goal: updates.weekly_workout_goal } : {}),
            ...(updates.daily_task_focus_limit !== undefined ? { daily_task_focus_limit: updates.daily_task_focus_limit } : {}),
            ...(updates.fitness_experience !== undefined ? { fitness_experience: updates.fitness_experience } : {}),
            ...(updates.ai_require_approval !== undefined ? { ai_require_approval: updates.ai_require_approval } : {}),
            ...(updates.notifications_enabled !== undefined ? { notifications_enabled: updates.notifications_enabled } : {}),
          })
          .eq('user_id', user.id);
      }
      toast.success('Preferences saved');
    },
    [user, isDemoMode]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createDemoWorkspace();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    setData(fresh);
    toast.success('Demo dataset restored');
  }, []);

  const clearToEmptyWorkspace = useCallback(() => {
    const empty = createEmptyWorkspace(data.preferences.full_name);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
    setData(empty);
    toast.success('Workspace cleared to empty state');
  }, [data.preferences.full_name]);

  return (
    <DataContext.Provider
      value={{
        data,
        loading,
        addTask,
        updateTask,
        deleteTask,
        addEvent,
        updateEvent,
        deleteEvent,
        addNote,
        updateNote,
        deleteNote,
        addReminder,
        updateReminder,
        deleteReminder,
        addWorkout,
        updateWorkout,
        deleteWorkout,
        addHabit,
        updateHabit,
        deleteHabit,
        toggleHabitLog,
        updateWorkoutPlanItem,
        addFitnessGoal,
        deleteFitnessGoal,
        addChatMessage,
        createNewConversation,
        queueApproval,
        decideApproval,
        addDailyPlan,
        updateDailyPlan,
        updatePreferences,
        resetDemoData,
        clearToEmptyWorkspace,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
