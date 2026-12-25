import {
  format,
  getDaysInMonth,
  parseISO,
  subDays,
  addDays,
  startOfWeek,
  endOfWeek,
  isWithinInterval,
  isSameDay,
  getDay,
} from 'date-fns';
import type { FitnessHabit, HabitLog, Task, WorkoutSession } from '@/types';

export interface DailyReportRow {
  day: string;
  date: string;
  workouts: number;
  duration: number;
  habits: number;
  tasksCompleted: number;
}

export interface WeeklyComparisonRow {
  week: string;
  range: string;
  sessions: number;
  duration: number;
  habits: number;
  tasks: number;
}

export interface HabitPerformanceRow {
  habitId: string;
  name: string;
  completed: number;
  expected: number;
  completionPct: number;
  color: string;
  streak: number;
}

export interface MonthlyReportData {
  month: string;
  hasData: boolean;
  summary: {
    totalSessions: number;
    totalDurationMinutes: number;
    avgDurationMinutes: number;
    completionRate: number;
    activeDays: number;
    restDays: number;
    habitCompletionRate: number;
    topCategory: string | null;
    bestStreakDays: number;
  };
  dailySeries: DailyReportRow[];
  weeklySeries: WeeklyComparisonRow[];
  habitPerformance: HabitPerformanceRow[];
  categoryBreakdown: { category: string; sessions: number }[];
}

export interface MLInsightCard {
  type: 'positive' | 'info' | 'warning';
  title: string;
  body: string;
}

export interface MLAnalysisResult {
  sampleSizeDays: number;
  activeDays: number;
  sufficientData: boolean;
  note: string;
  source: 'backend-sklearn' | 'client-analytics';
  trendSeries: {
    date: string;
    label: string;
    actual: number;
    movingAverage: number;
    tasks: number;
    workouts: number;
    habits: number;
  }[];
  forecastSeries: {
    date: string;
    label: string;
    predicted: number;
  }[];
  models: {
    movingAverage: { available: boolean; sampleSize?: number; confidence?: number; reason?: string; limitation?: string };
    weeklyForecast: { available: boolean; sampleSize?: number; r2?: number; confidence?: number; reason?: string; limitation?: string; model?: string };
    clustering: {
      available: boolean;
      clusters?: { label: string; days: number; avgTasks: number; avgWorkouts: number; avgHabits: number }[];
      reason?: string;
      limitation?: string;
    };
    anomalyDetection: {
      available: boolean;
      anomalies?: { date: string; activityScore: number; tasks: number; workouts: number }[];
      reason?: string;
      limitation?: string;
    };
    habitClassifier: {
      available: boolean;
      predictions?: { habitId: string; name: string; completionProbability: number; currentStreak: number }[];
      reason?: string;
      limitation?: string;
    };
  };
  insights: MLInsightCard[];
}

export function getHabitStreak(habitId: string, logs: HabitLog[]): number {
  const completedDates = new Set(
    logs.filter((l) => l.habit_id === habitId && l.completed).map((l) => l.log_date.slice(0, 10))
  );
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const key = format(subDays(today, i), 'yyyy-MM-dd');
    if (completedDates.has(key)) {
      streak++;
    } else if (i === 0) {
      // Allow today not yet checked without breaking yesterday's active streak
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function getWorkoutStreak(workouts: WorkoutSession[]): number {
  const activeDates = new Set(
    workouts
      .filter((w) => w.status === 'completed' && !w.is_rest_day)
      .map((w) => w.workout_date.slice(0, 10))
  );
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const key = format(subDays(today, i), 'yyyy-MM-dd');
    if (activeDates.has(key)) {
      streak++;
    } else if (i === 0) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function getWeeklyWorkoutStats(workouts: WorkoutSession[]) {
  const now = new Date();
  const start = startOfWeek(now, { weekStartsOn: 1 });
  const end = endOfWeek(now, { weekStartsOn: 1 });
  const completed = workouts.filter((w) => {
    if (w.status !== 'completed' || w.is_rest_day) return false;
    const d = parseISO(w.workout_date);
    return isWithinInterval(d, { start, end });
  });
  const totalMinutes = completed.reduce((acc, w) => acc + (w.duration_minutes || 0), 0);
  const daily = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    const dayWorkouts = completed.filter((w) => isSameDay(parseISO(w.workout_date), d));
    return {
      day: format(d, 'EEE'),
      date: format(d, 'yyyy-MM-dd'),
      sessions: dayWorkouts.length,
      minutes: dayWorkouts.reduce((acc, w) => acc + (w.duration_minutes || 0), 0),
    };
  });
  return { sessions: completed.length, totalMinutes, daily };
}

export function computeMonthlyReport(
  month: string,
  workouts: WorkoutSession[],
  habits: FitnessHabit[],
  habitLogs: HabitLog[],
  tasks: Task[]
): MonthlyReportData {
  const [yearStr, monStr] = month.split('-');
  const year = Number(yearStr);
  const mon = Number(monStr);
  const refDate = new Date(year, mon - 1, 1);
  const daysInMonth = getDaysInMonth(refDate);

  const monthWorkouts = workouts.filter((w) => w.workout_date.startsWith(month));
  const completed = monthWorkouts.filter((w) => w.status === 'completed' && !w.is_rest_day);
  const restDaysSet = new Set(
    monthWorkouts.filter((w) => w.is_rest_day || w.status === 'rest').map((w) => w.workout_date.slice(0, 10))
  );
  const nonRest = monthWorkouts.filter((w) => !w.is_rest_day);

  const totalSessions = completed.length;
  const totalDurationMinutes = completed.reduce((s, w) => s + (w.duration_minutes || 0), 0);
  const avgDurationMinutes = totalSessions ? Math.round((totalDurationMinutes / totalSessions) * 10) / 10 : 0;
  const completionRate = nonRest.length ? Math.round((totalSessions / nonRest.length) * 1000) / 10 : 0;

  const activeDayNums = Array.from(
    new Set(completed.map((w) => Number(w.workout_date.slice(8, 10))))
  ).sort((a, b) => a - b);

  let bestStreak = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of activeDayNums) {
    run = prev !== null && d === prev + 1 ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    prev = d;
  }

  const catCounts = new Map<string, number>();
  completed.forEach((w) => catCounts.set(w.category, (catCounts.get(w.category) ?? 0) + 1));
  const categoryBreakdown = Array.from(catCounts.entries())
    .map(([category, sessions]) => ({ category, sessions }))
    .sort((a, b) => b.sessions - a.sessions);

  const monthHabitLogs = habitLogs.filter((l) => l.completed && l.log_date.startsWith(month));
  const dailySeries: DailyReportRow[] = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1;
    const dateKey = `${month}-${String(dayNum).padStart(2, '0')}`;
    const dw = completed.filter((w) => w.workout_date.slice(0, 10) === dateKey);
    const dh = monthHabitLogs.filter((l) => l.log_date.slice(0, 10) === dateKey);
    const dt = tasks.filter((t) => {
      if (t.status !== 'done') return false;
      const ref = (t.completed_at ?? t.due_date ?? '').slice(0, 10);
      return ref === dateKey;
    });
    return {
      day: String(dayNum),
      date: dateKey,
      workouts: dw.length,
      duration: dw.reduce((s, w) => s + (w.duration_minutes || 0), 0),
      habits: dh.length,
      tasksCompleted: dt.length,
    };
  });

  const weeklySeries: WeeklyComparisonRow[] = [];
  for (let w = 0; w < 5; w++) {
    const start = w * 7 + 1;
    if (start > daysInMonth) break;
    const end = Math.min(start + 6, daysInMonth);
    const slice = dailySeries.filter((r) => Number(r.day) >= start && Number(r.day) <= end);
    weeklySeries.push({
      week: `Wk ${w + 1}`,
      range: `${start}-${end}`,
      sessions: slice.reduce((s, r) => s + r.workouts, 0),
      duration: slice.reduce((s, r) => s + r.duration, 0),
      habits: slice.reduce((s, r) => s + r.habits, 0),
      tasks: slice.reduce((s, r) => s + r.tasksCompleted, 0),
    });
  }

  const now = new Date();
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() + 1 === mon;
  const elapsedDays = isCurrentMonth ? now.getDate() : daysInMonth;

  const activeHabits = habits.filter((h) => !h.is_archived);
  const habitPerformance: HabitPerformanceRow[] = activeHabits.map((h) => {
    const done = monthHabitLogs.filter((l) => l.habit_id === h.id).length;
    const expected = Math.max(1, Math.round((h.target_per_week / 7) * Math.max(1, elapsedDays)));
    return {
      habitId: h.id,
      name: h.name,
      completed: done,
      expected,
      completionPct: Math.min(100, Math.round((done / expected) * 1000) / 10),
      color: h.color,
      streak: getHabitStreak(h.id, habitLogs),
    };
  });

  const habitCompletionRate = habitPerformance.length
    ? Math.round((habitPerformance.reduce((s, h) => s + h.completionPct, 0) / habitPerformance.length) * 10) / 10
    : 0;

  return {
    month,
    hasData: monthWorkouts.length > 0 || monthHabitLogs.length > 0 || dailySeries.some((d) => d.tasksCompleted > 0),
    summary: {
      totalSessions,
      totalDurationMinutes,
      avgDurationMinutes,
      completionRate,
      activeDays: activeDayNums.length,
      restDays: restDaysSet.size,
      habitCompletionRate,
      topCategory: categoryBreakdown[0]?.category ?? null,
      bestStreakDays: bestStreak,
    },
    dailySeries,
    weeklySeries,
    habitPerformance,
    categoryBreakdown,
  };
}

export function getAvailableMonths(workouts: WorkoutSession[], habitLogs: HabitLog[], tasks: Task[]): string[] {
  const set = new Set<string>();
  const nowMonth = format(new Date(), 'yyyy-MM');
  set.add(nowMonth);
  workouts.forEach((w) => w.workout_date && set.add(w.workout_date.slice(0, 7)));
  habitLogs.forEach((l) => l.log_date && set.add(l.log_date.slice(0, 7)));
  tasks.forEach((t) => {
    const ref = t.completed_at ?? t.due_date;
    if (ref) set.add(ref.slice(0, 7));
  });
  return Array.from(set).sort().reverse();
}

export function computeYearlySeries(
  year: number,
  workouts: WorkoutSession[],
  habitLogs: HabitLog[],
  tasks: Task[]
) {
  return Array.from({ length: 12 }, (_, idx) => {
    const month = `${year}-${String(idx + 1).padStart(2, '0')}`;
    const label = format(new Date(year, idx, 1), 'MMM');
    const sessions = workouts.filter(
      (w) => w.workout_date.startsWith(month) && w.status === 'completed' && !w.is_rest_day
    ).length;
    const duration = workouts
      .filter((w) => w.workout_date.startsWith(month) && w.status === 'completed' && !w.is_rest_day)
      .reduce((s, w) => s + (w.duration_minutes || 0), 0);
    const habits = habitLogs.filter((l) => l.log_date.startsWith(month) && l.completed).length;
    const tasksCompleted = tasks.filter(
      (t) => t.status === 'done' && (t.completed_at ?? t.due_date ?? '').startsWith(month)
    ).length;
    return { month, label, sessions, duration, habits, tasks: tasksCompleted };
  });
}

export function computeClientMLAnalysis(
  tasks: Task[],
  workouts: WorkoutSession[],
  habits: FitnessHabit[],
  habitLogs: HabitLog[]
): MLAnalysisResult {
  const dateStrings: string[] = [];
  tasks.forEach((t) => {
    const d = (t.completed_at ?? t.due_date ?? '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) dateStrings.push(d);
  });
  workouts.forEach((w) => dateStrings.push(w.workout_date.slice(0, 10)));
  habitLogs.forEach((l) => dateStrings.push(l.log_date.slice(0, 10)));

  const models: MLAnalysisResult['models'] = {
    movingAverage: { available: false, reason: 'Requires at least 7 days of historical records.' },
    weeklyForecast: { available: false, reason: 'Requires at least 14 days of historical records.' },
    clustering: { available: false, reason: 'Requires at least 14 days of varied activity.' },
    anomalyDetection: { available: false, reason: 'Requires at least 14 days of historical records.' },
    habitClassifier: { available: false, reason: 'Requires at least 20 labeled habit log days.' },
  };

  if (dateStrings.length === 0) {
    return {
      sampleSizeDays: 0,
      activeDays: 0,
      sufficientData: false,
      note: 'No historical productivity or fitness records yet. Add tasks, workouts, and habits to unlock real analytics.',
      source: 'client-analytics',
      trendSeries: [],
      forecastSeries: [],
      models,
      insights: [],
    };
  }

  dateStrings.sort();
  const minDate = parseISO(dateStrings[0]);
  const today = new Date();
  const rawDiff = Math.max(1, Math.round((today.getTime() - minDate.getTime()) / 86_400_000) + 1);
  const totalDays = Math.min(rawDiff, 90);
  const startDate = subDays(today, totalDays - 1);

  const activeHabits = habits.filter((h) => !h.is_archived);
  const habitCount = Math.max(1, activeHabits.length);

  const daily = Array.from({ length: totalDays }, (_, i) => {
    const d = addDays(startDate, i);
    const key = format(d, 'yyyy-MM-dd');
    const tasksDone = tasks.filter(
      (t) => t.status === 'done' && (t.completed_at ?? t.due_date ?? '').slice(0, 10) === key
    ).length;
    const wk = workouts.filter(
      (w) => w.workout_date.slice(0, 10) === key && w.status === 'completed' && !w.is_rest_day
    );
    const hb = habitLogs.filter((l) => l.log_date.slice(0, 10) === key && l.completed).length;
    const score = Math.min(
      100,
      Math.round((Math.min(tasksDone, 10) * 6 + Math.min(wk.length, 2) * 20 + Math.min(hb / habitCount, 1) * 20) * 10) / 10
    );
    return {
      date: key,
      label: format(d, 'MMM d'),
      weekday: getDay(d),
      tasks: tasksDone,
      workouts: wk.length,
      minutes: wk.reduce((s, w) => s + (w.duration_minutes || 0), 0),
      habits: hb,
      actual: score,
    };
  });

  const activeDays = daily.filter((d) => d.actual > 0).length;

  const trendSeries = daily.slice(-30).map((row, _, arr) => {
    const fullIdx = daily.findIndex((d) => d.date === row.date);
    const windowSlice = daily.slice(Math.max(0, fullIdx - 6), fullIdx + 1);
    const ma = Math.round((windowSlice.reduce((s, x) => s + x.actual, 0) / windowSlice.length) * 10) / 10;
    return {
      date: row.date,
      label: row.label,
      actual: row.actual,
      movingAverage: ma,
      tasks: row.tasks,
      workouts: row.workouts,
      habits: row.habits,
    };
  });

  if (totalDays >= 7) {
    models.movingAverage = {
      available: true,
      sampleSize: totalDays,
      confidence: Math.round(Math.min(0.92, 0.55 + totalDays / 120) * 100) / 100,
      limitation: 'Smooths daily variance over 7 days but lags abrupt schedule changes.',
    };
  }

  let forecastSeries: MLAnalysisResult['forecastSeries'] = [];
  if (totalDays >= 14) {
    const n = daily.length;
    const meanX = (n - 1) / 2;
    const meanY = daily.reduce((s, d) => s + d.actual, 0) / n;
    let num = 0;
    let den = 0;
    daily.forEach((d, idx) => {
      num += (idx - meanX) * (d.actual - meanY);
      den += (idx - meanX) ** 2;
    });
    const slope = den > 0 ? num / den : 0;
    const intercept = meanY - slope * meanX;
    const ssTot = daily.reduce((s, d) => s + (d.actual - meanY) ** 2, 0);
    const ssRes = daily.reduce((s, d, idx) => s + (d.actual - (intercept + slope * idx)) ** 2, 0);
    const r2 = ssTot > 0 ? Math.max(0, 1 - ssRes / ssTot) : 0;

    // Weekday mean adjustment
    const weekdayMeans = Array.from({ length: 7 }, (_, wd) => {
      const vals = daily.filter((d) => d.weekday === wd).map((d) => d.actual);
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : meanY;
    });

    forecastSeries = Array.from({ length: 7 }, (_, h) => {
      const future = addDays(today, h + 1);
      const trendPred = intercept + slope * (n + h);
      const wdAdj = weekdayMeans[getDay(future)] - meanY;
      const blended = Math.max(0, Math.min(100, Math.round((trendPred + wdAdj * 0.4) * 10) / 10));
      return {
        date: format(future, 'yyyy-MM-dd'),
        label: format(future, 'EEE d'),
        predicted: blended,
      };
    });

    models.weeklyForecast = {
      available: true,
      model: 'Linear Trend + Weekday Seasonality (FastAPI uses Ridge Regression)',
      sampleSize: totalDays,
      r2: Math.round(r2 * 1000) / 1000,
      confidence: Math.round(Math.max(0.3, Math.min(0.82, 0.35 + r2 * 0.45)) * 100) / 100,
      limitation: 'Cannot predict exams, travel, illness, or planned recovery weeks.',
    };

    // Simple 3-tier activity clustering by score quantile
    const high = daily.filter((d) => d.actual >= 55);
    const balanced = daily.filter((d) => d.actual >= 25 && d.actual < 55);
    const light = daily.filter((d) => d.actual < 25);
    const summarize = (label: string, rows: typeof daily) => ({
      label,
      days: rows.length,
      avgTasks: rows.length ? Math.round((rows.reduce((s, r) => s + r.tasks, 0) / rows.length) * 10) / 10 : 0,
      avgWorkouts: rows.length ? Math.round((rows.reduce((s, r) => s + r.workouts, 0) / rows.length) * 100) / 100 : 0,
      avgHabits: rows.length ? Math.round((rows.reduce((s, r) => s + r.habits, 0) / rows.length) * 10) / 10 : 0,
    });
    models.clustering = {
      available: true,
      clusters: [summarize('High Momentum', high), summarize('Balanced', balanced), summarize('Light / Recovery', light)],
      limitation: 'Groups past activity patterns without penalizing intentional rest days.',
    };

    // Z-score anomaly detection
    const std = Math.sqrt(ssTot / n);
    if (std > 0) {
      const anomalies = daily
        .filter((d) => Math.abs(d.actual - meanY) >= std * 1.65)
        .slice(-5)
        .map((d) => ({ date: d.date, activityScore: d.actual, tasks: d.tasks, workouts: d.workouts }));
      models.anomalyDetection = {
        available: true,
        anomalies,
        limitation: 'Highlights unusual spikes/drops vs. your own baseline; never a health claim.',
      };
    }
  }

  if (totalDays >= 14 && activeHabits.length > 0 && habitLogs.length >= 10) {
    const preds = activeHabits.map((h) => {
      const recent = daily.slice(-14).filter((d) =>
        habitLogs.some((l) => l.habit_id === h.id && l.completed && l.log_date.slice(0, 10) === d.date)
      ).length;
      const streak = getHabitStreak(h.id, habitLogs);
      const prob = Math.max(10, Math.min(95, Math.round((recent / 14) * 75 + Math.min(streak, 7) * 3)));
      return { habitId: h.id, name: h.name, completionProbability: prob, currentStreak: streak };
    });
    models.habitClassifier = {
      available: true,
      predictions: preds.sort((a, b) => b.completionProbability - a.completionProbability),
      limitation: 'Estimated from recent consistency & streak length only (Logistic Regression available via FastAPI).',
    };
  }

  // Grounded insights
  const insights: MLInsightCard[] = [];
  if (totalDays >= 14) {
    const recent7 = daily.slice(-7);
    const prev7 = daily.slice(-14, -7);
    const rw = recent7.reduce((s, d) => s + d.workouts, 0);
    const pw = prev7.reduce((s, d) => s + d.workouts, 0);
    if (rw > pw) {
      insights.push({
        type: 'positive',
        title: 'Workout consistency improved',
        body: `You completed ${rw} workout session(s) in the last 7 days compared with ${pw} the previous week.`,
      });
    } else if (rw < pw) {
      insights.push({
        type: 'info',
        title: 'Activity dipped compared with last week',
        body: `You logged ${rw} session(s) this week vs. ${pw} last week. Planning shorter, manageable sessions or intentional recovery can help maintain momentum.`,
      });
    }

    const rh = recent7.reduce((s, d) => s + d.habits, 0);
    const ph = prev7.reduce((s, d) => s + d.habits, 0);
    if (rh > ph) {
      insights.push({
        type: 'positive',
        title: 'Stronger habit completion',
        body: `You completed ${rh} habit check-in(s) in the past 7 days, up from ${ph} the week before.`,
      });
    }
  }

  if (activeHabits.length > 0 && habitLogs.length > 0) {
    const ranked = activeHabits
      .map((h) => ({
        h,
        count: habitLogs.filter((l) => l.habit_id === h.id && l.completed).length,
      }))
      .sort((a, b) => b.count - a.count);
    if (ranked[0]?.count > 0) {
      insights.push({
        type: 'positive',
        title: 'Most consistent activity',
        body: `"${ranked[0].h.name}" leads your records with ${ranked[0].count} completed check-ins.`,
      });
    }
  }

  if (insights.length === 0) {
    insights.push({
      type: 'info',
      title: 'Building your personal baseline',
      body: `Currently analyzing ${totalDays} day(s) of records (${activeDays} active). Keep logging to unlock trend comparisons and forecasting.`,
    });
  }

  return {
    sampleSizeDays: totalDays,
    activeDays,
    sufficientData: totalDays >= 14,
    note: 'Actual recorded values are visually separated from forecasts. TaskFlow AI never makes medical diagnoses or predicts body weight/appearance.',
    source: 'client-analytics',
    trendSeries,
    forecastSeries,
    models,
    insights,
  };
}
