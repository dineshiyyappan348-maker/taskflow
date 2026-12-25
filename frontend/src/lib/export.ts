import type { MonthlyReportData } from './analytics';

export function exportMonthlyReportCSV(report: MonthlyReportData) {
  const headers = ['Date', 'Workouts', 'Duration (min)', 'Habits Completed', 'Tasks Completed'];
  const rows = report.dailySeries.map((r) => [
    r.date,
    r.workouts,
    r.duration,
    r.habits,
    r.tasksCompleted,
  ]);
  const summaryLines = [
    ['TaskFlow AI Monthly Report', report.month],
    ['Total Workout Sessions', report.summary.totalSessions],
    ['Total Duration (min)', report.summary.totalDurationMinutes],
    ['Average Duration (min)', report.summary.avgDurationMinutes],
    ['Completion Rate (%)', report.summary.completionRate],
    ['Active Days', report.summary.activeDays],
    ['Rest Days', report.summary.restDays],
    ['Habit Completion Rate (%)', report.summary.habitCompletionRate],
    ['Top Category', report.summary.topCategory ?? 'N/A'],
    ['Best Streak (days)', report.summary.bestStreakDays],
    [],
    headers,
    ...rows,
  ];
  const csv = summaryLines.map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `taskflow-monthly-report-${report.month}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportMonthlyReportPDF() {
  window.print();
}
