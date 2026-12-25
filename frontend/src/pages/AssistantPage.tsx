import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Plus, Send, ShieldCheck, Sparkles, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import { todayISO } from '@/lib/utils';
import { PageHeader } from '@/components/shared/SharedUI';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MagneticButton, SpotlightCard } from '@/components/motion/MotionPrimitives';

const SUGGESTED_PROMPTS = [
  'Summarize my productivity and fitness progress',
  'Create task: Prepare for Algorithms midterm review',
  'Suggest a balanced workout for today',
  'Create a daily hydration & stretching habit',
];

export function AssistantPage() {
  const { data, addChatMessage, createNewConversation, queueApproval } = useData();
  const { session } = useAuth();
  const navigate = useNavigate();
  const [activeConvId, setActiveConvId] = useState(data.conversations[0]?.id ?? 'conv-default');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const convMessages = data.messages.filter((m) => m.conversation_id === activeConvId);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;
    setInput('');
    setSending(true);

    try {
      await addChatMessage({ conversation_id: activeConvId, role: 'user', content: clean });

      const apiRes = await apiRequest<{
        reply: string;
        proposed_actions?: {
          action_type: 'create_task' | 'create_workout' | 'create_habit';
          title: string;
          rationale: string;
          payload: Record<string, unknown>;
        }[];
        mode?: string;
      }>(
        '/api/ai/chat',
        {
          method: 'POST',
          body: JSON.stringify({
            message: clean,
            conversation_id: activeConvId,
            context: {
              tasks: data.tasks.slice(0, 20),
              workouts: data.workouts.slice(0, 20),
              habits: data.habits.slice(0, 15),
            },
          }),
        },
        session?.access_token
      );

      let reply = '';
      let proposals: {
        action_type: 'create_task' | 'create_workout' | 'create_habit';
        title: string;
        rationale: string;
        payload: Record<string, unknown>;
      }[] = [];

      if (apiRes?.reply) {
        reply = apiRes.reply;
        proposals = apiRes.proposed_actions ?? [];
      } else {
        const lower = clean.toLowerCase();
        const doneTasks = data.tasks.filter((t) => t.status === 'done').length;
        const pendingTasks = data.tasks.filter((t) => t.status !== 'done').length;
        const completedWorkouts = data.workouts.filter((w) => w.status === 'completed' && !w.is_rest_day).length;

        if (lower.includes('create task') || lower.includes('add task')) {
          const title = clean.replace(/^(create|add)\s+task[:\s]*/i, '').trim() || 'Focus task';
          proposals.push({
            action_type: 'create_task',
            title: `Create task: ${title}`,
            rationale: 'Proposed from your chat message. Approve in the Approval Center to persist.',
            payload: { title, priority: 'high', category: 'college', due_date: todayISO(), estimated_minutes: 45 },
          });
          reply = `I prepared a proposal to create "${title}". Nothing has been saved yet — review and approve it in the Approval Center.`;
        } else if (lower.includes('workout') || lower.includes('gym')) {
          proposals.push({
            action_type: 'create_workout',
            title: 'Plan Balanced Full Body Session (40m)',
            rationale: 'A moderate, recovery-aware session suggestion. Always adjust to how you feel.',
            payload: {
              title: 'Balanced Full Body Session',
              workout_date: todayISO(),
              category: 'Full Body',
              duration_minutes: 40,
              status: 'planned',
              gym_attended: false,
              is_rest_day: false,
            },
          });
          reply = `You currently have ${completedWorkouts} completed workout session(s) recorded. I drafted a balanced 40-minute full-body session proposal for your Approval Center.`;
        } else if (lower.includes('habit')) {
          proposals.push({
            action_type: 'create_habit',
            title: 'Add Hydration & Mobility Habit',
            rationale: 'Low-friction daily habit proposal for sustainable consistency.',
            payload: { name: 'Hydration & 10m Mobility', category: 'health', target_per_week: 6, color: '#afafaf' },
          });
          reply = `I drafted a low-friction daily habit (Hydration & 10m Mobility). Approve or edit it in the Approval Center to add it.`;
        } else {
          reply =
            `[Local Assistant Mode — start FastAPI + set GEMINI_API_KEY for live Gemini]\n\n` +
            `Your current stored summary: ${doneTasks} completed and ${pendingTasks} pending task(s), ` +
            `${completedWorkouts} completed workout(s), and ${data.habits.length} active habit(s).\n\n` +
            `Try asking me to create a task, suggest a balanced workout, or add a habit.`;
        }
      }

      const queued = [];
      for (const p of proposals) {
        const item = await queueApproval({
          action_type: p.action_type,
          title: p.title,
          summary: p.rationale,
          proposed_payload: p.payload,
        });
        queued.push(item);
      }

      await addChatMessage({
        conversation_id: activeConvId,
        role: 'assistant',
        content: reply,
        proposed_actions: queued,
      });

      if (queued.length > 0) {
        toast.info(`${queued.length} AI proposal(s) sent to Approval Center`);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Assistant"
        description="Conversational planning grounded in your records. Every data-changing suggestion awaits Approval Center confirmation."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const id = createNewConversation(`Chat ${data.conversations.length + 1}`);
              setActiveConvId(id);
            }}
          >
            <Plus className="h-4 w-4" /> New Thread
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <SpotlightCard className="p-3 space-y-1.5 lg:col-span-1 h-fit">
          <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-2.5 py-1">
            Threads
          </div>
          {data.conversations.map((c) => {
            const active = c.id === activeConvId;
            return (
              <button
                key={c.id}
                onClick={() => setActiveConvId(c.id)}
                className={`w-full rounded-xl px-3 py-2 text-left text-xs font-medium truncate transition-all ${
                  active
                    ? 'bg-gradient-to-r from-zinc-600/25 to-zinc-400/10 text-white ring-1 ring-zinc-400/30'
                    : 'text-muted-foreground hover:bg-white/[0.04] hover:text-foreground'
                }`}
              >
                {c.title}
              </button>
            );
          })}
        </SpotlightCard>

        <div className="assistant-panel lg:col-span-3 glass-panel rounded-2xl flex flex-col h-[70vh] min-h-[480px] overflow-hidden">
          <div className="assistant-panel-heading">
            <span className="assistant-panel-icon"><Sparkles size={17} /></span>
            <div><strong>Workspace assistant</strong><p>Planning and suggestions</p></div>
          </div>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <AnimatePresence initial={false}>
              {convMessages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.role !== 'user' && (
                    <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-zinc-500/30 to-zinc-400/20 text-zinc-200 ring-1 ring-white/10 flex items-center justify-center shrink-0">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-gradient-to-r from-zinc-600 to-zinc-600 text-white rounded-tr-sm shadow-glow'
                        : 'bg-[#111111]/90 border border-white/[0.08] rounded-tl-sm'
                    }`}
                  >
                    {m.content}
                    {m.proposed_actions && m.proposed_actions.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-white/[0.08] space-y-2">
                        {m.proposed_actions.map((a) => (
                          <button
                            key={a.id}
                            onClick={() => navigate('/approvals')}
                            className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-left text-xs hover:bg-amber-500/15 transition-colors"
                          >
                            <span className="flex items-center gap-2 font-medium text-amber-200 truncate">
                              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                              {a.title}
                            </span>
                            <Badge variant="warning">Review</Badge>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {m.role === 'user' && (
                    <div className="h-8 w-8 rounded-xl bg-white/[0.08] ring-1 ring-white/10 flex items-center justify-center shrink-0">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Animated AI Typing Indicator */}
            {sending && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3"
              >
                <div className="h-8 w-8 rounded-xl bg-zinc-500/20 text-zinc-300 ring-1 ring-zinc-400/30 flex items-center justify-center">
                  <Sparkles className="h-4 w-4 animate-pulse" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#111111] px-4 py-3">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      className="h-1.5 w-1.5 rounded-full bg-zinc-400"
                      animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                      transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.16 }}
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Floating Input Composer */}
          <div className="border-t border-white/[0.07] bg-[#111111]/70 p-4 space-y-3 backdrop-blur-md">
            <div className={convMessages.length === 0 ? 'assistant-prompts' : 'flex flex-wrap gap-1.5'}>
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => sendMessage(p)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-1 text-[11px] text-muted-foreground hover:border-primary/50 hover:text-foreground hover:bg-primary/10 transition-all"
                >
                  <Sparkles className="h-3 w-3 text-zinc-400" /> {p}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-center gap-2 rounded-2xl border border-white/[0.1] bg-[#090909]/80 p-1.5 pl-3 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20 transition-all"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask TaskFlow AI to plan your day, summarize progress, or propose a workout..."
                disabled={sending}
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none py-1.5"
              />
              <MagneticButton strength={0.18}>
                <Button type="submit" size="icon" disabled={sending || !input.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </MagneticButton>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
export default AssistantPage;
