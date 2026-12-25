-- ============================================================================
-- TaskFlow AI - Initial Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Tagline: Plan Smarter. Work Better. Stay Stronger.
-- Run this migration in the Supabase SQL Editor or via Supabase CLI.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- Utility Trigger: updated_at
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================================
-- 1. AUTHENTICATION & USERS
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  avatar_url text,
  role_label text default 'Student & Builder',
  timezone text not null default 'UTC',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark', 'light', 'system')),
  weekly_workout_goal int not null default 4 check (weekly_workout_goal between 1 and 14),
  daily_task_focus_limit int not null default 5 check (daily_task_focus_limit between 1 and 20),
  work_start_time time not null default '09:00',
  work_end_time time not null default '18:00',
  ai_require_approval boolean not null default true,
  notifications_enabled boolean not null default true,
  fitness_experience text not null default 'intermediate' check (fitness_experience in ('beginner', 'intermediate', 'advanced')),
  preferred_workout_days jsonb not null default '["Mon","Wed","Fri","Sat"]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Automatically create profile & preferences when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'user'), '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 2. PRODUCTIVITY
-- ============================================================================
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  category text not null default 'general',
  due_date date,
  completed_at timestamptz,
  estimated_minutes int check (estimated_minutes is null or estimated_minutes > 0),
  recurrence text check (recurrence is null or recurrence in ('none', 'daily', 'weekdays', 'weekly', 'monthly')),
  position int not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_tasks_user_status on public.tasks(user_id, status);
create index if not exists idx_tasks_user_due on public.tasks(user_id, due_date);

create table if not exists public.subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  completed boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_subtasks_task on public.subtasks(task_id);

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  event_type text not null default 'general' check (event_type in ('college', 'internship', 'deep_work', 'workout', 'meeting', 'personal', 'deadline', 'general')),
  start_time timestamptz not null,
  end_time timestamptz not null,
  location text default '',
  color text default '#8B5CF6',
  linked_task_id uuid references public.tasks(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint calendar_event_valid_range check (end_time > start_time)
);
create index if not exists idx_calendar_user_start on public.calendar_events(user_id, start_time);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  content text not null default '',
  tags text[] not null default '{}',
  is_pinned boolean not null default false,
  ai_summary text,
  action_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_notes_user_pinned on public.notes(user_id, is_pinned desc, updated_at desc);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  reminder_type text not null default 'task' check (reminder_type in ('task', 'workout', 'habit', 'calendar', 'custom')),
  remind_at timestamptz not null,
  recurrence text not null default 'none' check (recurrence in ('none', 'daily', 'weekdays', 'weekly')),
  is_completed boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_reminders_user_time on public.reminders(user_id, remind_at);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New Conversation',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_conversations_user on public.conversations(user_id, updated_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system', 'tool')),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_messages_conversation on public.messages(conversation_id, created_at);

-- ============================================================================
-- 3. AI AGENTS, PLANNING & APPROVALS
-- ============================================================================
create table if not exists public.agent_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  memory_key text not null,
  memory_value text not null,
  category text not null default 'preference' check (category in ('preference', 'schedule', 'fitness', 'productivity', 'fact')),
  confidence numeric(3,2) not null default 0.80 check (confidence between 0 and 1),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, memory_key)
);

create table if not exists public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_date date not null,
  summary text not null default '',
  focus_goal text not null default '',
  blocks jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'approved', 'rejected', 'applied')),
  created_by text not null default 'ai' check (created_by in ('ai', 'user')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_daily_plans_user_date on public.daily_plans(user_id, plan_date);

create table if not exists public.planned_actions (
  id uuid primary key default gen_random_uuid(),
  daily_plan_id uuid references public.daily_plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  action_type text not null check (action_type in ('create_task', 'reschedule_task', 'create_event', 'create_workout', 'create_habit', 'create_reminder', 'update_task', 'apply_daily_plan')),
  title text not null,
  rationale text not null default '',
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'executed', 'failed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_planned_actions_user_status on public.planned_actions(user_id, status);

create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  planned_action_id uuid references public.planned_actions(id) on delete set null,
  action_type text not null,
  title text not null,
  summary text not null default '',
  proposed_payload jsonb not null default '{}'::jsonb,
  edited_payload jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'edited', 'rejected', 'executed', 'failed')),
  decision_note text,
  decided_at timestamptz,
  executed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_approvals_user_status on public.approvals(user_id, status, created_at desc);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  description text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_activity_logs_user_time on public.activity_logs(user_id, created_at desc);

-- ============================================================================
-- 4. GYM & FITNESS TRACKER
-- ============================================================================
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Workout Session',
  workout_date date not null,
  category text not null default 'Strength Training' check (
    category in (
      'Strength Training',
      'Cardio',
      'Full Body',
      'Upper Body',
      'Lower Body',
      'Flexibility',
      'Sports',
      'Recovery',
      'Other'
    )
  ),
  duration_minutes int not null default 0 check (duration_minutes >= 0 and duration_minutes <= 600),
  gym_attended boolean not null default true,
  is_rest_day boolean not null default false,
  status text not null default 'completed' check (status in ('planned', 'completed', 'skipped', 'rest')),
  notes text not null default '',
  perceived_effort int check (perceived_effort is null or perceived_effort between 1 and 10),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_workouts_user_date on public.workout_sessions(user_id, workout_date desc);
create index if not exists idx_workouts_user_category on public.workout_sessions(user_id, category);

create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_session_id uuid not null references public.workout_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  muscle_group text default '',
  notes text default '',
  position int not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_workout_exercises_session on public.workout_exercises(workout_session_id);

create table if not exists public.exercise_sets (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.workout_exercises(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  set_number int not null check (set_number > 0),
  reps int check (reps is null or reps >= 0),
  weight_kg numeric(6,2) check (weight_kg is null or weight_kg >= 0),
  duration_seconds int check (duration_seconds is null or duration_seconds >= 0),
  completed boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_exercise_sets_exercise on public.exercise_sets(exercise_id);

create table if not exists public.fitness_habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  category text not null default 'fitness' check (category in ('fitness', 'health', 'learning', 'mindfulness', 'productivity', 'custom')),
  target_per_week int not null default 5 check (target_per_week between 1 and 7),
  reminder_time time,
  color text not null default '#06B6D4',
  icon text default 'check-circle',
  is_checklist_item boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_habits_user on public.fitness_habits(user_id, is_archived);

create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.fitness_habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  completed boolean not null default true,
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  unique (habit_id, log_date)
);
create index if not exists idx_habit_logs_user_date on public.habit_logs(user_id, log_date desc);

create table if not exists public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Weekly Workout Plan',
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.workout_plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.workout_plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day_of_week int not null check (day_of_week between 0 and 6), -- 0=Monday .. 6=Sunday
  title text not null,
  category text not null default 'Strength Training' check (
    category in (
      'Strength Training',
      'Cardio',
      'Full Body',
      'Upper Body',
      'Lower Body',
      'Flexibility',
      'Sports',
      'Recovery',
      'Other'
    )
  ),
  target_duration_minutes int not null default 45 check (target_duration_minutes >= 0),
  exercises jsonb not null default '[]'::jsonb,
  is_recovery_day boolean not null default false,
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_workout_plan_items_plan_day on public.workout_plan_items(plan_id, day_of_week);

create table if not exists public.fitness_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  metric text not null default 'sessions_per_week' check (metric in ('sessions_per_week', 'minutes_per_week', 'habits_per_day', 'streak_days', 'custom')),
  target_value numeric(10,2) not null check (target_value > 0),
  current_value numeric(10,2) not null default 0,
  unit text not null default 'sessions',
  target_date date,
  status text not null default 'active' check (status in ('active', 'completed', 'paused')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 5. ANALYTICS & MACHINE LEARNING
-- ============================================================================
create table if not exists public.daily_analytics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  analytics_date date not null,
  tasks_total int not null default 0,
  tasks_completed int not null default 0,
  workouts_completed int not null default 0,
  workout_minutes int not null default 0,
  habits_total int not null default 0,
  habits_completed int not null default 0,
  productivity_score numeric(5,2) not null default 0,
  fitness_score numeric(5,2) not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, analytics_date)
);
create index if not exists idx_daily_analytics_user_date on public.daily_analytics(user_id, analytics_date desc);

create table if not exists public.monthly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  report_month text not null check (report_month ~ '^\d{4}-\d{2}$'),
  total_sessions int not null default 0,
  total_duration_minutes int not null default 0,
  avg_duration_minutes numeric(6,2) not null default 0,
  completion_rate numeric(5,2) not null default 0,
  active_days int not null default 0,
  rest_days int not null default 0,
  habit_completion_rate numeric(5,2) not null default 0,
  top_category text,
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, report_month)
);

create table if not exists public.ml_predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  model_name text not null,
  model_type text not null check (model_type in ('moving_average', 'forecast', 'clustering', 'classification', 'anomaly_detection')),
  target_metric text not null,
  prediction_date date not null,
  predicted_value numeric(10,4),
  actual_value numeric(10,4),
  confidence numeric(4,3) check (confidence is null or confidence between 0 and 1),
  sample_size int not null default 0,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_ml_predictions_user_date on public.ml_predictions(user_id, prediction_date desc);

-- ============================================================================
-- Updated_at Triggers
-- ============================================================================
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles', 'user_preferences', 'tasks', 'subtasks', 'calendar_events',
    'notes', 'reminders', 'conversations', 'agent_memories', 'daily_plans',
    'planned_actions', 'approvals', 'workout_sessions', 'workout_exercises',
    'fitness_habits', 'workout_plans', 'workout_plan_items', 'fitness_goals',
    'daily_analytics', 'monthly_reports'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.handle_updated_at();',
      tbl, tbl
    );
  end loop;
end $$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) - Strict User Data Isolation
-- ============================================================================
do $$
declare
  tbl text;
begin
  -- Profile table uses id = auth.uid()
  alter table public.profiles enable row level security;
  drop policy if exists "profiles_select_own" on public.profiles;
  drop policy if exists "profiles_insert_own" on public.profiles;
  drop policy if exists "profiles_update_own" on public.profiles;
  create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
  create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
  create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

  -- Standard user_id tables
  foreach tbl in array array[
    'user_preferences', 'tasks', 'subtasks', 'calendar_events', 'notes',
    'reminders', 'conversations', 'messages', 'agent_memories', 'daily_plans',
    'planned_actions', 'approvals', 'activity_logs', 'workout_sessions',
    'workout_exercises', 'exercise_sets', 'fitness_habits', 'habit_logs',
    'workout_plans', 'workout_plan_items', 'fitness_goals',
    'daily_analytics', 'monthly_reports', 'ml_predictions'
  ] loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('drop policy if exists "%I_select_own" on public.%I;', tbl, tbl);
    execute format('drop policy if exists "%I_insert_own" on public.%I;', tbl, tbl);
    execute format('drop policy if exists "%I_update_own" on public.%I;', tbl, tbl);
    execute format('drop policy if exists "%I_delete_own" on public.%I;', tbl, tbl);

    execute format(
      'create policy "%I_select_own" on public.%I for select using (auth.uid() = user_id);',
      tbl, tbl
    );
    execute format(
      'create policy "%I_insert_own" on public.%I for insert with check (auth.uid() = user_id);',
      tbl, tbl
    );
    execute format(
      'create policy "%I_update_own" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id);',
      tbl, tbl
    );
    execute format(
      'create policy "%I_delete_own" on public.%I for delete using (auth.uid() = user_id);',
      tbl, tbl
    );
  end loop;
end $$;

-- Extra restrictive parent-ownership guards for relational child tables
drop policy if exists "subtasks_parent_owner" on public.subtasks;
create policy "subtasks_parent_owner" on public.subtasks
  as restrictive for all using (
    auth.uid() = user_id and exists (
      select 1 from public.tasks t where t.id = task_id and t.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id and exists (
      select 1 from public.tasks t where t.id = task_id and t.user_id = auth.uid()
    )
  );

drop policy if exists "messages_parent_owner" on public.messages;
create policy "messages_parent_owner" on public.messages
  as restrictive for all using (
    auth.uid() = user_id and exists (
      select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id and exists (
      select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "habit_logs_parent_owner" on public.habit_logs;
create policy "habit_logs_parent_owner" on public.habit_logs
  as restrictive for all using (
    auth.uid() = user_id and exists (
      select 1 from public.fitness_habits h where h.id = habit_id and h.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id and exists (
      select 1 from public.fitness_habits h where h.id = habit_id and h.user_id = auth.uid()
    )
  );

drop policy if exists "workout_exercises_parent_owner" on public.workout_exercises;
create policy "workout_exercises_parent_owner" on public.workout_exercises
  as restrictive for all using (
    auth.uid() = user_id and exists (
      select 1 from public.workout_sessions ws where ws.id = workout_session_id and ws.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id and exists (
      select 1 from public.workout_sessions ws where ws.id = workout_session_id and ws.user_id = auth.uid()
    )
  );

drop policy if exists "exercise_sets_parent_owner" on public.exercise_sets;
create policy "exercise_sets_parent_owner" on public.exercise_sets
  as restrictive for all using (
    auth.uid() = user_id and exists (
      select 1 from public.workout_exercises we where we.id = exercise_id and we.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id and exists (
      select 1 from public.workout_exercises we where we.id = exercise_id and we.user_id = auth.uid()
    )
  );

drop policy if exists "workout_plan_items_parent_owner" on public.workout_plan_items;
create policy "workout_plan_items_parent_owner" on public.workout_plan_items
  as restrictive for all using (
    auth.uid() = user_id and exists (
      select 1 from public.workout_plans wp where wp.id = plan_id and wp.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id and exists (
      select 1 from public.workout_plans wp where wp.id = plan_id and wp.user_id = auth.uid()
    )
  );
