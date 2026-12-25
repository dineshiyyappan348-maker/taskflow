export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type WorkoutCategory =
  | 'Strength Training'
  | 'Cardio'
  | 'Full Body'
  | 'Upper Body'
  | 'Lower Body'
  | 'Flexibility'
  | 'Sports'
  | 'Recovery'
  | 'Other';

export const WORKOUT_CATEGORIES: WorkoutCategory[] = [
  'Strength Training',
  'Cardio',
  'Full Body',
  'Upper Body',
  'Lower Body',
  'Flexibility',
  'Sports',
  'Recovery',
  'Other',
];

export interface Subtask {
  id: string;
  task_id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  user_id?: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  due_date: string | null;
  completed_at: string | null;
  estimated_minutes?: number | null;
  recurrence: 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';
  subtasks?: Subtask[];
  created_at: string;
  updated_at: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  event_type: 'college' | 'internship' | 'deep_work' | 'workout' | 'meeting' | 'personal' | 'deadline' | 'general';
  start_time: string;
  end_time: string;
  location: string;
  color: string;
  linked_task_id?: string | null;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  is_pinned: boolean;
  ai_summary?: string | null;
  action_items: string[];
  created_at: string;
  updated_at: string;
}

export interface Reminder {
  id: string;
  title: string;
  description: string;
  reminder_type: 'task' | 'workout' | 'habit' | 'calendar' | 'custom';
  remind_at: string;
  recurrence: 'none' | 'daily' | 'weekdays' | 'weekly';
  is_completed: boolean;
  is_active: boolean;
}

export interface ExerciseSet {
  set_number: number;
  reps?: number | null;
  weight_kg?: number | null;
  completed: boolean;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  muscle_group?: string;
  notes?: string;
  sets: ExerciseSet[];
}

export interface WorkoutSession {
  id: string;
  title: string;
  workout_date: string;
  category: WorkoutCategory;
  duration_minutes: number;
  gym_attended: boolean;
  is_rest_day: boolean;
  status: 'planned' | 'completed' | 'skipped' | 'rest';
  notes: string;
  perceived_effort?: number | null;
  exercises: WorkoutExercise[];
  created_at: string;
  updated_at: string;
}

export interface FitnessHabit {
  id: string;
  name: string;
  description: string;
  category: 'fitness' | 'health' | 'learning' | 'mindfulness' | 'productivity' | 'custom';
  target_per_week: number;
  reminder_time?: string | null;
  color: string;
  is_checklist_item: boolean;
  is_archived: boolean;
  created_at: string;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  log_date: string;
  completed: boolean;
  notes?: string;
}

export interface WorkoutPlanItem {
  id: string;
  day_of_week: number; // 0=Mon .. 6=Sun
  title: string;
  category: WorkoutCategory;
  target_duration_minutes: number;
  exercises: string[];
  is_recovery_day: boolean;
  notes: string;
}

export interface FitnessGoal {
  id: string;
  title: string;
  metric: 'sessions_per_week' | 'minutes_per_week' | 'habits_per_day' | 'streak_days' | 'custom';
  target_value: number;
  unit: string;
  status: 'active' | 'completed' | 'paused';
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
  proposed_actions?: ApprovalItem[];
}

export interface Conversation {
  id: string;
  title: string;
  updated_at: string;
}

export interface DailyPlanBlock {
  id: string;
  start: string;
  end: string;
  title: string;
  type: 'planning' | 'deep_work' | 'focus' | 'task' | 'break' | 'fitness';
}

export interface DailyPlan {
  id: string;
  plan_date: string;
  summary: string;
  focus_goal: string;
  blocks: DailyPlanBlock[];
  status: 'draft' | 'approved' | 'rejected' | 'applied';
  created_at: string;
}

export interface ApprovalItem {
  id: string;
  action_type:
    | 'create_task'
    | 'reschedule_task'
    | 'create_event'
    | 'create_workout'
    | 'create_habit'
    | 'create_reminder'
    | 'apply_daily_plan';
  title: string;
  summary: string;
  proposed_payload: Record<string, unknown>;
  edited_payload?: Record<string, unknown> | null;
  status: 'pending' | 'approved' | 'edited' | 'rejected' | 'executed';
  decision_note?: string | null;
  created_at: string;
  decided_at?: string | null;
}

export interface ActivityLog {
  id: string;
  entity_type: string;
  action: string;
  description: string;
  created_at: string;
}

export interface UserPreferences {
  full_name: string;
  role_label: string;
  weekly_workout_goal: number;
  daily_task_focus_limit: number;
  fitness_experience: 'beginner' | 'intermediate' | 'advanced';
  ai_require_approval: boolean;
  notifications_enabled: boolean;
}

export interface WorkspaceData {
  tasks: Task[];
  events: CalendarEvent[];
  notes: Note[];
  reminders: Reminder[];
  workouts: WorkoutSession[];
  habits: FitnessHabit[];
  habitLogs: HabitLog[];
  workoutPlan: WorkoutPlanItem[];
  fitnessGoals: FitnessGoal[];
  conversations: Conversation[];
  messages: ChatMessage[];
  dailyPlans: DailyPlan[];
  approvals: ApprovalItem[];
  activityLogs: ActivityLog[];
  preferences: UserPreferences;
  isDemoSeeded: boolean;
}
