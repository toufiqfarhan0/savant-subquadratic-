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

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const SUGGESTED_QUESTIONS = [
  'Which other files in this repository could violate the same invariant?',
  'Explain why each historical commit looked safe in code review on its own.',
  'List a 3-step rollout plan for this patch.',
];

function renderFormattedText(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[var(--color-accent-2)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="border border-[var(--color-rule)] bg-[var(--color-paper)] px-1 py-0.5 font-mono text-xs text-[var(--color-accent)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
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
    if (!trimmed || asking) return;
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
      className="grid grid-cols-1 divide-y-2 divide-[var(--color-rule)] lg:grid-cols-2 lg:divide-x-2 lg:divide-y-0"
    >
      {/* Unified Diff & Regression Test */}
      <div className="min-w-0 p-4 md:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg text-[var(--color-ink)]">Proposed patch and test</h2>
          <button
            type="button"
            onClick={copyPatch}
            className="arcade-btn-secondary relative inline-flex min-h-[44px] items-center gap-1.5 px-3 text-xs md:min-h-[36px]"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {copiedDiff ? (
                <m.span
                  key="copied-icon"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.35 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.35 }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                  className="inline-flex text-[var(--color-accent-2)]"
                >
                  <Check size={14} weight="bold" aria-hidden="true" />
                </m.span>
              ) : (
                <m.span
                  key="copy-icon"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.35 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.35 }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                  className="inline-flex"
                >
                  <Copy size={14} weight="bold" aria-hidden="true" />
                </m.span>
              )}
            </AnimatePresence>
            {copiedDiff ? 'Copied' : 'Copy patch'}
          </button>
        </div>
        <div className="sr-only" role="status" aria-live="polite">
          {copiedDiff ? 'Patch copied to clipboard' : ''}
        </div>

        <p className="mt-2 max-w-[65ch] text-sm text-[var(--color-ink-2)]">
          Target:{' '}
          <code className="font-mono text-xs text-[var(--color-accent-2)]">{patch.targetFile}</code>
          : {patch.explanation}
        </p>

        <div
          tabIndex={0}
          role="region"
          aria-label="Unified diff patch"
          className="mt-3 overflow-x-auto border-2 border-[var(--color-rule)] bg-[var(--diff-ctx-bg)] font-mono text-xs leading-[1.6]"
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
                  className="w-9 shrink-0 select-none border-r border-[var(--color-rule)] px-2 py-0.5 text-right tabular-nums text-[var(--diff-lineno-text)]"
                >
                  {i + 1}
                </span>
                <span className="whitespace-pre px-3 py-0.5">{line || ' '}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 text-xs font-bold text-[var(--color-muted)]">
          Generated regression test
        </div>
        <pre
          tabIndex={0}
          role="region"
          aria-label="Generated regression test"
          className="mt-1.5 overflow-auto whitespace-pre-wrap break-words border-2 border-[var(--color-rule)] bg-[var(--color-paper-2)] p-3 font-mono text-xs leading-relaxed text-[var(--color-ink)]"
        >
          {patch.regressionTest}
        </pre>
      </div>

      {/* Stateful Responses API Follow-up */}
      <div className="flex min-w-0 flex-col justify-between p-4 md:p-6">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg text-[var(--color-ink)]">Follow-up queries</h2>
            <span className="border-2 border-[var(--color-accent-2)] bg-[var(--diff-add-bg)] px-2 py-0.5 text-xs font-bold text-[var(--color-accent-2)]">
              State cached (<code className="font-mono">previous_response_id</code>)
            </span>
          </div>
          <p className="mt-2 text-sm text-[var(--color-ink-2)]">
            Resumes{' '}
            <code className="font-mono text-xs text-[var(--color-accent)]">
              {currentRespId.slice(0, 22)}...
            </code>{' '}
            without re-uploading the repository.
          </p>

          <div className="mt-3 flex flex-col gap-2">
            {SUGGESTED_QUESTIONS.map((sq) => (
              <button
                key={sq}
                type="button"
                aria-disabled={asking}
                disabled={asking}
                onClick={() => sendQuestion(sq)}
                className="arcade-btn-secondary min-h-[44px] w-full px-3 py-2 text-left text-xs disabled:cursor-not-allowed md:min-h-[38px]"
              >
                {sq}
              </button>
            ))}
          </div>

          {thread.length > 0 && (
            <div className="arcade-well mt-4 max-h-64 divide-y-2 divide-[var(--color-rule)] overflow-y-auto overscroll-contain">
              {thread.map((turn, i) => (
                <m.div
                  key={`turn-${i}`}
                  initial={reduce ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.16, ease: EASE_OUT }}
                  className="p-3"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--color-accent)]">
                      Q: {turn.q}
                    </span>
                    <span className="shrink-0 text-xs font-bold tabular-nums text-[var(--color-accent-2)]">
                      cached{' '}
                      <span className="font-mono">
                        {turn.answer.usage.cachedTokens.toLocaleString()}
                      </span>
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--color-ink)]">
                    {renderFormattedText(turn.answer.answer)}
                  </p>
                </m.div>
              ))}
            </div>
          )}

          {errorMsg && (
            <div
              id="followup-error"
              role="alert"
              className="mt-3 border-2 border-[var(--color-crt-r)] bg-[var(--diff-del-bg)] p-2.5 text-xs font-bold text-[var(--diff-del-text)]"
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
          className="mt-4 flex gap-2 border-t-2 border-[var(--color-rule)] pt-4"
        >
          <label htmlFor="followup-question-input" className="sr-only">
            Follow-up question about this causal trace
          </label>
          <input
            id="followup-question-input"
            name="followupQuestion"
            type="text"
            value={question}
            aria-invalid={Boolean(errorMsg)}
            aria-describedby={errorMsg ? 'followup-error' : undefined}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about affected files, commits, or rollout steps..."
            className="min-h-[48px] flex-1 border-2 border-[var(--color-muted)] bg-[var(--color-paper-2)] px-3 text-base text-[var(--color-ink)] placeholder:text-[var(--color-muted)] sm:text-xs"
          />
          <button
            type="submit"
            disabled={asking || question.trim().length === 0}
            className="arcade-btn inline-flex min-h-[48px] items-center gap-1.5 whitespace-nowrap px-4 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PaperPlaneRight size={14} weight="fill" aria-hidden="true" />
            {asking ? 'Sending…' : 'Ask'}
          </button>
        </form>
      </div>
    </section>
  );
}
