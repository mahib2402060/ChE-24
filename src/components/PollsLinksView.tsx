import {
  ArrowLeft,
  Check,
  ExternalLink,
  FolderOpen,
  Globe,
  GraduationCap,
  Link2,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  Vote,
} from 'lucide-react';
import { useState } from 'react';
import { formatRelativeTime } from '../lib/format';
import { getVoterToken, logEditHistory, supabase } from '../lib/supabase';
import type { LinkCategory, Poll, PollOption, PollVote, QuickLink } from '../types/database';
import { inputCls, labelCls, ModalForm, primaryBtnCls, secondaryBtnCls } from './ModalForm';

interface PollsLinksViewProps {
  polls: Poll[];
  pollOptions: PollOption[];
  pollVotes: PollVote[];
  quickLinks: QuickLink[];
  isCR: boolean;
  crName: string;
  onBack: () => void;
  onRefresh: () => void;
  onToast: (text: string, tone: 'success' | 'error') => void;
}

const LINK_META: Record<LinkCategory, { icon: typeof Link2; cls: string }> = {
  group: { icon: MessageCircle, cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  drive: { icon: FolderOpen, cls: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  classroom: { icon: GraduationCap, cls: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300' },
  portal: { icon: Globe, cls: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' },
  other: { icon: Link2, cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
};

export function PollsLinksView({
  polls,
  pollOptions,
  pollVotes,
  quickLinks,
  isCR,
  crName,
  onBack,
  onRefresh,
  onToast,
}: PollsLinksViewProps) {
  const voterToken = getVoterToken();
  const [votingId, setVotingId] = useState<string | null>(null);

  // Create Poll modal
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [saving, setSaving] = useState(false);

  // Quick Link modal
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<QuickLink | null>(null);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkCat, setLinkCat] = useState<LinkCategory>('group');
  const [linkDesc, setLinkDesc] = useState('');

  const castVote = async (pollId: string, optionId: string) => {
    setVotingId(pollId);
    const { error } = await supabase.from('poll_votes').insert({
      poll_id: pollId,
      option_id: optionId,
      voter_token: voterToken,
    });
    setVotingId(null);
    if (error) {
      if (error.code === '23505') {
        onToast('You have already voted in this poll!', 'error');
      } else {
        onToast(error.message, 'error');
      }
      return;
    }
    onToast('Vote recorded live!', 'success');
    onRefresh();
  };

  const createPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = optionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!question.trim() || lines.length < 2) {
      onToast('Enter a question and at least 2 options (one per line).', 'error');
      return;
    }
    setSaving(true);
    const { data: poll, error } = await supabase
      .from('polls')
      .insert({ question: question.trim(), is_active: true, updated_by: crName || 'CR' })
      .select()
      .single();
    if (error || !poll) {
      setSaving(false);
      return onToast(error?.message || 'Failed to create poll', 'error');
    }
    const { error: optErr } = await supabase.from('poll_options').insert(
      lines.map((label, idx) => ({
        poll_id: poll.id,
        label,
        sort_order: idx + 1,
      }))
    );
    setSaving(false);
    if (optErr) return onToast(optErr.message, 'error');
    void logEditHistory('Class Polls', 'created', question.trim(), crName);
    setPollModalOpen(false);
    setQuestion('');
    setOptionsText('');
    onToast('Class poll launched live!', 'success');
    onRefresh();
  };

  const togglePollActive = async (p: Poll) => {
    const { error } = await supabase.from('polls').update({ is_active: !p.is_active, updated_by: crName || 'CR' }).eq('id', p.id);
    if (error) return onToast(error.message, 'error');
    void logEditHistory('Class Polls', 'updated', `${!p.is_active ? 'Reopened' : 'Closed'}: ${p.question}`, crName);
    onToast(p.is_active ? 'Poll closed' : 'Poll reopened', 'success');
    onRefresh();
  };

  const deletePoll = async (p: Poll) => {
    if (!window.confirm(`Delete poll "${p.question}"?`)) return;
    const { error } = await supabase.from('polls').delete().eq('id', p.id);
    if (error) return onToast(error.message, 'error');
    void logEditHistory('Class Polls', 'deleted', p.question, crName);
    onToast('Poll deleted', 'success');
    onRefresh();
  };

  const openCreateLink = () => {
    setEditingLink(null);
    setLinkTitle('');
    setLinkUrl('');
    setLinkCat('group');
    setLinkDesc('');
    setLinkModalOpen(true);
  };

  const openEditLink = (l: QuickLink) => {
    setEditingLink(l);
    setLinkTitle(l.title);
    setLinkUrl(l.url);
    setLinkCat(l.category);
    setLinkDesc(l.description ?? '');
    setLinkModalOpen(true);
  };

  const saveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = linkUrl.trim().match(/^https?:\/\//i) ? linkUrl.trim() : `https://${linkUrl.trim()}`;
    setSaving(true);
    const payload = {
      title: linkTitle.trim(),
      url: cleanUrl,
      category: linkCat,
      description: linkDesc.trim() || null,
      sort_order: editingLink ? editingLink.sort_order : quickLinks.length + 1,
      updated_by: crName || 'CR',
    };
    const res = editingLink
      ? await supabase.from('quick_links').update(payload).eq('id', editingLink.id)
      : await supabase.from('quick_links').insert(payload);
    setSaving(false);
    if (res.error) return onToast(res.error.message, 'error');
    void logEditHistory('Quick Links', editingLink ? 'updated' : 'created', payload.title, crName);
    setLinkModalOpen(false);
    onToast(editingLink ? 'Quick link updated!' : 'Quick link added!', 'success');
    onRefresh();
  };

  const deleteLink = async (l: QuickLink) => {
    if (!window.confirm(`Delete link "${l.title}"?`)) return;
    const { error } = await supabase.from('quick_links').delete().eq('id', l.id);
    if (error) return onToast(error.message, 'error');
    void logEditHistory('Quick Links', 'deleted', l.title, crName);
    onToast('Link deleted', 'success');
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to More
      </button>

      {/* Class Polls */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
              Class Polls
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">One anonymous vote per device · updates live.</p>
          </div>
          {isCR && (
            <button type="button" onClick={() => setPollModalOpen(true)} className={primaryBtnCls}>
              <Plus className="h-4 w-4" />
              New Poll
            </button>
          )}
        </div>

        {polls.length > 0 ? (
          polls.map((poll) => {
            const opts = pollOptions.filter((o) => o.poll_id === poll.id);
            const votes = pollVotes.filter((v) => v.poll_id === poll.id);
            const myVote = votes.find((v) => v.voter_token === voterToken);
            const total = votes.length;

            return (
              <div
                key={poll.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        poll.is_active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      <Vote className="h-3 w-3" />
                      {poll.is_active ? 'Open' : 'Closed'}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      {total} {total === 1 ? 'vote' : 'votes'}
                    </span>
                  </div>
                  {isCR && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void togglePollActive(poll)}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {poll.is_active ? 'Close' : 'Reopen'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deletePoll(poll)}
                        className="rounded-lg p-1 text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <h3 className="mt-2.5 font-display text-base font-bold text-slate-900 dark:text-white">
                  {poll.question}
                </h3>

                <div className="mt-4 space-y-2.5">
                  {opts.map((opt) => {
                    const count = votes.filter((v) => v.option_id === opt.id).length;
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                    const chosen = myVote?.option_id === opt.id;
                    const disabled = !!myVote || !poll.is_active || votingId === poll.id;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => void castVote(poll.id, opt.id)}
                        className={`relative w-full overflow-hidden rounded-xl border px-3.5 py-3 text-left transition ${
                          chosen
                            ? 'border-brand-500 bg-brand-50/40 dark:border-brand-400 dark:bg-brand-500/10'
                            : disabled
                              ? 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40'
                              : 'border-slate-200 bg-white hover:border-brand-400 hover:bg-brand-50/20 dark:border-slate-700 dark:bg-slate-800/60'
                        }`}
                      >
                        {(myVote || !poll.is_active) && (
                          <div
                            className={`pointer-events-none absolute inset-y-0 left-0 transition-all duration-500 ${
                              chosen ? 'bg-brand-500/15 dark:bg-brand-500/25' : 'bg-slate-200/60 dark:bg-slate-700/40'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        )}
                        <div className="relative flex items-center justify-between gap-2 text-sm">
                          <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                            {chosen && <Check className="h-4 w-4 text-brand-600 dark:text-brand-400" />}
                            {opt.label}
                          </span>
                          {(myVote || !poll.is_active) && (
                            <span className="shrink-0 font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
                              {pct}% ({count})
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-[11px] text-slate-400">
                  Edited by <strong className="font-semibold text-slate-600 dark:text-slate-300">{poll.updated_by || 'CR 1'}</strong> · {formatRelativeTime(poll.updated_at || poll.created_at)}
                </p>
              </div>
            );
          })
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            No polls yet.
          </p>
        )}
      </section>

      {/* Quick Links */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
              Quick Links
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">WhatsApp, Messenger, Drive, Classroom & portals.</p>
          </div>
          {isCR && (
            <button type="button" onClick={openCreateLink} className={primaryBtnCls}>
              <Plus className="h-4 w-4" />
              Add Link
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {quickLinks.map((l) => {
            const meta = LINK_META[l.category];
            const Icon = meta.icon;
            return (
              <div
                key={l.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <a
                  href={l.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${meta.cls}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {l.title}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    </div>
                    {l.description && (
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">{l.description}</p>
                    )}
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      Edited by {l.updated_by || 'CR 1'}
                    </p>
                  </div>
                </a>
                {isCR && (
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => openEditLink(l)}
                      className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50 dark:text-brand-400"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteLink(l)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* New Poll Modal */}
      <ModalForm open={pollModalOpen} title="Create Class Poll" onClose={() => setPollModalOpen(false)}>
        <form onSubmit={(e) => void createPoll(e)} className="space-y-4">
          <div>
            <label className={labelCls}>Poll Question *</label>
            <input required value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Should we move tomorrow's lab to 2 PM?" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Options (one per line) *</label>
            <textarea
              required
              rows={4}
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              placeholder={'Yes, move to 2 PM\nNo, keep regular slot\nPostpone to next week'}
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPollModalOpen(false)} className={secondaryBtnCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving ? 'Launching…' : 'Launch Poll'}
            </button>
          </div>
        </form>
      </ModalForm>

      {/* Quick Link Modal */}
      <ModalForm
        open={linkModalOpen}
        title={editingLink ? 'Edit Quick Link' : 'Add Quick Link'}
        onClose={() => setLinkModalOpen(false)}
      >
        <form onSubmit={(e) => void saveLink(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <label className={labelCls}>Title *</label>
              <input required value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} placeholder="Batch WhatsApp" className={inputCls} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className={labelCls}>Category</label>
              <select value={linkCat} onChange={(e) => setLinkCat(e.target.value as LinkCategory)} className={inputCls}>
                <option value="group">Group Chat</option>
                <option value="drive">Drive</option>
                <option value="classroom">Classroom</option>
                <option value="portal">University Portal</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>URL *</label>
            <input required value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://..." className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Short Description</label>
            <input value={linkDesc} onChange={(e) => setLinkDesc(e.target.value)} placeholder="Optional subtitle" className={inputCls} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setLinkModalOpen(false)} className={secondaryBtnCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving ? 'Saving…' : editingLink ? 'Save Changes' : 'Add Link'}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}
