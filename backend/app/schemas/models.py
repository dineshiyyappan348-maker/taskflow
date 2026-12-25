from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal, Optional
from pydantic import BaseModel, Field

TaskStatus = Literal["todo", "in_progress", "done"]
TaskPriority = Literal["low", "medium", "high", "urgent"]
WorkoutCategory = Literal[
    "Strength Training",
    "Cardio",
    "Full Body",
    "Upper Body",
    "Lower Body",
    "Flexibility",
    "Sports",
    "Recovery",
    "Other",
]


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = ""
    status: TaskStatus = "todo"
    priority: TaskPriority = "medium"
    category: str = "general"
    due_date: Optional[date] = None
    estimated_minutes: Optional[int] = Field(default=None, gt=0, le=720)
    recurrence: Optional[Literal["none", "daily", "weekdays", "weekly", "monthly"]] = "none"


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None
    category: Optional[str] = None
    due_date: Optional[date] = None
    estimated_minutes: Optional[int] = Field(default=None, gt=0, le=720)
    recurrence: Optional[Literal["none", "daily", "weekdays", "weekly", "monthly"]] = None


class CalendarEventCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = ""
    event_type: Literal[
        "college", "internship", "deep_work", "workout", "meeting", "personal", "deadline", "general"
    ] = "general"
    start_time: datetime
    end_time: datetime
    location: str = ""
    color: str = "#8B5CF6"
    linked_task_id: Optional[str] = None


class NoteCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    content: str = ""
    tags: list[str] = Field(default_factory=list)
    is_pinned: bool = False


class ReminderCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = ""
    reminder_type: Literal["task", "workout", "habit", "calendar", "custom"] = "task"
    remind_at: datetime
    recurrence: Literal["none", "daily", "weekdays", "weekly"] = "none"


class ExerciseSetInput(BaseModel):
    set_number: int = Field(..., ge=1)
    reps: Optional[int] = Field(default=None, ge=0)
    weight_kg: Optional[float] = Field(default=None, ge=0)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    completed: bool = True


class WorkoutExerciseInput(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    muscle_group: str = ""
    notes: str = ""
    sets: list[ExerciseSetInput] = Field(default_factory=list)


class WorkoutSessionCreate(BaseModel):
    title: str = Field(default="Workout Session", min_length=1, max_length=150)
    workout_date: date
    category: WorkoutCategory = "Strength Training"
    duration_minutes: int = Field(default=45, ge=0, le=600)
    gym_attended: bool = True
    is_rest_day: bool = False
    status: Literal["planned", "completed", "skipped", "rest"] = "completed"
    notes: str = ""
    perceived_effort: Optional[int] = Field(default=None, ge=1, le=10)
    exercises: list[WorkoutExerciseInput] = Field(default_factory=list)


class HabitCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: str = ""
    category: Literal["fitness", "health", "learning", "mindfulness", "productivity", "custom"] = "fitness"
    target_per_week: int = Field(default=5, ge=1, le=7)
    reminder_time: Optional[str] = None
    color: str = "#06B6D4"
    is_checklist_item: bool = False


class HabitToggleRequest(BaseModel):
    log_date: date
    completed: bool = True
    notes: str = ""


class MLAnalysisRequest(BaseModel):
    tasks: list[dict[str, Any]] = Field(default_factory=list)
    workouts: list[dict[str, Any]] = Field(default_factory=list)
    habits: list[dict[str, Any]] = Field(default_factory=list)
    habit_logs: list[dict[str, Any]] = Field(default_factory=list)


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    conversation_id: Optional[str] = None
    context: dict[str, Any] = Field(default_factory=dict)


class DailyPlanRequest(BaseModel):
    plan_date: date
    natural_language_input: str = Field(..., min_length=1, max_length=3000)
    existing_tasks: list[dict[str, Any]] = Field(default_factory=list)
    existing_events: list[dict[str, Any]] = Field(default_factory=list)
    planned_workout: Optional[dict[str, Any]] = None


class ApprovalDecisionRequest(BaseModel):
    decision: Literal["approved", "edited", "rejected"]
    edited_payload: Optional[dict[str, Any]] = None
    decision_note: Optional[str] = None


class NoteSummarizeRequest(BaseModel):
    title: str
    content: str = Field(..., min_length=1)
