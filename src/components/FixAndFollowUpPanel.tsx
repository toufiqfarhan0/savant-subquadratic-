'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, PaperPlaneRight } from '@phosphor-icons/react';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { isFollowUpAnswer, readJsonResponseSafe } from '@/lib/client-validators';
import type { FollowUpAnswer, TracePatch } from '@/types/chronotrace';

interface FixAndFollowUpPanelProps {
  patch: TracePatch;
  responseId: string;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

function renderInlineTokens(segment: string, keyPrefix: string) {
  const tokens = segment.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-[var(--color-ink)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="rounded-[4px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--color-paid)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>;
  });
}

function renderFormattedText(text: string) {
  const blocks = text.split(/(```[\w-]*\r?\n?[\s\S]*?```)/g);
  return blocks.map((block, idx) => {
    if (block.startsWith('```') && block.endsWith('```') && block.length >= 6) {
      const inner = block.replace(/^```[\w-]*\r?\n?/, '').replace(/\r?\n?```$/, '');
      return (
        <pre
          key={`fence-${idx}`}
          className="my-2 overflow-x-auto rounded-[6px] border border-[var(--color-rule)] bg-[var(--diff-ctx-bg)] p-3 font-mono text-[12px] leading-relaxed text-[var(--color-print)]"
        >
          <code>{inner}</code>
        </pre>
      );
    }
    return (
      <span key={`inline-${idx}`} className="whitespace-pre-wrap">
        {renderInlineTokens(block, `seg-${idx}`)}
      </span>
    );
  });
}

function getDiffLineStyle(line: string) {
  if (line.startsWith('@@') || line.startsWith('---') || line.startsWith('+++')) {
    return {
      bg: 'var(--diff-hunk-bg)',
      color: 'var(--diff-hunk-text)',
    };
  }
  if (line.startsWith('+')) {
    return {
      bg: 'var(--diff-add-bg)',
      color: 'var(--diff-add-text)',
    };
  }
  if (line.startsWith('-')) {
    return {
      bg: 'var(--diff-del-bg)',
      color: 'var(--diff-del-text)',
    };
  }
  return {
    bg: 'var(--diff-ctx-bg)',
    color: 'var(--diff-ctx-text)',
  };
}

export function FixAndFollowUpPanel({ patch, responseId }: FixAndFollowUpPanelProps) {
  const reduce = useReducedMotion();
  const [copiedDiff, setCopiedDiff] = useState(false);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [currentRespId, setCurrentRespId] = useState(responseId);
  const [thread, setThread] = useState<Array<{ q: string; answer: FollowUpAnswer }>>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canFollowUp =
    currentRespId.trim().length > 0 && !currentRespId.startsWith('replay_');

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  async function copyPatch() {
    try {
      await navigator.clipboard.writeText(`${patch.unifiedDiff}\n\n${patch.regressionTest}`);
      setCopiedDiff(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedDiff(false), 1800);
    } catch {
      setErrorMsg('Clipboard access denied by browser permissions.');
    }
  }

  async function sendQuestion(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || asking || !canFollowUp) return;
    setAsking(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          previousResponseId: currentRespId,
          question: trimmed,
        }),
      });
      const parsed = await readJsonResponseSafe(res);
      if (!parsed.ok) {
        setErrorMsg(parsed.error);
        return;
      }
      const followUpData = parsed.data;
      if (!isFollowUpAnswer(followUpData)) {
        setErrorMsg('Unexpected follow-up response shape.');
        return;
      }
      setCurrentRespId(followUpData.responseId);
      setThread((prev) => [...prev, { q: trimmed, answer: followUpData }]);
      setQuestion('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error');
    } finally {
      setAsking(false);
    }
  }

  const diffLines = patch.unifiedDiff.split('\n');

  return (
    <section
      aria-label="Proposed patch and stateful follow-up"
      className="grid grid-cols-1 divide-y divide-[var(--color-rule)] bg-[var(--color-cotton)] lg:grid-cols-2 lg:divide-x lg:divide-y-0"
    >
      {/* Unified Diff & Regression Test */}
      <div className="min-w-0 p-5 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
            Proposed patch and test
          </h2>
          <button
            type="button"
            onClick={copyPatch}
            className="stock-action stock-action-compact relative whitespace-nowrap text-[13px]"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {copiedDiff ? (
                <m.span
                  key="copied-icon"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                  className="inline-flex text-[var(--color-paid)]"
                >
                  <Check size={14} weight="bold" aria-hidden="true" />
                </m.span>
              ) : (
                <m.span
                  key="copy-icon"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                  className="inline-flex"
                >
                  <Copy size={14} weight="regular" aria-hidden="true" />
                </m.span>
              )}
            </AnimatePresence>
            <span>{copiedDiff ? 'Copied' : 'Copy patch'}</span>
          </button>
        </div>
        <div className="sr-only" role="status" aria-live="polite">
          {copiedDiff ? 'Patch copied to clipboard' : ''}
        </div>

        <p className="mt-2.5 max-w-[65ch] text-[14px] leading-[1.6] text-[var(--color-ink-2)]">
          Target:{' '}
          <code className="font-mono text-[13px] font-medium text-[var(--color-paid)]">
            {patch.targetFile}
          </code>{' '}
          ({patch.explanation})
        </p>

        <div
          tabIndex={0}
          role="region"
          aria-label="Unified diff patch"
          className="mt-4 overflow-x-auto rounded-[6px] border border-[var(--color-rule)] bg-[var(--diff-ctx-bg)] font-mono text-[12px] leading-[1.65]"
        >
          {diffLines.map((line, i) => {
            const style = getDiffLineStyle(line);
            return (
              <div
                key={`diff-${i}`}
                className="flex min-w-max items-stretch border-b border-[var(--color-rule)] last:border-b-0"
                style={{ backgroundColor: style.bg, color: style.color }}
              >
                <span
                  aria-hidden="true"
                  className="fig w-10 shrink-0 select-none border-r border-[var(--color-rule)] px-2 py-0.5 text-right text-[var(--diff-lineno-text)]"
                >
                  {i + 1}
                </span>
                <span className="whitespace-pre px-3 py-0.5">{line || ' '}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 text-[13px] font-medium text-[var(--color-muted)]">
          Generated regression test
        </div>
        <pre
          tabIndex={0}
          role="region"
          aria-label="Generated regression test"
          className="mt-2 overflow-auto whitespace-pre-wrap break-words rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)] p-3.5 font-mono text-[12px] leading-relaxed text-[var(--color-print)]"
        >
          {patch.regressionTest}
        </pre>
      </div>

      {/* Stateful Responses API Follow-up */}
      <div className="flex min-w-0 flex-col justify-between p-5 md:p-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
              Follow-up queries
            </h2>
            <span className="rounded-[4px] border border-[var(--color-rule-2)] bg-[var(--color-paper)] px-2.5 py-1 text-[12px] font-medium text-[var(--color-muted)]">
              Chained via <code className="font-mono">previous_response_id</code>
            </span>
          </div>
          <p className="mt-2.5 text-[14px] text-[var(--color-ink-2)]">
            {canFollowUp ? (
              <>
                Resumes live server state{' '}
                <code className="font-mono text-[13px] text-[var(--color-paid)]">
                  {currentRespId.slice(0, 26)}...
                </code>{' '}
                without re-uploading the repository.
              </>
            ) : (
              'Run a live trace first to unlock stateful follow-up queries on the cached repository.'
            )}
          </p>

          {thread.length > 0 && (
            <div className="mt-4 max-h-72 divide-y divide-[var(--color-rule)] overflow-y-auto overscroll-contain rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)]">
              {thread.map((turn, i) => (
                <m.div
                  key={`turn-${i}`}
                  initial={reduce ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.18, ease: EASE_OUT }}
                  className="p-4"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--color-paid)]">
                      Q: {turn.q}
                    </span>
                    <span className="fig shrink-0 text-[12px] font-medium text-[var(--color-muted)]">
                      cached{' '}
                      <span className="font-mono">
                        {turn.answer.usage.cachedTokens.toLocaleString()}
                      </span>
                    </span>
                  </div>
                  <div className="text-[14px] leading-relaxed text-[var(--color-print)]">
                    {renderFormattedText(turn.answer.answer)}
                  </div>
                </m.div>
              ))}
            </div>
          )}

          {errorMsg && (
            <div
              id="followup-error"
              role="alert"
              className="mt-3 rounded-[6px] border p-3 text-[13px] font-medium"
              style={{
                borderColor: 'var(--paid-border)',
                backgroundColor: 'var(--paid-wash)',
                color: 'var(--diff-del-text)',
              }}
            >
              {errorMsg}
            </div>
          )}
        </div>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(question);
          }}
          className="mt-5 flex gap-2.5 border-t border-[var(--color-rule)] pt-5"
        >
          <label htmlFor="followup-question-input" className="sr-only">
            Follow-up question about this causal trace
          </label>
          <input
            id="followup-question-input"
            name="followupQuestion"
            type="text"
            disabled={!canFollowUp || asking}
            value={question}
            aria-invalid={Boolean(errorMsg)}
            aria-describedby={errorMsg ? 'followup-error' : undefined}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask SubQ Savant a follow-up question about files, commits, or rollout..."
            className="coral-input flex-1 text-[14px]"
          />
          <button
            type="submit"
            disabled={!canFollowUp || asking || question.trim().length === 0}
            className="btn btn-ink btn-compact min-h-[48px] px-5 text-[14px]"
          >
            <PaperPlaneRight size={15} weight="fill" aria-hidden="true" />
            <span>{asking ? 'Sending…' : 'Ask'}</span>
          </button>
        </form>
      </div>
    </section>
  );
}
