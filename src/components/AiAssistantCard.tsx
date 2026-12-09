import React, { useState } from 'react';
import { Maximize2, RotateCcw, Send, Sparkles } from 'lucide-react';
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
import { AI_SUMMARY_CONTENT } from '../data/dashboardData';
import { AssistantMessage } from '../types/dashboard';
import {
  answerFinancialQuestion,
  AssistantQueryContext,
} from '../utils/localAssistant';

interface AiAssistantCardProps {
  context: AssistantQueryContext;
}

const SUGGESTED_PROMPTS = [
  'Which month had the highest revenue?',
  'What are my top spending categories?',
  'Summarize unpaid invoices & score',
];

export function AiAssistantCard({ context }: AiAssistantCardProps) {
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([]);

  const latestUserMsg = [...messages].reverse().find((m) => m.role === 'user');
  const latestBotMsg = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant');

  function handleSend(promptText?: string) {
    const query = (promptText ?? input).trim();
    if (!query) return;

    const reply = answerFinancialQuestion(query, context);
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
        content: reply,
        timestamp: timeLabel,
      },
    ]);
    if (!promptText) {
      setInput('');
    }
  }

  return (
    <>
      <section
        aria-labelledby="assistant-heading"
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
                id="assistant-heading"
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
              aria-label="Open financial assistant sheet"
              className="h-8 w-8 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Summary or Inline Q&A Reply */}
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
                  aria-label="Return to AI Summary"
                  className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Summary
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-primary)]">
                {latestBotMsg.content}
              </p>
            </div>
          ) : (
            <>
              <div className="mt-4">
                <h3 className="text-xs font-medium text-[var(--text-primary)]">
                  AI Summary
                </h3>
                <p className="mt-1.5 text-fluid-xs leading-relaxed text-[var(--text-secondary)]">
                  {summaryExpanded
                    ? AI_SUMMARY_CONTENT.fullText
                    : AI_SUMMARY_CONTENT.shortText}{' '}
                  <button
                    type="button"
                    onClick={() => setSummaryExpanded((prev) => !prev)}
                    className="inline font-medium text-[var(--accent-blue)] hover:underline"
                  >
                    {summaryExpanded ? 'Show less' : 'Read more'}
                  </button>
                </p>
              </div>

              {/* Dual Mini Stat Tiles */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <p className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                    Spending Trends
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="text-2xl font-medium tracking-tight text-[var(--text-primary)] tabular-nums">
                      7
                    </span>
                    <Badge className="h-5 rounded-full border-transparent bg-[#EA580C] dark:bg-[#F97316] px-2 text-[10.5px] font-semibold text-white">
                      Stable
                    </Badge>
                  </div>
                </div>

                <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <p className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                    Customer Payments
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="text-2xl font-medium tracking-tight text-[var(--text-primary)] tabular-nums">
                      25
                    </span>
                    <Badge className="h-5 rounded-full border-transparent bg-[#168A47] dark:bg-[#2ECC71] px-2 text-[10.5px] font-semibold text-white dark:text-[#042411]">
                      Processed
                    </Badge>
                  </div>
                </div>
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
            placeholder="Ask me anything..."
            aria-label="Ask me anything about your financial data"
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

      {/* Slide-Over Base UI Sheet for Expanded Q&A */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="right"
          className="flex w-full flex-col border-l border-[var(--border-card)] bg-[var(--bg-card)] p-0 text-[var(--text-primary)] sm:max-w-md"
        >
          <SheetHeader className="border-b border-[var(--border-subtle)] px-5 py-4">
            <SheetTitle className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
              <Sparkles className="h-4 w-4 text-[var(--accent-blue)]" />
              <span>Financial Assistant</span>
            </SheetTitle>
            <SheetDescription className="text-xs text-[var(--text-secondary)]">
              Ask questions grounded in your live Overview metrics, spending, and invoices.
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
                Period Summary:{' '}
              </span>
              {AI_SUMMARY_CONTENT.fullText}
            </div>

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'ml-8 bg-[#4B8DF8] dark:bg-[#6CA6FF] text-white'
                    : 'mr-8 border border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                }`}
              >
                <p>{msg.content}</p>
                <span className="mt-1 block text-[10px] opacity-70 tabular-nums">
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
                placeholder="Ask about revenue, spending, or invoices..."
                aria-label="Ask assistant"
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
