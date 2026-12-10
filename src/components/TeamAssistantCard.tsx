import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Maximize2,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  OverviewCalendarEvent,
  OverviewDigest,
  OverviewDrilldownTarget,
} from '@/lib/types';
import { useDirectoryFilterStore } from '../stores/usePageFiltersStore';
import { navigateWithDrilldown } from '../utils/drilldownNavigation';
import {
  answerTeamBoardQuestion,
  TeamBoardChatMessage,
} from '../utils/teamboardAssistant';

interface TeamAssistantCardProps {
  digest?: OverviewDigest;
  selectedDateKey: string;
  selectedDateLabel: string;
  selectedDayEvents: OverviewCalendarEvent[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const SUGGESTED_PROMPTS = [
  'Which department is largest?',
  'Show pinned announcements',
  'Latest uploaded documents',
  'What happened on this date?',
];

export function TeamAssistantCard({
  digest,
  selectedDateKey,
  selectedDateLabel,
  selectedDayEvents,
  isLoading = false,
  isError = false,
  onRetry,
}: TeamAssistantCardProps) {
  const navigate = useNavigate();
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<TeamBoardChatMessage[]>([]);

  const latestUserMsg = [...messages].reverse().find((m) => m.role === 'user');
  const latestBotMsg = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant');

  function handleSend(promptText?: string) {
    if (!digest) return;
    const query = (promptText ?? input).trim();
    if (!query) return;

    const reply = answerTeamBoardQuestion(query, {
      digest,
      selectedDateKey,
      selectedDateLabel,
      selectedDayEvents,
    });
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: 'user',
        content: query,
        timestamp: timeLabel,
      },
      {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        content: reply.answer,
        timestamp: timeLabel,
        actions: reply.actions,
      },
    ]);
    if (!promptText) {
      setInput('');
    }
  }

  function handleActionClick(target: OverviewDrilldownTarget) {
    setSheetOpen(false);
    navigateWithDrilldown(navigate, target);
  }

  if (isLoading) {
    return (
      <section
        aria-label="Loading TeamBoard Assistant"
        className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-6 w-44 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>

          <div className="mt-4 space-y-2">
            <Skeleton className="h-3.5 w-32 rounded" />
            <Skeleton className="h-3.5 w-full rounded" />
            <Skeleton className="h-3.5 w-4/5 rounded" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Skeleton className="h-[82px] w-full rounded-[16px]" />
            <Skeleton className="h-[82px] w-full rounded-[16px]" />
          </div>
        </div>

        <Skeleton className="mt-4 h-10 w-full rounded-full" />
      </section>
    );
  }

  if (isError || !digest) {
    return (
      <section
        aria-label="TeamBoard Assistant Error"
        className="flex min-h-[296px] flex-col items-center justify-center gap-3 rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-center"
      >
        <p className="text-sm font-medium text-[var(--text-primary)]">
          Unable to load workspace digest
        </p>
        {onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="rounded-full text-xs"
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Retry
          </Button>
        )}
      </section>
    );
  }

  return (
    <>
      <section
        aria-labelledby="teamboard-assistant-heading"
        className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 transition-colors duration-200"
      >
        <div>
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-[18px] w-[18px] text-[var(--accent-blue)]"
                aria-hidden="true"
              />
              <h2
                id="teamboard-assistant-heading"
                className="text-fluid-card-title font-medium text-[var(--text-primary)]"
              >
                How can I help you?
              </h2>
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setSheetOpen(true)}
              aria-label="Open TeamBoard assistant sheet"
              className="h-8 w-8 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Digest or Inline Q&A Reply */}
          {latestBotMsg && latestUserMsg ? (
            <div
              aria-live="polite"
              className="mt-4 rounded-[18px] border border-[var(--border-card)] bg-[var(--bg-elevated)] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-medium text-[var(--accent-blue)]">
                  Q: {latestUserMsg.content}
                </span>
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  aria-label="Return to Workspace Digest"
                  className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Digest
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-primary)]">
                {latestBotMsg.content}
              </p>

              {latestBotMsg.actions && latestBotMsg.actions.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {latestBotMsg.actions.map((action, idx) => (
                    <button
                      key={`${action.route}-${idx}`}
                      type="button"
                      onClick={() => handleActionClick(action)}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border-card)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-blue)] transition-colors hover:border-[var(--accent-blue)]"
                    >
                      <span>{action.label}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="mt-4">
                <h3 className="text-xs font-medium text-[var(--text-primary)]">
                  Workspace Digest
                </h3>
                <p className="mt-1.5 text-fluid-xs leading-relaxed text-[var(--text-secondary)]">
                  {summaryExpanded ? digest.fullText : digest.shortText}{' '}
                  <button
                    type="button"
                    onClick={() => setSummaryExpanded((prev) => !prev)}
                    className="inline font-medium text-[var(--accent-blue)] hover:underline"
                  >
                    {summaryExpanded ? 'Show less' : 'Read more'}
                  </button>
                </p>
              </div>

              {/* Dual Clickable Stat Tiles */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    handleActionClick({
                      route: '/announcements',
                      pinnedOnly: true,
                      label: 'Pinned Notices',
                    })
                  }
                  className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-left transition-colors hover:border-[var(--accent-blue)]/60"
                >
                  <p className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                    Pinned Notices
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="text-2xl font-medium tracking-tight text-[var(--text-primary)] tabular-nums">
                      {digest.pinnedNoticesCount}
                    </span>
                    <Badge className="h-5 rounded-full border-transparent bg-[#4B8DF8] dark:bg-[#6CA6FF] px-2 text-[10.5px] font-semibold text-white">
                      Priority
                    </Badge>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const store = useDirectoryFilterStore.getState();
                    store.reset();
                    store.setActiveOnly(true);
                    navigate('/directory');
                  }}
                  className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-left transition-colors hover:border-[var(--accent-blue)]/60"
                >
                  <p className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                    Active Staff
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="text-2xl font-medium tracking-tight text-[var(--text-primary)] tabular-nums">
                      {digest.activeEmployeesCount}
                    </span>
                    <Badge className="h-5 rounded-full border-transparent bg-[#168A47] dark:bg-[#2ECC71] px-2 text-[10.5px] font-semibold text-white dark:text-[#042411]">
                      Directory
                    </Badge>
                  </div>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Prompt Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="mt-4 flex items-center gap-2 rounded-full border border-[var(--border-card)] bg-[var(--bg-elevated)] px-4 py-1.5 transition-colors focus-within:border-[var(--accent-blue)]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about teams, notices, or files..."
            aria-label="Ask TeamBoard assistant"
            className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Send question"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-blue)] disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </section>

      {/* Slide-Over Sheet for Expanded Q&A */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="right"
          className="flex w-full flex-col border-l border-[var(--border-card)] bg-[var(--bg-card)] p-0 text-[var(--text-primary)] sm:max-w-md"
        >
          <SheetHeader className="border-b border-[var(--border-subtle)] px-5 py-4">
            <SheetTitle className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
              <Sparkles className="h-4 w-4 text-[var(--accent-blue)]" />
              <span>TeamBoard Assistant</span>
            </SheetTitle>
            <SheetDescription className="text-xs text-[var(--text-secondary)]">
              Query live employees, departments, announcements, documents, and
              calendar activity with instant navigation links.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-wrap gap-1.5 px-5 pt-4">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                className="rounded-full border border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-blue)] hover:text-[var(--text-primary)]"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">
                Workspace Snapshot:{' '}
              </span>
              {digest.fullText}
            </div>

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'ml-8 bg-[#4B8DF8] dark:bg-[#6CA6FF] text-white'
                    : 'mr-6 border border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                }`}
              >
                <p>{msg.content}</p>
                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {msg.actions.map((action, idx) => (
                      <button
                        key={`${action.route}-${idx}`}
                        type="button"
                        onClick={() => handleActionClick(action)}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-card)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-blue)] hover:border-[var(--accent-blue)]"
                      >
                        <span>{action.label}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}
                <span className="mt-1.5 block text-[10px] opacity-70 tabular-nums">
                  {msg.timestamp}
                </span>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="border-t border-[var(--border-subtle)] p-4"
          >
            <div className="flex items-center gap-2">
              <Input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about teams, notices, or documents..."
                aria-label="Ask TeamBoard assistant"
                className="h-10 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] px-4 text-xs"
              />
              <Button
                type="submit"
                disabled={!input.trim()}
                size="icon"
                aria-label="Send question"
                className="h-10 w-10 shrink-0 rounded-full bg-[#4B8DF8] dark:bg-[#6CA6FF] text-white hover:opacity-90"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
