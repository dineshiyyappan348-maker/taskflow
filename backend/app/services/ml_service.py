from __future__ import annotations

from datetime import date, timedelta
from typing import Any

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.ensemble import IsolationForest
from sklearn.linear_model import LogisticRegression, Ridge


def _safe_date(val: Any) -> date | None:
    if not val:
        return None
    try:
        return date.fromisoformat(str(val)[:10])
    except ValueError:
        return None


def build_daily_dataframe(
    tasks: list[dict[str, Any]],
    workouts: list[dict[str, Any]],
    habits: list[dict[str, Any]],
    habit_logs: list[dict[str, Any]],
) -> pd.DataFrame:
    """Build a contiguous daily time-series DataFrame strictly from actual historical records."""
    dates: list[date] = []
    for t in tasks:
        d = _safe_date(t.get("completed_at") or t.get("due_date") or t.get("created_at"))
        if d:
            dates.append(d)
    for w in workouts:
        d = _safe_date(w.get("workout_date"))
        if d:
            dates.append(d)
    for log in habit_logs:
        d = _safe_date(log.get("log_date"))
        if d:
            dates.append(d)

    if not dates:
        return pd.DataFrame(
            columns=[
                "date",
                "tasks_completed",
                "workouts_completed",
                "workout_minutes",
                "habits_completed",
                "activity_score",
            ]
        )

    start = min(dates)
    end = max(max(dates), date.today())
    # Cap lookback to 180 days for fast, relevant modeling
    if (end - start).days > 180:
        start = end - timedelta(days=180)

    idx = pd.date_range(start=start, end=end, freq="D")
    df = pd.DataFrame({"date": idx.date})
    df["tasks_completed"] = 0
    df["workouts_completed"] = 0
    df["workout_minutes"] = 0
    df["habits_completed"] = 0

    date_to_pos = {d: i for i, d in enumerate(df["date"])}

    for t in tasks:
        if t.get("status") == "done":
            d = _safe_date(t.get("completed_at") or t.get("due_date"))
            if d in date_to_pos:
                df.loc[date_to_pos[d], "tasks_completed"] += 1

    for w in workouts:
        if w.get("status") == "completed" and not w.get("is_rest_day"):
            d = _safe_date(w.get("workout_date"))
            if d in date_to_pos:
                df.loc[date_to_pos[d], "workouts_completed"] += 1
                df.loc[date_to_pos[d], "workout_minutes"] += int(w.get("duration_minutes") or 0)

    active_habit_count = max(1, len([h for h in habits if not h.get("is_archived")]))
    for log in habit_logs:
        if log.get("completed"):
            d = _safe_date(log.get("log_date"))
            if d in date_to_pos:
                df.loc[date_to_pos[d], "habits_completed"] += 1

    df["activity_score"] = (
        df["tasks_completed"].clip(upper=10) * 6.0
        + df["workouts_completed"].clip(upper=2) * 20.0
        + (df["habits_completed"] / active_habit_count).clip(upper=1.0) * 20.0
    ).round(1)

    return df


def analyze_user_data(
    tasks: list[dict[str, Any]],
    workouts: list[dict[str, Any]],
    habits: list[dict[str, Any]],
    habit_logs: list[dict[str, Any]],
) -> dict[str, Any]:
    """Run honest, lightweight ML models only when historical sample size supports them."""
    df = build_daily_dataframe(tasks, workouts, habits, habit_logs)
    total_days = len(df)
    active_days = int((df["activity_score"] > 0).sum()) if total_days else 0

    insights: list[dict[str, str]] = []
    models: dict[str, Any] = {
        "movingAverage": {"available": False, "reason": "Requires at least 7 days of history."},
        "weeklyForecast": {"available": False, "reason": "Requires at least 14 days of history."},
        "clustering": {"available": False, "reason": "Requires at least 14 days with varied activity."},
        "anomalyDetection": {"available": False, "reason": "Requires at least 14 days of history."},
        "habitClassifier": {"available": False, "reason": "Requires at least 20 habit log days with both completed and missed outcomes."},
    }

    if total_days == 0:
        return {
            "sampleSizeDays": 0,
            "activeDays": 0,
            "sufficientData": False,
            "note": "No historical productivity or fitness records yet. Log tasks, workouts, and habits to unlock real ML analysis.",
            "trendSeries": [],
            "forecastSeries": [],
            "models": models,
            "insights": [],
        }

    # 1. Moving average (requires >= 7 days)
    trend_series: list[dict[str, Any]] = []
    df["ma7"] = df["activity_score"].rolling(window=7, min_periods=1).mean().round(1)
    df["workout_ma7"] = df["workouts_completed"].rolling(window=7, min_periods=1).mean().round(2)
    if total_days >= 7:
        models["movingAverage"] = {
            "available": True,
            "windowDays": 7,
            "sampleSize": total_days,
            "confidence": round(min(0.95, 0.55 + total_days / 120), 2),
            "limitation": "Smooths short-term noise but lags sudden schedule changes.",
        }

    for _, row in df.tail(30).iterrows():
        trend_series.append(
            {
                "date": str(row["date"]),
                "actual": float(row["activity_score"]),
                "movingAverage": float(row["ma7"]),
                "tasks": int(row["tasks_completed"]),
                "workouts": int(row["workouts_completed"]),
                "habits": int(row["habits_completed"]),
            }
        )

    # 2. Time-series weekly forecast with Ridge regression (requires >= 14 days)
    forecast_series: list[dict[str, Any]] = []
    if total_days >= 14 and df["activity_score"].std() > 0:
        X = np.column_stack(
            [
                np.arange(total_days),
                [d.weekday() for d in df["date"]],
            ]
        )
        y = df["activity_score"].values
        reg = Ridge(alpha=10.0)
        reg.fit(X, y)
        r2 = float(reg.score(X, y))
        models["weeklyForecast"] = {
            "available": True,
            "model": "Ridge Regression (trend + day-of-week)",
            "sampleSize": total_days,
            "r2": round(max(0.0, r2), 3),
            "confidence": round(max(0.25, min(0.85, 0.35 + max(0.0, r2) * 0.5)), 2),
            "limitation": "Linear trend forecast; cannot anticipate exams, travel, or planned recovery weeks.",
        }
        last_date = df["date"].iloc[-1]
        for h in range(1, 8):
            future_d = last_date + timedelta(days=h)
            pred = float(np.clip(reg.predict([[total_days - 1 + h, future_d.weekday()]])[0], 0.0, 100.0))
            forecast_series.append(
                {
                    "date": str(future_d),
                    "predicted": round(pred, 1),
                    "type": "forecast",
                }
            )

    # 3. Activity pattern clustering (KMeans, k=3)
    if total_days >= 14 and df[["tasks_completed", "workouts_completed", "habits_completed"]].drop_duplicates().shape[0] >= 3:
        feats = df[["tasks_completed", "workouts_completed", "habits_completed"]].values
        km = KMeans(n_clusters=3, random_state=42, n_init=10)
        labels = km.fit_predict(feats)
        df["cluster"] = labels
        cluster_summary = []
        for cid in range(3):
            sub = df[df["cluster"] == cid]
            avg_score = float(sub["activity_score"].mean())
            tag = "High Momentum" if avg_score >= 55 else ("Balanced" if avg_score >= 25 else "Light / Recovery")
            cluster_summary.append(
                {
                    "cluster": cid,
                    "label": tag,
                    "days": int(len(sub)),
                    "avgTasks": round(float(sub["tasks_completed"].mean()), 1),
                    "avgWorkouts": round(float(sub["workouts_completed"].mean()), 2),
                    "avgHabits": round(float(sub["habits_completed"].mean()), 1),
                }
            )
        models["clustering"] = {
            "available": True,
            "model": "K-Means (k=3)",
            "sampleSize": total_days,
            "clusters": sorted(cluster_summary, key=lambda c: c["avgTasks"] + c["avgWorkouts"] * 3, reverse=True),
            "limitation": "Exploratory grouping of past days; does not judge rest days negatively.",
        }

    # 4. Anomaly detection (IsolationForest)
    anomalies: list[dict[str, Any]] = []
    if total_days >= 14 and df["activity_score"].std() > 0:
        iso = IsolationForest(contamination=0.08, random_state=42)
        flags = iso.fit_predict(df[["activity_score", "workout_minutes", "tasks_completed"]].values)
        for idx_i, flag in enumerate(flags):
            if flag == -1:
                row = df.iloc[idx_i]
                anomalies.append(
                    {
                        "date": str(row["date"]),
                        "activityScore": float(row["activity_score"]),
                        "tasks": int(row["tasks_completed"]),
                        "workouts": int(row["workouts_completed"]),
                    }
                )
        models["anomalyDetection"] = {
            "available": True,
            "model": "Isolation Forest",
            "sampleSize": total_days,
            "anomalies": anomalies[-5:],
            "limitation": "Flags unusual spikes or drops relative to your own history; never a health indicator.",
        }

    # 5. Habit completion probability classifier (LogisticRegression)
    if habit_logs and total_days >= 20:
        labeled_rows = []
        active_habit_ids = {h.get("id") for h in habits if not h.get("is_archived")}
        completed_pairs = {
            (l.get("habit_id"), _safe_date(l.get("log_date")))
            for l in habit_logs
            if l.get("completed") and l.get("habit_id") in active_habit_ids
        }
        recent_dates = list(df["date"])
        for hid in active_habit_ids:
            streak = 0
            for d in recent_dates:
                done = 1 if (hid, d) in completed_pairs else 0
                labeled_rows.append([d.weekday(), min(streak, 14), done])
                streak = streak + 1 if done else 0

        arr = np.array(labeled_rows)
        if len(arr) >= 20 and len(set(arr[:, 2])) == 2:
            clf = LogisticRegression(max_iter=300)
            clf.fit(arr[:, :2], arr[:, 2])
            tomorrow = date.today() + timedelta(days=1)
            probs = []
            for h in habits:
                if h.get("is_archived"):
                    continue
                hid = h.get("id")
                # compute current streak
                cur_streak = 0
                for offset in range(14):
                    if (hid, date.today() - timedelta(days=offset)) in completed_pairs:
                        cur_streak += 1
                    else:
                        break
                p = float(clf.predict_proba([[tomorrow.weekday(), min(cur_streak, 14)]])[0][1])
                probs.append(
                    {
                        "habitId": hid,
                        "name": h.get("name"),
                        "completionProbability": round(p * 100, 1),
                        "currentStreak": cur_streak,
                    }
                )
            models["habitClassifier"] = {
                "available": True,
                "model": "Logistic Regression (weekday + recent streak)",
                "sampleSize": int(len(arr)),
                "predictions": sorted(probs, key=lambda x: x["completionProbability"], reverse=True),
                "limitation": "Estimated from past logging consistency only; not deterministic.",
            }

    # Generate grounded, plain-language insights (never medical claims or body-weight predictions)
    if total_days >= 14:
        recent_7 = df.tail(7)
        prev_7 = df.iloc[-14:-7]
        rw, pw = int(recent_7["workouts_completed"].sum()), int(prev_7["workouts_completed"].sum())
        if rw > pw:
            insights.append({
                "type": "positive",
                "title": "Workout momentum improved",
                "body": f"You logged {rw} workouts in the last 7 days compared with {pw} in the prior week.",
            })
        elif rw < pw:
            insights.append({
                "type": "info",
                "title": "Lighter workout week detected",
                "body": f"You logged {rw} workouts in the last 7 days compared with {pw} the week before. Consider shorter, manageable sessions if energy is low, or honor planned recovery.",
            })

        rh, ph = int(recent_7["habits_completed"].sum()), int(prev_7["habits_completed"].sum())
        if rh > ph:
            insights.append({
                "type": "positive",
                "title": "Stronger habit consistency",
                "body": f"Completed habits rose from {ph} last week to {rh} this week.",
            })

    if habits and habit_logs:
        counts: dict[str, int] = {}
        for log in habit_logs:
            if log.get("completed") and log.get("habit_id"):
                counts[log["habit_id"]] = counts.get(log["habit_id"], 0) + 1
        if counts:
            best_id = max(counts, key=counts.get)
            best_name = next((h.get("name", "Habit") for h in habits if h.get("id") == best_id), "Habit")
            insights.append({
                "type": "positive",
                "title": "Most consistent habit",
                "body": f'"{best_name}" is your most frequently logged habit with {counts[best_id]} completions recorded.',
            })

    if not insights:
        insights.append({
            "type": "info",
            "title": "Keep logging to unlock deeper trends",
            "body": f"You have {total_days} day(s) in range ({active_days} active). Logging at least 14 days enables forecasting, clustering, and anomaly checks.",
        })

    return {
        "sampleSizeDays": total_days,
        "activeDays": active_days,
        "sufficientData": total_days >= 14,
        "note": (
            "Actual historical metrics are shown separately from model forecasts. "
            "TaskFlow AI never makes medical diagnoses or predicts body weight/appearance."
        ),
        "trendSeries": trend_series,
        "forecastSeries": forecast_series,
        "models": models,
        "insights": insights,
    }
