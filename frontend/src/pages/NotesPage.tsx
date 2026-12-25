import React, { useMemo, useState } from 'react';
import { FileText, Pin, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import { PageHeader, EmptyState } from '@/components/shared/SharedUI';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Textarea } from '@/components/ui/inputs';
import { Modal } from '@/components/ui/modal';

export function NotesPage() {
  const { data, addNote, updateNote, deleteNote } = useData();
  const { session } = useAuth();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return [...data.notes]
      .filter((n) => !q || `${n.title} ${n.content} ${n.tags.join(' ')}`.toLowerCase().includes(q))
      .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned));
  }, [data.notes, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addNote({
      title,
      content,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      is_pinned: false,
      ai_summary: null,
      action_items: [],
    });
    setTitle('');
    setContent('');
    setTags('');
    setModalOpen(false);
  };

  const handleSummarize = async (noteId: string, nTitle: string, nContent: string) => {
    const apiRes = await apiRequest<{ summary: string; action_items: string[] }>(
      '/api/ai/summarize-note',
      { method: 'POST', body: JSON.stringify({ title: nTitle, content: nContent }) },
      session?.access_token
    );
    if (apiRes?.summary) {
      await updateNote(noteId, { ai_summary: apiRes.summary, action_items: apiRes.action_items });
    } else {
      const lines = nContent.split('\n').map((l) => l.trim()).filter(Boolean);
      const summary = lines.slice(0, 2).join(' ').slice(0, 200) || `Summary for ${nTitle}`;
      const actionItems = lines
        .filter((l) => l.startsWith('-') || l.startsWith('*') || l.toLowerCase().includes('todo'))
        .map((l) => l.replace(/^[-*\[\]x\s]+/i, '').trim())
        .slice(0, 5);
      await updateNote(noteId, { ai_summary: summary, action_items: actionItems });
    }
    toast.success('Summary & action items extracted');
  };

  return (
    <div>
      <PageHeader
        title="Smart Notes"
        description="Pin lecture notes, internship specs, or workout reflections and extract AI action items."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New Note
          </Button>
        }
      />

      <div className="mb-5 relative max-w-md">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search notes or tags..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No notes found"
          description="Create your first note to store knowledge and extract action items."
          action={<Button size="sm" onClick={() => setModalOpen(true)}>Create Note</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((n) => (
            <Card key={n.id} className="p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-sm">{n.title}</h3>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => updateNote(n.id, { is_pinned: !n.is_pinned })}
                    className={`p-1 rounded ${n.is_pinned ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                    aria-label="Pin note"
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => deleteNote(n.id)} className="p-1 text-muted-foreground hover:text-red-400" aria-label="Delete note">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground whitespace-pre-line line-clamp-5">{n.content}</p>
              {n.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {n.tags.map((tag) => (
                    <Badge key={tag} variant="muted">#{tag}</Badge>
                  ))}
                </div>
              )}
              {n.ai_summary && (
                <div className="rounded-lg border border-primary/25 bg-primary/5 p-2.5 text-xs space-y-1">
                  <div className="font-semibold text-primary text-[11px]">Summary</div>
                  <p className="text-muted-foreground">{n.ai_summary}</p>
                  {n.action_items.length > 0 && (
                    <ul className="list-disc pl-4 pt-1 text-[11px] text-foreground/90">
                      {n.action_items.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <div className="mt-auto pt-2 flex justify-end">
                <Button variant="outline" size="sm" onClick={() => handleSummarize(n.id, n.title, n.content)}>
                  <Sparkles className="h-3.5 w-3.5" /> Summarize & Extract
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Note">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Content</Label>
            <Textarea required rows={6} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Use - bullets or TODO: lines to extract action items..." />
          </div>
          <div className="space-y-1.5">
            <Label>Tags (comma separated)</Label>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="college, internship, fitness" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Note</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
