from __future__ import annotations

import calendar
from collections import Counter, defaultdict
from datetime import date, datetime
from typing import Any


def _parse_date(val: Any) -> date | None:
    if not val:
        return None
    if isinstance(val, date) and not isinstance(val, datetime):
        return val
    if isinstance(val, datetime):
        return val.date()
    try:
        return date.fromisoformat(str(val)[:10])
    except ValueError:
        return None


def compute_monthly_report(
    month: str,
    workouts: list[dict[str, Any]],
    habits: list[dict[str, Any]],
    habit_logs: list[dict[str, Any]],
    tasks: list[dict[str, Any]],
) -> dict[str, Any]:
    """Compute real monthly fitness & productivity aggregates from stored records."""
    year, mon = map(int, month.split("-"))
    days_in_month = calendar.monthrange(year, mon)[1]

    month_workouts = []
    for w in workouts:
        wd = _parse_date(w.get("workout_date"))
        if wd and wd.year == year and wd.month == mon:
            month_workouts.append({**w, "_date": wd})

    completed_sessions = [
        w for w in month_workouts if w.get("status") == "completed" and not w.get("is_rest_day")
    ]
    rest_sessions = [
        w for w in month_workouts if w.get("is_rest_day") or w.get("status") == "rest"
    ]
    planned_or_done = [w for w in month_workouts if not w.get("is_rest_day")]

    total_sessions = len(completed_sessions)
    total_duration = sum(int(w.get("duration_minutes") or 0) for w in completed_sessions)
    avg_duration = round(total_duration / total_sessions, 1) if total_sessions else 0.0
    completion_rate = (
        round((total_sessions / len(planned_or_done)) * 100, 1) if planned_or_done else 0.0
    )

    active_day_nums = sorted({w["_date"].day for w in completed_sessions})
    rest_day_nums = sorted({w["_date"].day for w in rest_sessions})

    cat_counts = Counter(w.get("category", "Other") for w in completed_sessions)
    top_category = cat_counts.most_common(1)[0][0] if cat_counts else None

    # Best consistency streak inside the month
    best_streak = 0
    current = 0
    prev_day = None
    for d in active_day_nums:
        if prev_day is not None and d == prev_day + 1:
            current += 1
        else:
            current = 1
        best_streak = max(best_streak, current)
        prev_day = d

    # Daily habit logs in month
    active_habits = [h for h in habits if not h.get("is_archived")]
    month_habit_logs = []
    for log in habit_logs:
        ld = _parse_date(log.get("log_date"))
        if ld and ld.year == year and ld.month == mon and log.get("completed"):
            month_habit_logs.append({**log, "_date": ld})

    daily_workouts = defaultdict(int)
    daily_duration = defaultdict(int)
    for w in completed_sessions:
        daily_workouts[w["_date"].day] += 1
        daily_duration[w["_date"].day] += int(w.get("duration_minutes") or 0)

    daily_habits = defaultdict(int)
    for log in month_habit_logs:
        daily_habits[log["_date"].day] += 1

    daily_tasks = defaultdict(int)
    for t in tasks:
        if t.get("status") == "done":
            td = _parse_date(t.get("completed_at") or t.get("due_date"))
            if td and td.year == year and td.month == mon:
                daily_tasks[td.day] += 1

    daily_series = [
        {
            "day": str(d),
            "date": f"{month}-{d:02d}",
            "workouts": daily_workouts[d],
            "duration": daily_duration[d],
            "habits": daily_habits[d],
            "tasksCompleted": daily_tasks[d],
        }
        for d in range(1, days_in_month + 1)
    ]

    # Weekly comparison buckets
    weekly_series = []
    for week_idx in range(5):
        start_d = week_idx * 7 + 1
        if start_d > days_in_month:
            break
        end_d = min(start_d + 6, days_in_month)
        slice_days = [x for x in daily_series if start_d <= int(x["day"]) <= end_d]
        weekly_series.append(
            {
                "week": f"Wk {week_idx + 1}",
                "range": f"{start_d}-{end_d}",
                "sessions": sum(x["workouts"] for x in slice_days),
                "duration": sum(x["duration"] for x in slice_days),
                "habits": sum(x["habits"] for x in slice_days),
                "tasks": sum(x["tasksCompleted"] for x in slice_days),
            }
        )

    # Habit performance breakdown
    habit_counts = Counter(log.get("habit_id") for log in month_habit_logs)
    today = date.today()
    elapsed_days = (
        today.day
        if (today.year == year and today.month == mon)
        else days_in_month
    )
    habit_performance = []
    for h in active_habits:
        hid = h.get("id")
        done = habit_counts.get(hid, 0)
        expected = max(1, round((int(h.get("target_per_week") or 5) / 7) * max(1, elapsed_days)))
        pct = min(100.0, round((done / expected) * 100, 1))
        habit_performance.append(
            {
                "habitId": hid,
                "name": h.get("name", "Habit"),
                "completed": done,
                "expected": expected,
                "completionPct": pct,
                "color": h.get("color", "#06B6D4"),
            }
        )

    overall_habit_rate = (
        round(sum(x["completionPct"] for x in habit_performance) / len(habit_performance), 1)
        if habit_performance
        else 0.0
    )

    return {
        "month": month,
        "hasData": bool(month_workouts or month_habit_logs or any(daily_tasks.values())),
        "summary": {
            "totalSessions": total_sessions,
            "totalDurationMinutes": total_duration,
            "avgDurationMinutes": avg_duration,
            "completionRate": completion_rate,
            "activeDays": len(active_day_nums),
            "restDays": len(rest_day_nums),
            "habitCompletionRate": overall_habit_rate,
            "topCategory": top_category,
            "bestStreakDays": best_streak,
        },
        "dailySeries": daily_series,
        "weeklySeries": weekly_series,
        "habitPerformance": habit_performance,
        "categoryBreakdown": [
            {"category": k, "sessions": v} for k, v in cat_counts.most_common()
        ],
    }
