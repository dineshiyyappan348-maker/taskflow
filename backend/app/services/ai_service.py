from __future__ import annotations

import json
import re
from datetime import date
from typing import Any, Optional, TypedDict

from app.core.config import Settings

SYSTEM_INSTRUCTION = """You are TaskFlow AI, a calm, practical personal productivity and fitness planning assistant.
Rules:
1. Ground every summary and suggestion strictly in the user context provided. Never fabricate historical metrics.
2. Any change to stored data (creating tasks, workouts, habits, reminders, or calendar blocks) MUST be returned as a proposed action for the Approval Center — never claim the database has already been modified.
3. For fitness suggestions, keep them general, balanced, and age-appropriate. Always respect rest and recovery days.
4. Never make medical diagnoses, prescribe treatment, or predict body weight, shape, or appearance.
"""


class PlannerState(TypedDict, total=False):
    user_message: str
    context: dict[str, Any]
    intent: str
    reply: str
    proposed_actions: list[dict[str, Any]]
    mode: str


def _heuristic_proposed_actions(message: str, context: dict[str, Any]) -> list[dict[str, Any]]:
    """Extract safe, structured draft actions when Gemini API key is not configured."""
    lower = message.lower()
    actions: list[dict[str, Any]] = []
    today_iso = date.today().isoformat()

    if any(k in lower for k in ["add task", "create task", "remind me to", "todo", "finish "]):
        cleaned = re.sub(r"^(please\s+)?(add|create)\s+(a\s+)?task\s*(to|:)?\s*", "", message.strip(), flags=re.I)
        title = cleaned[:100].strip() or "New focus task"
        priority = "high" if any(w in lower for w in ["urgent", "exam", "deadline", "asap"]) else "medium"
        actions.append(
            {
                "action_type": "create_task",
                "title": f"Create task: {title}",
                "rationale": "Proposed from your message. Approve in the Approval Center to save.",
                "payload": {
                    "title": title,
                    "priority": priority,
                    "category": "internship" if "intern" in lower else ("college" if any(c in lower for c in ["class", "lecture", "assignment", "exam"]) else "general"),
                    "due_date": today_iso,
                },
            }
        )

    if any(k in lower for k in ["workout", "gym", "run", "stretch", "yoga", "cardio"]):
        category = (
            "Cardio" if "run" in lower or "cardio" in lower
            else "Flexibility" if "stretch" in lower or "yoga" in lower
            else "Upper Body" if "upper" in lower or "push" in lower
            else "Lower Body" if "lower" in lower or "leg" in lower
            else "Full Body" if "full body" in lower
            else "Strength Training"
        )
        actions.append(
            {
                "action_type": "create_workout",
                "title": f"Log planned {category} session",
                "rationale": "A balanced session proposal respecting recovery. Approve to add.",
                "payload": {
                    "title": f"{category} Session",
                    "workout_date": today_iso,
                    "category": category,
                    "duration_minutes": 45,
                    "status": "planned",
                    "gym_attended": False,
                    "is_rest_day": False,
                },
            }
        )

    if "habit" in lower:
        actions.append(
            {
                "action_type": "create_habit",
                "title": "Create daily habit proposal",
                "rationale": "Suggested based on your prompt. Edit the name before approving if needed.",
                "payload": {
                    "name": "Morning Stretch & Hydration",
                    "category": "health",
                    "target_per_week": 5,
                    "color": "#06B6D4",
                },
            }
        )

    return actions


def _build_local_reply(message: str, context: dict[str, Any], actions: list[dict[str, Any]]) -> str:
    tasks = context.get("tasks", [])
    workouts = context.get("workouts", [])
    habits = context.get("habits", [])
    done_tasks = len([t for t in tasks if t.get("status") == "done"])
    pending_tasks = len([t for t in tasks if t.get("status") != "done"])
    completed_workouts = len([w for w in workouts if w.get("status") == "completed" and not w.get("is_rest_day")])

    base = (
        f"**[Demo / Local Planner Mode]** — Add `GEMINI_API_KEY` to `.env` to enable live Google Gemini responses.\n\n"
        f"Based on your current records: **{done_tasks} completed** and **{pending_tasks} pending** tasks, "
        f"**{completed_workouts} completed workout session(s)**, and **{len(habits)} active habit(s)**."
    )
    if actions:
        action_lines = "\n".join(f"- {a['title']}" for a in actions)
        base += f"\n\nI prepared these **pending Approval Center proposals** (nothing has been saved yet):\n{action_lines}"
    else:
        base += "\n\nAsk me to *create a task*, *plan today's schedule*, *suggest a balanced workout*, or *summarize your productivity & fitness progress*."
    return base


def _call_gemini(message: str, context: dict[str, Any], settings: Settings) -> tuple[str, list[dict[str, Any]]]:
    """Call Google Gemini using the current supported google-genai SDK with structured output."""
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=settings.gemini_api_key)
    prompt = (
        f"User context (real records only):\n{json.dumps(context, default=str)[:6000]}\n\n"
        f"User request:\n{message}\n\n"
        "Respond with JSON matching: "
        '{"reply": "string", "proposed_actions": [{"action_type": "create_task|create_workout|create_habit|create_reminder|create_event", "title": "string", "rationale": "string", "payload": {}}]}'
    )
    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            response_mime_type="application/json",
            temperature=0.3,
        ),
    )
    text = (response.text or "").strip()
    parsed = json.loads(text)
    return str(parsed.get("reply", "")), list(parsed.get("proposed_actions", []))


def run_assistant_workflow(
    message: str,
    context: dict[str, Any],
    settings: Settings,
) -> dict[str, Any]:
    """Run a LangGraph state graph orchestrating intent routing, Gemini generation, and approval packaging."""
    try:
        from langgraph.graph import END, StateGraph

        def classify_node(state: PlannerState) -> PlannerState:
            lower = state["user_message"].lower()
            intent = (
                "fitness" if any(k in lower for k in ["gym", "workout", "habit", "stretch", "cardio"])
                else "planning" if any(k in lower for k in ["plan", "schedule", "time block", "prioritize"])
                else "summary" if any(k in lower for k in ["summary", "report", "how am i doing", "progress"])
                else "general"
            )
            return {**state, "intent": intent}

        def generate_node(state: PlannerState) -> PlannerState:
            if settings.gemini_configured:
                try:
                    reply, actions = _call_gemini(state["user_message"], state["context"], settings)
                    return {**state, "reply": reply, "proposed_actions": actions, "mode": "gemini"}
                except Exception as exc:
                    actions = _heuristic_proposed_actions(state["user_message"], state["context"])
                    reply = _build_local_reply(state["user_message"], state["context"], actions)
                    return {
                        **state,
                        "reply": f"{reply}\n\n*(Gemini call fell back cleanly: {type(exc).__name__})*",
                        "proposed_actions": actions,
                        "mode": "demo_fallback",
                    }
            actions = _heuristic_proposed_actions(state["user_message"], state["context"])
            return {
                **state,
                "reply": _build_local_reply(state["user_message"], state["context"], actions),
                "proposed_actions": actions,
                "mode": "demo_local",
            }

        graph = StateGraph(PlannerState)
        graph.add_node("classify", classify_node)
        graph.add_node("generate", generate_node)
        graph.set_entry_point("classify")
        graph.add_edge("classify", "generate")
        graph.add_edge("generate", END)
        compiled = graph.compile()
        result = compiled.invoke({"user_message": message, "context": context})
        return {
            "intent": result.get("intent", "general"),
            "reply": result.get("reply", ""),
            "proposed_actions": result.get("proposed_actions", []),
            "mode": result.get("mode", "demo_local"),
            "requiresApproval": bool(result.get("proposed_actions")),
        }
    except Exception:
        actions = _heuristic_proposed_actions(message, context)
        return {
            "intent": "general",
            "reply": _build_local_reply(message, context, actions),
            "proposed_actions": actions,
            "mode": "demo_local",
            "requiresApproval": bool(actions),
        }


def generate_daily_plan_draft(
    plan_date: str,
    natural_input: str,
    existing_tasks: list[dict[str, Any]],
    existing_events: list[dict[str, Any]],
    planned_workout: Optional[dict[str, Any]],
    settings: Settings,
) -> dict[str, Any]:
    """Generate an editable daily time-blocked plan draft requiring user approval before saving."""
    if settings.gemini_configured:
        try:
            reply, _ = _call_gemini(
                f"Create a realistic time-blocked daily plan for {plan_date} with breaks. Input: {natural_input}",
                {
                    "plan_date": plan_date,
                    "tasks": existing_tasks[:12],
                    "events": existing_events[:12],
                    "workout": planned_workout,
                },
                settings,
            )
            return {
                "plan_date": plan_date,
                "summary": reply,
                "mode": "gemini",
                "requiresApproval": True,
                "blocks": _default_blocks(existing_tasks, planned_workout),
            }
        except Exception:
            pass

    return {
        "plan_date": plan_date,
        "summary": (
            f"Draft time-blocked schedule for {plan_date} generated from your input and "
            f"{len(existing_tasks)} active task(s), including short breaks for sustainable focus. "
            "Edit or approve in the Approval Center before saving."
        ),
        "mode": "demo_local",
        "requiresApproval": True,
        "blocks": _default_blocks(existing_tasks, planned_workout),
    }


def _default_blocks(
    existing_tasks: list[dict[str, Any]],
    planned_workout: Optional[dict[str, Any]],
) -> list[dict[str, str]]:
    pending = [t for t in existing_tasks if t.get("status") != "done"]
    blocks: list[dict[str, str]] = [
        {"start": "09:00", "end": "09:15", "title": "Morning review & priority pick", "type": "planning"},
        {
            "start": "09:15",
            "end": "10:45",
            "title": pending[0]["title"] if len(pending) > 0 else "Deep work block #1",
            "type": "deep_work",
        },
        {"start": "10:45", "end": "11:00", "title": "Short break & hydration", "type": "break"},
        {
            "start": "11:00",
            "end": "12:30",
            "title": pending[1]["title"] if len(pending) > 1 else "College / Internship block",
            "type": "focus",
        },
        {"start": "12:30", "end": "13:30", "title": "Lunch & reset walk", "type": "break"},
        {
            "start": "13:30",
            "end": "15:00",
            "title": pending[2]["title"] if len(pending) > 2 else "Secondary tasks & review",
            "type": "task",
        },
        {"start": "15:00", "end": "15:15", "title": "Stretch break", "type": "break"},
        {
            "start": "17:30",
            "end": "18:15",
            "title": planned_workout.get("title", "Balanced workout / mobility") if planned_workout else "Optional workout or recovery walk",
            "type": "fitness",
        },
    ]
    return blocks


def summarize_note_content(title: str, content: str, settings: Settings) -> dict[str, Any]:
    if settings.gemini_configured:
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.gemini_api_key)
            resp = client.models.generate_content(
                model=settings.gemini_model,
                contents=(
                    f"Summarize this note concisely and extract actionable items as JSON "
                    f'{{"summary": "...", "action_items": ["..."]}}.\nTitle: {title}\nContent:\n{content}'
                ),
                config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.2),
            )
            data = json.loads((resp.text or "{}").strip())
            return {
                "summary": str(data.get("summary", "")),
                "action_items": list(data.get("action_items", [])),
                "mode": "gemini",
            }
        except Exception:
            pass

    sentences = [s.strip() for s in re.split(r"[.!?\n]+", content) if s.strip()]
    summary = " ".join(sentences[:2])[:260] + ("..." if len(sentences) > 2 else "")
    action_items = [
        line.lstrip("-*[] ").strip()
        for line in content.splitlines()
        if any(line.strip().lower().startswith(p) for p in ["- [ ]", "todo:", "action:", "- ", "* "])
    ][:6]
    return {"summary": summary or f"Summary for {title}.", "action_items": action_items, "mode": "demo_local"}
