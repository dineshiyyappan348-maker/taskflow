import { describe, expect, it } from 'vitest';
import { format, subDays } from 'date-fns';
import {
  computeClientMLAnalysis,
  computeMonthlyReport,
  getHabitStreak,
  getWorkoutStreak,
} from './analytics';
import type { FitnessHabit, HabitLog, Task, WorkoutSession } from '@/types';

const nowIso = new Date().toISOString();

describe('TaskFlow AI analytics engine', () => {
  it('does not fabricate ML predictions when there is no history', () => {
    const res = computeClientMLAnalysis([], [], [], []);
    expect(res.sufficientData).toBe(false);
    expect(res.sampleSizeDays).toBe(0);
    expect(res.forecastSeries).toHaveLength(0);
    expect(res.models.weeklyForecast.available).toBe(false);
  });

  it('computes accurate monthly report aggregates from real workout records', () => {
    const workouts: WorkoutSession[] = [
      {
        id: 'w1',
        title: 'Push Day',
        workout_date: '2026-12-01',
        category: 'Upper Body',
        duration_minutes: 50,
        gym_attended: true,
        is_rest_day: false,
        status: 'completed',
        notes: '',
        exercises: [],
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        id: 'w2',
        title: 'Rest Day',
        workout_date: '2026-12-02',
        category: 'Recovery',
        duration_minutes: 0,
        gym_attended: false,
        is_rest_day: true,
        status: 'rest',
        notes: '',
        exercises: [],
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        id: 'w3',
        title: 'Cardio Run',
        workout_date: '2026-12-03',
        category: 'Cardio',
        duration_minutes: 40,
        gym_attended: true,
        is_rest_day: false,
        status: 'completed',
        notes: '',
        exercises: [],
        created_at: nowIso,
        updated_at: nowIso,
      },
    ];
    const report = computeMonthlyReport('2026-12', workouts, [], [], []);
    expect(report.summary.totalSessions).toBe(2);
    expect(report.summary.totalDurationMinutes).toBe(90);
    expect(report.summary.avgDurationMinutes).toBe(45);
    expect(report.summary.activeDays).toBe(2);
    expect(report.summary.restDays).toBe(1);
    expect(report.dailySeries).toHaveLength(31);
  });

  it('computes habit and workout streaks accurately', () => {
    const today = new Date();
    const logs: HabitLog[] = [0, 1, 2, 3].map((d) => ({
      id: `l-${d}`,
      habit_id: 'h1',
      log_date: format(subDays(today, d), 'yyyy-MM-dd'),
      completed: true,
    }));
    expect(getHabitStreak('h1', logs)).toBe(4);

    const workouts: WorkoutSession[] = [0, 1, 2].map((d) => ({
      id: `w-${d}`,
      title: 'Session',
      workout_date: format(subDays(today, d), 'yyyy-MM-dd'),
      category: 'Strength Training',
      duration_minutes: 45,
      gym_attended: true,
      is_rest_day: false,
      status: 'completed',
      notes: '',
      exercises: [],
      created_at: nowIso,
      updated_at: nowIso,
    }));
    expect(getWorkoutStreak(workouts)).toBe(3);
  });

  it('unlocks moving average and weekly forecast when >= 14 days of real history exist', () => {
    const today = new Date();
    const tasks: Task[] = Array.from({ length: 20 }, (_, i) => ({
      id: `t-${i}`,
      title: `Task ${i}`,
      description: '',
      status: 'done',
      priority: 'medium',
      category: 'college',
      due_date: format(subDays(today, i), 'yyyy-MM-dd'),
      completed_at: `${format(subDays(today, i), 'yyyy-MM-dd')}T12:00:00Z`,
      recurrence: 'none',
      created_at: nowIso,
      updated_at: nowIso,
    }));
    const habits: FitnessHabit[] = [
      { id: 'h1', name: 'Water', description: '', category: 'health', target_per_week: 7, color: '#939393', is_checklist_item: true, is_archived: false, created_at: nowIso },
    ];
    const logs: HabitLog[] = Array.from({ length: 16 }, (_, i) => ({
      id: `hl-${i}`,
      habit_id: 'h1',
      log_date: format(subDays(today, i), 'yyyy-MM-dd'),
      completed: i % 3 !== 0,
    }));
    const res = computeClientMLAnalysis(tasks, [], habits, logs);
    expect(res.sufficientData).toBe(true);
    expect(res.models.movingAverage.available).toBe(true);
    expect(res.models.weeklyForecast.available).toBe(true);
    expect(res.forecastSeries).toHaveLength(7);
  });
});
