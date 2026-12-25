import { format, subDays } from 'date-fns';
import type { WorkspaceData } from '@/types';

export function createEmptyWorkspace(name = 'TaskFlow User'): WorkspaceData {
  return {
    tasks: [],
    events: [],
    notes: [],
    reminders: [],
    workouts: [],
    habits: [],
    habitLogs: [],
    workoutPlan: [
      { id: 'wp-mon', day_of_week: 0, title: 'Upper Body Strength', category: 'Upper Body', target_duration_minutes: 50, exercises: [], is_recovery_day: false, notes: '' },
      { id: 'wp-tue', day_of_week: 1, title: 'Cardio & Core', category: 'Cardio', target_duration_minutes: 35, exercises: [], is_recovery_day: false, notes: '' },
      { id: 'wp-wed', day_of_week: 2, title: 'Active Recovery', category: 'Recovery', target_duration_minutes: 20, exercises: [], is_recovery_day: true, notes: 'Light stretching or walk.' },
      { id: 'wp-thu', day_of_week: 3, title: 'Lower Body Focus', category: 'Lower Body', target_duration_minutes: 50, exercises: [], is_recovery_day: false, notes: '' },
      { id: 'wp-fri', day_of_week: 4, title: 'Full Body Conditioning', category: 'Full Body', target_duration_minutes: 45, exercises: [], is_recovery_day: false, notes: '' },
      { id: 'wp-sat', day_of_week: 5, title: 'Mobility / Sports', category: 'Flexibility', target_duration_minutes: 30, exercises: [], is_recovery_day: false, notes: '' },
      { id: 'wp-sun', day_of_week: 6, title: 'Rest Day', category: 'Recovery', target_duration_minutes: 0, exercises: [], is_recovery_day: true, notes: 'Prioritize sleep and recovery.' },
    ],
    fitnessGoals: [],
    conversations: [
      { id: 'conv-default', title: 'Daily Planning & Fitness', updated_at: new Date().toISOString() },
    ],
    messages: [
      {
        id: 'msg-welcome',
        conversation_id: 'conv-default',
        role: 'assistant',
        content:
          'Welcome to **TaskFlow AI**! I can help plan your day, organize college & internship tasks, suggest balanced workouts, and summarize real progress. Any action that changes stored data will always wait for your review in the **Approval Center**.',
        created_at: new Date().toISOString(),
      },
    ],
    dailyPlans: [],
    approvals: [],
    activityLogs: [],
    preferences: {
      full_name: name,
      role_label: 'Student & Builder',
      weekly_workout_goal: 4,
      daily_task_focus_limit: 5,
      fitness_experience: 'intermediate',
      ai_require_approval: true,
      notifications_enabled: true,
    },
    isDemoSeeded: false,
  };
}

/**
 * Clearly labeled DEMO MODE seed dataset so users can explore charts, calendars,
 * streaks, and ML visualizations immediately before connecting Supabase.
 * Can be cleared to an empty workspace anytime in Settings.
 */
export function createDemoWorkspace(): WorkspaceData {
  const today = new Date();
  const iso = (daysAgo: number) => format(subDays(today, daysAgo), 'yyyy-MM-dd');
  const nowIso = today.toISOString();

  const habits = [
    { id: 'h-1', name: 'Morning Exercise', description: 'At least 20 min movement before classes', category: 'fitness' as const, target_per_week: 5, reminder_time: '07:00', color: '#717171', is_checklist_item: true, is_archived: false, created_at: nowIso },
    { id: 'h-2', name: 'Drink 2.5L Water', description: 'Steady hydration throughout the day', category: 'health' as const, target_per_week: 7, reminder_time: '10:00', color: '#939393', is_checklist_item: true, is_archived: false, created_at: nowIso },
    { id: 'h-3', name: 'Stretching & Mobility', description: '10–15 min cooldown or evening stretch', category: 'fitness' as const, target_per_week: 6, reminder_time: '20:00', color: '#10B981', is_checklist_item: true, is_archived: false, created_at: nowIso },
    { id: 'h-4', name: 'Coding Practice', description: 'DSA or side-project sprint', category: 'learning' as const, target_per_week: 5, reminder_time: '16:00', color: '#F59E0B', is_checklist_item: false, is_archived: false, created_at: nowIso },
    { id: 'h-5', name: 'Sleep Before 11:30 PM', description: 'Consistent wind-down routine', category: 'health' as const, target_per_week: 6, reminder_time: '23:00', color: '#EC4899', is_checklist_item: false, is_archived: false, created_at: nowIso },
  ];

  const habitLogs = [];
  for (let d = 0; d < 24; d++) {
    const dateStr = iso(d);
    if (d % 4 !== 3) habitLogs.push({ id: `hl-1-${d}`, habit_id: 'h-1', log_date: dateStr, completed: true });
    if (d % 6 !== 5) habitLogs.push({ id: `hl-2-${d}`, habit_id: 'h-2', log_date: dateStr, completed: true });
    if (d % 3 !== 2) habitLogs.push({ id: `hl-3-${d}`, habit_id: 'h-3', log_date: dateStr, completed: true });
    if (d % 2 === 0 || d < 3) habitLogs.push({ id: `hl-4-${d}`, habit_id: 'h-4', log_date: dateStr, completed: true });
    if (d % 5 !== 4) habitLogs.push({ id: `hl-5-${d}`, habit_id: 'h-5', log_date: dateStr, completed: true });
  }

  const workoutTemplates = [
    { title: 'Upper Body Push', category: 'Upper Body' as const, dur: 55, ex: [{ id: 'e1', name: 'Bench Press', muscle_group: 'Chest', sets: [{ set_number: 1, reps: 10, weight_kg: 50, completed: true }, { set_number: 2, reps: 8, weight_kg: 55, completed: true }] }, { id: 'e2', name: 'Overhead Press', muscle_group: 'Shoulders', sets: [{ set_number: 1, reps: 10, weight_kg: 30, completed: true }] }] },
    { title: 'Lower Body Strength', category: 'Lower Body' as const, dur: 50, ex: [{ id: 'e3', name: 'Barbell Squat', muscle_group: 'Legs', sets: [{ set_number: 1, reps: 8, weight_kg: 70, completed: true }, { set_number: 2, reps: 8, weight_kg: 75, completed: true }] }] },
    { title: 'Tempo Cardio Run', category: 'Cardio' as const, dur: 35, ex: [{ id: 'e4', name: 'Treadmill Intervals', muscle_group: 'Cardio', sets: [{ set_number: 1, reps: 1, weight_kg: 0, completed: true }] }] },
    { title: 'Full Body Functional', category: 'Full Body' as const, dur: 45, ex: [{ id: 'e5', name: 'Deadlift', muscle_group: 'Posterior Chain', sets: [{ set_number: 1, reps: 6, weight_kg: 80, completed: true }] }] },
    { title: 'Active Recovery & Yoga', category: 'Recovery' as const, dur: 25, ex: [] },
  ];

  const workouts = [];
  for (let d = 0; d < 24; d++) {
    if (d === 0) {
      workouts.push({
        id: `wk-${d}`,
        title: workoutTemplates[0].title,
        workout_date: iso(d),
        category: workoutTemplates[0].category,
        duration_minutes: workoutTemplates[0].dur,
        gym_attended: true,
        is_rest_day: false,
        status: 'completed' as const,
        notes: 'Demo workout session — crisp form and steady tempo.',
        perceived_effort: 7,
        exercises: workoutTemplates[0].ex,
        created_at: nowIso,
        updated_at: nowIso,
      });
    } else if (d % 3 === 0) {
      workouts.push({
        id: `wk-${d}`,
        title: 'Scheduled Rest & Recovery',
        workout_date: iso(d),
        category: 'Recovery' as const,
        duration_minutes: 0,
        gym_attended: false,
        is_rest_day: true,
        status: 'rest' as const,
        notes: 'Rest day for muscle recovery and sleep.',
        perceived_effort: 2,
        exercises: [],
        created_at: nowIso,
        updated_at: nowIso,
      });
    } else if (d % 2 === 1 || d === 4 || d === 10) {
      const tpl = workoutTemplates[d % 4];
      workouts.push({
        id: `wk-${d}`,
        title: tpl.title,
        workout_date: iso(d),
        category: tpl.category,
        duration_minutes: tpl.dur,
        gym_attended: true,
        is_rest_day: false,
        status: 'completed' as const,
        notes: 'Consistent energy throughout session.',
        perceived_effort: 7,
        exercises: tpl.ex,
        created_at: nowIso,
        updated_at: nowIso,
      });
    }
  }

  const tasks = [
    { id: 't-1', title: 'Complete internship API integration PR', description: 'Finalize auth error handling and add unit tests.', status: 'in_progress' as const, priority: 'high' as const, category: 'internship', due_date: iso(0), completed_at: null, estimated_minutes: 90, recurrence: 'none' as const, created_at: nowIso, updated_at: nowIso },
    { id: 't-2', title: 'Review DBMS lecture notes (Indexing)', description: 'Prepare summary sheet before lab quiz.', status: 'todo' as const, priority: 'medium' as const, category: 'college', due_date: iso(0), completed_at: null, estimated_minutes: 45, recurrence: 'none' as const, created_at: nowIso, updated_at: nowIso },
    { id: 't-3', title: 'Submit weekly standup update', description: 'Share progress blockers and goals with mentor.', status: 'done' as const, priority: 'medium' as const, category: 'internship', due_date: iso(0), completed_at: nowIso, estimated_minutes: 15, recurrence: 'weekly' as const, created_at: nowIso, updated_at: nowIso },
    { id: 't-4', title: 'Solve 3 graph traversal problems', description: 'BFS / DFS / Dijkstra practice.', status: 'done' as const, priority: 'high' as const, category: 'learning', due_date: iso(0), completed_at: nowIso, estimated_minutes: 60, recurrence: 'daily' as const, created_at: nowIso, updated_at: nowIso },
    { id: 't-5', title: 'Draft ML capstone milestone slides', description: 'Outline dataset pipeline and evaluation metrics.', status: 'todo' as const, priority: 'urgent' as const, category: 'college', due_date: format(subDays(today, -2), 'yyyy-MM-dd'), completed_at: null, estimated_minutes: 75, recurrence: 'none' as const, created_at: nowIso, updated_at: nowIso },
    { id: 't-6', title: 'Prep gym bag & meal container', description: 'Keep evening schedule frictionless.', status: 'done' as const, priority: 'low' as const, category: 'personal', due_date: iso(0), completed_at: nowIso, estimated_minutes: 20, recurrence: 'daily' as const, created_at: nowIso, updated_at: nowIso },
    // Historical completed tasks for real ML charts
    ...Array.from({ length: 18 }, (_, i) => ({
      id: `t-hist-${i}`,
      title: `Completed study/work block #${i + 1}`,
      description: 'Demo historical task record',
      status: 'done' as const,
      priority: (i % 3 === 0 ? 'high' : 'medium') as 'high' | 'medium',
      category: i % 2 === 0 ? 'internship' : 'college',
      due_date: iso(i + 1),
      completed_at: `${iso(i + 1)}T17:00:00Z`,
      estimated_minutes: 45,
      recurrence: 'none' as const,
      created_at: `${iso(i + 1)}T09:00:00Z`,
      updated_at: `${iso(i + 1)}T17:00:00Z`,
    })),
  ];

  const todayStr = iso(0);
  const events = [
    { id: 'ev-1', title: 'Algorithms Lecture', description: 'Dynamic programming recitation', event_type: 'college' as const, start_time: `${todayStr}T09:30:00`, end_time: `${todayStr}T11:00:00`, location: 'Hall B-204', color: '#717171' },
    { id: 'ev-2', title: 'Internship Standup & Pairing', description: 'Frontend API review with team', event_type: 'internship' as const, start_time: `${todayStr}T14:00:00`, end_time: `${todayStr}T15:30:00`, location: 'Remote / Meet', color: '#939393' },
    { id: 'ev-3', title: 'Upper Body Strength Session', description: 'Planned compound lifts + cooldown', event_type: 'workout' as const, start_time: `${todayStr}T18:00:00`, end_time: `${todayStr}T19:00:00`, location: 'Campus Gym', color: '#10B981' },
  ];

  const notes = [
    {
      id: 'n-1',
      title: 'Internship Sprint Notes',
      content: '- Finish Supabase RLS migration verification\n- [ ] Add loading skeletons to report cards\n- Coordinate staging env keys with team lead\n- Check monthly CSV export formatting in Excel',
      tags: ['internship', 'backend'],
      is_pinned: true,
      ai_summary: 'Key sprint priorities: verify Supabase RLS policies, polish report skeletons, and validate staging configuration.',
      action_items: ['Add loading skeletons to report cards', 'Check monthly CSV export formatting in Excel'],
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'n-2',
      title: 'Balanced Training Notes',
      content: 'Focus on progressive consistency rather than chasing max lifts every week. Keep 1–2 recovery days scheduled so energy stays high for college exams.',
      tags: ['fitness', 'recovery'],
      is_pinned: false,
      ai_summary: 'Prioritize steady consistency and scheduled recovery days alongside exams.',
      action_items: ['Schedule 1–2 recovery days each week'],
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const reminders = [
    { id: 'r-1', title: 'Hydrate before afternoon lecture', description: 'Refill 750ml bottle', reminder_type: 'habit' as const, remind_at: `${todayStr}T13:30:00`, recurrence: 'daily' as const, is_completed: false, is_active: true },
    { id: 'r-2', title: 'Gym session check-in', description: 'Upper Body Strength at 6:00 PM', reminder_type: 'workout' as const, remind_at: `${todayStr}T17:45:00`, recurrence: 'weekdays' as const, is_completed: false, is_active: true },
    { id: 'r-3', title: 'Review DBMS quiz objectives', description: 'B+ Trees & Hash Indexing', reminder_type: 'task' as const, remind_at: `${format(subDays(today, -1), 'yyyy-MM-dd')}T09:00:00`, recurrence: 'none' as const, is_completed: false, is_active: true },
  ];

  const approvals = [
    {
      id: 'ap-1',
      action_type: 'create_task' as const,
      title: 'Schedule exam prep focus block',
      summary: 'AI noticed an upcoming milestone deadline and proposed adding a 60-minute prep task.',
      proposed_payload: {
        title: 'Practice ML capstone presentation Q&A',
        priority: 'high',
        category: 'college',
        due_date: format(subDays(today, -1), 'yyyy-MM-dd'),
        estimated_minutes: 60,
      },
      status: 'pending' as const,
      created_at: nowIso,
    },
  ];

  return {
    tasks,
    events,
    notes,
    reminders,
    workouts,
    habits,
    habitLogs,
    workoutPlan: [
      { id: 'wp-mon', day_of_week: 0, title: 'Upper Body Push', category: 'Upper Body', target_duration_minutes: 50, exercises: ['Bench Press 3×8', 'Overhead Press 3×10', 'Tricep Pushdown 3×12'], is_recovery_day: false, notes: 'Controlled eccentric.' },
      { id: 'wp-tue', day_of_week: 1, title: 'Cardio & Core', category: 'Cardio', target_duration_minutes: 35, exercises: ['Zone 2 Run 25m', 'Plank 3×45s', 'Dead Bug 3×10'], is_recovery_day: false, notes: 'Keep pace conversational.' },
      { id: 'wp-wed', day_of_week: 2, title: 'Active Recovery', category: 'Recovery', target_duration_minutes: 20, exercises: ['Hip Mobility Flow', 'Hamstring Stretch', 'Easy Walk'], is_recovery_day: true, notes: 'Rest & recharge mid-week.' },
      { id: 'wp-thu', day_of_week: 3, title: 'Lower Body Strength', category: 'Lower Body', target_duration_minutes: 50, exercises: ['Squat 3×8', 'Romanian Deadlift 3×10', 'Walking Lunges 2×12'], is_recovery_day: false, notes: 'Warm up ankles & hips.' },
      { id: 'wp-fri', day_of_week: 4, title: 'Full Body Conditioning', category: 'Full Body', target_duration_minutes: 45, exercises: ['Pull-ups / Lat Pulldown 3×8', 'Dumbbell Row 3×10', 'Farmer Carry 3×40m'], is_recovery_day: false, notes: '' },
      { id: 'wp-sat', day_of_week: 5, title: 'Sports / Flexibility', category: 'Sports', target_duration_minutes: 40, exercises: ['Badminton / Basketball / Brisk Walk'], is_recovery_day: false, notes: 'Enjoyable movement.' },
      { id: 'wp-sun', day_of_week: 6, title: 'Full Rest Day', category: 'Recovery', target_duration_minutes: 0, exercises: [], is_recovery_day: true, notes: 'Sleep and meal prep.' },
    ],
    fitnessGoals: [
      { id: 'fg-1', title: 'Complete 4 workouts weekly', metric: 'sessions_per_week', target_value: 4, unit: 'sessions', status: 'active' },
      { id: 'fg-2', title: 'Reach 180 active minutes weekly', metric: 'minutes_per_week', target_value: 180, unit: 'min', status: 'active' },
    ],
    conversations: [
      { id: 'conv-default', title: 'Daily Planning & Fitness', updated_at: nowIso },
    ],
    messages: [
      {
        id: 'msg-welcome',
        conversation_id: 'conv-default',
        role: 'assistant',
        content:
          'Welcome to **TaskFlow AI** *(Demo Mode)*. Ask me to *create a task*, *plan today\'s schedule*, *suggest a balanced workout*, or *summarize your fitness & productivity progress*. All changes go through the **Approval Center** first.',
        created_at: nowIso,
      },
    ],
    dailyPlans: [],
    approvals,
    activityLogs: [
      { id: 'al-1', entity_type: 'workout', action: 'completed', description: 'Logged Upper Body Push (55m)', created_at: nowIso },
      { id: 'al-2', entity_type: 'task', action: 'completed', description: 'Completed "Solve 3 graph traversal problems"', created_at: nowIso },
      { id: 'al-3', entity_type: 'approval', action: 'queued', description: 'AI proposed "Practice ML capstone presentation Q&A"', created_at: nowIso },
    ],
    preferences: {
      full_name: 'Alex',
      role_label: 'CS Student & Software Intern',
      weekly_workout_goal: 4,
      daily_task_focus_limit: 5,
      fitness_experience: 'intermediate',
      ai_require_approval: true,
      notifications_enabled: true,
    },
    isDemoSeeded: true,
  };
}
