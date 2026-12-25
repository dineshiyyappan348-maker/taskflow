import React, { useState } from 'react';
import { Check, Pencil, ShieldCheck, X } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { safeFormatDate } from '@/lib/utils';
import type { ApprovalItem } from '@/types';
import { PageHeader, EmptyState } from '@/components/shared/SharedUI';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/inputs';
import { Modal } from '@/components/ui/modal';

export function ApprovalCenterPage() {
  const { data, decideApproval } = useData();
  const [editing, setEditing] = useState<ApprovalItem | null>(null);
  const [payloadText, setPayloadText] = useState('');

  const pending = data.approvals.filter((a) => a.status === 'pending');
  const history = data.approvals.filter((a) => a.status !== 'pending');

  const openEdit = (item: ApprovalItem) => {
    setEditing(item);
    setPayloadText(JSON.stringify(item.proposed_payload, null, 2));
  };

  const handleSaveEditApprove = async () => {
    if (!editing) return;
    try {
      const parsed = JSON.parse(payloadText) as Record<string, unknown>;
      await decideApproval(editing.id, 'edited', parsed, 'Edited before execution');
      setEditing(null);
    } catch {
      alert('Invalid JSON payload. Please fix syntax before approving.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approval Center"
        description="Human-in-the-loop safety gate. AI-proposed changes never modify stored data until you approve them here."
      />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Pending Review ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="All caught up"
            description="Ask the AI Assistant or Daily Planner to propose tasks, schedules, or workouts and they will appear here."
          />
        ) : (
          <div className="space-y-3">
            {pending.map((item) => (
              <Card key={item.id} className="p-4 border-amber-500/30 bg-amber-500/5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="warning">{item.action_type.replace(/_/g, ' ')}</Badge>
                      <span className="text-[11px] text-muted-foreground">{safeFormatDate(item.created_at, 'MMM d, h:mm a')}</span>
                    </div>
                    <h3 className="text-sm font-semibold">{item.title}</h3>
                    <p className="text-xs text-muted-foreground">{item.summary}</p>
                    <pre className="mt-2 rounded-lg bg-background/80 border border-border/60 p-2.5 text-[11px] overflow-x-auto text-muted-foreground">
                      {JSON.stringify(item.proposed_payload, null, 2)}
                    </pre>
                  </div>
                  <div className="flex sm:flex-col gap-2 shrink-0">
                    <Button size="sm" variant="success" onClick={() => decideApproval(item.id, 'approved')}>
                      <Check className="h-3.5 w-3.5" /> Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openEdit(item)}>
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => decideApproval(item.id, 'rejected')}>
                      <X className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Audit History ({history.length})
          </h2>
          <div className="space-y-2">
            {history.map((item) => (
              <Card key={item.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold">{item.title}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {item.action_type.replace(/_/g, ' ')} · Decided {safeFormatDate(item.decided_at, 'MMM d, h:mm a')}
                  </div>
                </div>
                <Badge variant={item.status === 'rejected' ? 'danger' : 'success'}>
                  {item.status}
                </Badge>
              </Card>
            ))}
          </div>
        </section>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Proposal Before Approving">
        <div className="space-y-4">
          <Textarea
            rows={10}
            value={payloadText}
            onChange={(e) => setPayloadText(e.target.value)}
            className="font-mono text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={handleSaveEditApprove}>Save & Approve</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
