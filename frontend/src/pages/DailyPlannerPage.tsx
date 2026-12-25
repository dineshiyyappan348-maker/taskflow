import React, { useState } from 'react';
import { Clock, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import { todayISO, uid } from '@/lib/utils';
import type { DailyPlanBlock } from '@/types';
import { PageHeader } from '@/components/shared/SharedUI';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Textarea } from '@/components/ui/inputs';

const BLOCK_STYLES: Record<DailyPlanBlock['type'], string> = {
  planning: 'border-l-violet-400',
  deep_work: 'border-l-indigo-400',
  focus: 'border-l-cyan-400',
  task: 'border-l-blue-400',
  break: 'border-l-amber-400',
  fitness: 'border-l-emerald-400',
};

export function DailyPlannerPage() {
  const { data, queueApproval, addDailyPlan } = useData();
  const { session } = useAuth();
  const [planDate, setPlanDate] = useState(todayISO());
  const [prompt, setPrompt] = useState(
    'Balance my pending internship tasks and college study with short breaks and an evening workout.'
  );
  const [generating, setGenerating] = useState(false);
  const [draftSummary, setDraftSummary] = useState('');
  const [blocks, setBlocks] = useState<DailyPlanBlock[]>([]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const pending = data.tasks.filter((t) => t.status !== 'done');
      const plannedWorkout = data.workouts.find((w) => w.workout_date.slice(0, 10) === planDate);

      const apiRes = await apiRequest<{ summary: string; blocks: Omit<DailyPlanBlock, 'id'>[] }>(
        '/api/ai/daily-plan',
        {
          method: 'POST',
          body: JSON.stringify({
            plan_date: planDate,
            natural_language_input: prompt,
            existing_tasks: pending,
            existing_events: data.events,
            planned_workout: plannedWorkout ?? null,
          }),
        },
        session?.access_token
      );

      if (apiRes?.blocks?.length) {
        setDraftSummary(apiRes.summary);
        setBlocks(apiRes.blocks.map((b) => ({ ...b, id: uid() })));
      } else {
        // Local transparent planner draft when FastAPI backend is offline
        setDraftSummary(
          `Draft schedule for ${planDate} built from ${pending.length} pending task(s) with sustainable breaks. Review or edit blocks, then submit to Approval Center before applying to your calendar.`
        );
        setBlocks([
          { id: uid(), start: '09:00', end: '09:15', title: 'Morning triage & top 3 priorities', type: 'planning' },
          { id: uid(), start: '09:15', end: '10:45', title: pending[0]?.title ?? 'Deep work focus block #1', type: 'deep_work' },
          { id: uid(), start: '10:45', end: '11:00', title: 'Break, walk & hydrate', type: 'break' },
          { id: uid(), start: '11:00', end: '12:30', title: pending[1]?.title ?? 'College / Internship sprint', type: 'focus' },
          { id: uid(), start: '12:30', end: '13:30', title: 'Lunch & screen-free break', type: 'break' },
          { id: uid(), start: '13:30', end: '15:00', title: pending[2]?.title ?? 'Rescheduled / secondary tasks', type: 'task' },
          { id: uid(), start: '15:00', end: '15:15', title: 'Mobility stretch break', type: 'break' },
          {
            id: uid(),
            start: '17:45',
            end: '18:30',
            title: plannedWorkout?.title ?? 'Balanced workout or recovery walk',
            type: 'fitness',
          },
        ]);
      }
      toast.success('Editable daily plan draft generated');
    } finally {
      setGenerating(false);
    }
  };

  const handleQueueApproval = async () => {
    if (blocks.length === 0) return;
    await addDailyPlan({
      plan_date: planDate,
      summary: draftSummary,
      focus_goal: prompt.slice(0, 120),
      blocks,
      status: 'draft',
    });
    await queueApproval({
      action_type: 'apply_daily_plan',
      title: `Apply daily plan (${planDate})`,
      summary: `Add ${blocks.filter((b) => b.type !== 'break').length} time blocks to Smart Calendar for ${planDate}.`,
      proposed_payload: { plan_date: planDate, blocks },
    });
    toast.success('Plan queued in Approval Center — approve there to apply to Calendar.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Daily Planner"
        description="Turn natural-language goals into editable time-blocked schedules. Approval is required before saving to your calendar."
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Generate Time-Blocked Draft
          </CardTitle>
          <CardDescription>
            Automatically pulls your pending tasks and respects rest breaks and planned workouts.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Plan Date</Label>
              <Input type="date" value={planDate} onChange={(e) => setPlanDate(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-3">
              <Label>Goals & constraints (natural language)</Label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={2}
                placeholder="Describe priorities, lectures, energy levels, or gym time..."
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={handleGenerate} disabled={generating}>
              <Sparkles className="h-4 w-4" />
              {generating ? 'Planning...' : 'Generate Draft Plan'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {blocks.length > 0 && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Editable Schedule Draft ({planDate})</CardTitle>
              <CardDescription>{draftSummary}</CardDescription>
            </div>
            <Button onClick={handleQueueApproval}>
              <ShieldCheck className="h-4 w-4" />
              Send to Approval Center
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {blocks.map((block) => (
              <div
                key={block.id}
                className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-border/70 border-l-4 bg-background-secondary/40 p-3 ${BLOCK_STYLES[block.type]}`}
              >
                <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground shrink-0">
                  <Clock className="h-3.5 w-3.5" />
                  <input
                    type="time"
                    value={block.start}
                    onChange={(e) =>
                      setBlocks((prev) => prev.map((b) => (b.id === block.id ? { ...b, start: e.target.value } : b)))
                    }
                    className="rounded border border-border bg-background px-1.5 py-0.5 text-xs"
                  />
                  <span>–</span>
                  <input
                    type="time"
                    value={block.end}
                    onChange={(e) =>
                      setBlocks((prev) => prev.map((b) => (b.id === block.id ? { ...b, end: e.target.value } : b)))
                    }
                    className="rounded border border-border bg-background px-1.5 py-0.5 text-xs"
                  />
                </div>
                <Input
                  value={block.title}
                  onChange={(e) =>
                    setBlocks((prev) => prev.map((b) => (b.id === block.id ? { ...b, title: e.target.value } : b)))
                  }
                  className="flex-1 h-8 text-xs"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="muted">{block.type.replace('_', ' ')}</Badge>
                  <button
                    onClick={() => setBlocks((prev) => prev.filter((b) => b.id !== block.id))}
                    className="text-muted-foreground hover:text-red-400"
                    aria-label="Remove block"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
