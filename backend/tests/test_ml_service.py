from datetime import date, timedelta
from app.services.analytics_service import compute_monthly_report
from app.services.ml_service import analyze_user_data


def test_ml_insufficient_data_does_not_fabricate():
    result = analyze_user_data([], [], [], [])
    assert result["sufficientData"] is False
    assert result["forecastSeries"] == []
    assert result["models"]["weeklyForecast"]["available"] is False


def test_ml_with_sufficient_data():
    today = date.today()
    tasks = [
        {"id": f"t-{i}", "status": "done", "completed_at": (today - timedelta(days=i)).isoformat()}
        for i in range(21)
    ]
    workouts = [
        {
            "id": f"w-{i}",
            "workout_date": (today - timedelta(days=i)).isoformat(),
            "status": "completed",
            "is_rest_day": False,
            "duration_minutes": 45,
            "category": "Strength Training",
        }
        for i in range(0, 21, 2)
    ]
    habits = [{"id": "h-1", "name": "Morning Stretch", "is_archived": False, "target_per_week": 6}]
    logs = [
        {"habit_id": "h-1", "log_date": (today - timedelta(days=i)).isoformat(), "completed": i % 3 != 0}
        for i in range(22)
    ]
    result = analyze_user_data(tasks, workouts, habits, logs)
    assert result["sampleSizeDays"] >= 21
    assert result["models"]["movingAverage"]["available"] is True
    assert result["models"]["weeklyForecast"]["available"] is True
    assert len(result["forecastSeries"]) == 7


def test_monthly_report_aggregates_real_records():
    month = "2026-12"
    workouts = [
        {"workout_date": "2026-12-01", "status": "completed", "is_rest_day": False, "duration_minutes": 50, "category": "Upper Body"},
        {"workout_date": "2026-12-02", "status": "rest", "is_rest_day": True, "duration_minutes": 0, "category": "Recovery"},
        {"workout_date": "2026-12-03", "status": "completed", "is_rest_day": False, "duration_minutes": 40, "category": "Cardio"},
    ]
    report = compute_monthly_report(month, workouts, [], [], [])
    assert report["summary"]["totalSessions"] == 2
    assert report["summary"]["totalDurationMinutes"] == 90
    assert report["summary"]["avgDurationMinutes"] == 45.0
    assert report["summary"]["restDays"] == 1
    assert report["summary"]["activeDays"] == 2
