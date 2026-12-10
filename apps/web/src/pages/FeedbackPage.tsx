import React, { useState } from 'react';
import {
  Bug,
  HelpCircle,
  Lightbulb,
  MessageSquarePlus,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useFeedbackListQuery,
  useSubmitFeedbackMutation,
} from '@/lib/api/feedback.api';
import { FeedbackCategory } from '@/lib/types';
import { useUiStore } from '../stores/useUiStore';

const CATEGORY_OPTIONS: Array<{
  value: FeedbackCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}> = [
  {
    value: FeedbackCategory.IMPROVEMENT,
    label: 'Improvement',
    icon: Lightbulb,
    accentClass: 'text-[#4B8DF8]',
  },
  {
    value: FeedbackCategory.BUG,
    label: 'Bug Report',
    icon: Bug,
    accentClass: 'text-[#EF4444]',
  },
  {
    value: FeedbackCategory.QUESTION,
    label: 'Question',
    icon: HelpCircle,
    accentClass: 'text-[#22C55E]',
  },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function FeedbackPage() {
  const showToast = useUiStore((s) => s.showToast);
  const { data: feedbackData, isLoading } = useFeedbackListQuery();
  const submitFeedback = useSubmitFeedbackMutation();

  const [category, setCategory] = useState<FeedbackCategory>(
    FeedbackCategory.IMPROVEMENT
  );
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const entries = feedbackData?.data ?? [];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      setError('Please enter both a subject and feedback message.');
      return;
    }
    setError(null);

    submitFeedback.mutate(
      { category, subject, message },
      {
        onSuccess: () => {
          setSubject('');
          setMessage('');
          showToast('Thank you! Your feedback has been logged.');
        },
      }
    );
  }

  return (
    <div
      aria-label="Workspace Feedback"
      className="flex flex-1 flex-col gap-4 p-4 sm:p-6 lg:p-7"
    >
      {/* Header */}
      <div>
        <h1 className="font-display text-fluid-title font-semibold tracking-tight text-[var(--text-primary)]">
          Feedback
        </h1>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Share product suggestions, report issues, or ask the internal ops
          team a question.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        {/* Submission Form */}
        <section
          aria-label="Submit Feedback"
          className="lg:col-span-5 rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5"
        >
          <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--accent-blue)]">
              <MessageSquarePlus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Send Feedback
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Reviewed weekly by Internal Operations
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {error}
              </p>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Category
              </label>
              <div className="grid grid-cols-3 gap-2">
                {CATEGORY_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = category === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCategory(opt.value)}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[var(--accent-blue)] bg-[var(--accent-blue)]/10 text-[var(--text-primary)]'
                          : 'border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 ${opt.accentClass}`} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Subject
              </label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of your request or question..."
                className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Details
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Include steps, context, or desired outcome..."
                className="w-full rounded-xl border border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/50"
              />
            </div>

            <Button
              type="submit"
              disabled={submitFeedback.isPending}
              className="h-9 w-full rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
            >
              <Send className="mr-1.5 h-3.5 w-3.5" />
              {submitFeedback.isPending ? 'Submitting...' : 'Submit Feedback'}
            </Button>
          </form>
        </section>

        {/* Feedback History */}
        <section
          aria-label="Recent Submissions"
          className="lg:col-span-7 rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Recent Submissions
            </h2>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          {isLoading ? (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-20 w-full rounded-xl" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--text-muted)]">
              No feedback submitted yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
              {entries.map((entry) => {
                const meta =
                  CATEGORY_OPTIONS.find((c) => c.value === entry.category) ??
                  CATEGORY_OPTIONS[0];
                const Icon = meta.icon;
                return (
                  <li key={entry.id} className="py-3.5 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                        <Icon className={`h-3.5 w-3.5 ${meta.accentClass}`} />
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {formatDate(entry.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-xs font-semibold text-[var(--text-primary)]">
                      {entry.subject}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {entry.message}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
