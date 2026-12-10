'use client';

import { useState } from 'react';
import { Check, Copy, PaperPlaneRight, Wrench } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { isFollowUpAnswer, readJsonResponseSafe } from '@/lib/client-validators';
import type { FollowUpAnswer, TracePatch } from '@/types/chronotrace';

interface FixAndFollowUpPanelProps {
  patch: TracePatch;
  responseId: string;
}

const SUGGESTED_QUESTIONS = [
  'Which other files in this repository could violate the same invariant?',
  'Explain why each historical commit looked safe in code review on its own.',
  'Give a 3-step zero-downtime rollout plan for this fix.',
];

function renderFormattedText(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--ink-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-1 py-0.5 font-mono text-[11px] text-[var(--accent-primary)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function FixAndFollowUpPanel({ patch, responseId }: FixAndFollowUpPanelProps) {
  const [copiedDiff, setCopiedDiff] = useState(false);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [currentRespId, setCurrentRespId] = useState(responseId);
  const [thread, setThread] = useState<Array<{ q: string; answer: FollowUpAnswer }>>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function copyPatch() {
    try {
      await navigator.clipboard.writeText(`${patch.unifiedDiff}\n\n${patch.regressionTest}`);
      setCopiedDiff(true);
      setTimeout(() => setCopiedDiff(false), 1800);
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

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12" aria-label="Patch and stateful follow-up">
      <div className="surface-panel min-w-0 p-5 sm:p-6 lg:col-span-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wrench size={17} weight="regular" className="text-[var(--signal-green)]" aria-hidden="true" />
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              Verified fix & test
            </h2>
          </div>
          <button
            type="button"
            onClick={copyPatch}
            className="btn-tactile hover-border inline-flex min-h-[44px] items-center gap-1.5 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-medium text-[var(--ink-primary)]"
          >
            <AnimatePresence mode="wait" initial={false}>
              {copiedDiff ? (
                <motion.span
                  key="copied-icon"
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.4 }}
                  transition={{ type: 'spring', duration: 0.28, bounce: 0 }}
                  className="inline-flex text-[var(--signal-green)]"
                >
                  <Check size={14} weight="bold" aria-hidden="true" />
                </motion.span>
              ) : (
                <motion.span
                  key="copy-icon"
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.4 }}
                  transition={{ type: 'spring', duration: 0.28, bounce: 0 }}
                  className="inline-flex"
                >
                  <Copy size={14} weight="regular" aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
            {copiedDiff ? 'Copied' : 'Copy patch'}
          </button>
        </div>

        <p className="mb-3 text-xs text-[var(--ink-secondary)]">
          Target: <code className="font-mono text-[var(--ink-primary)]">{patch.targetFile}</code>:{' '}
          {patch.explanation}
        </p>

        <pre className="surface-inset mb-3 overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-[var(--signal-green)]">
          {patch.unifiedDiff}
        </pre>

        <div className="mb-1.5 text-xs font-medium text-[var(--ink-muted)]">
          Generated regression test
        </div>
        <pre className="surface-inset overflow-x-auto whitespace-pre-wrap break-words p-3.5 font-mono text-xs leading-relaxed text-[var(--ink-primary)]">
          {patch.regressionTest}
        </pre>
      </div>

      <div className="surface-panel flex min-w-0 flex-col justify-between p-5 sm:p-6 lg:col-span-6">
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              Stateful follow-up
            </h2>
            <span className="badge-green-outline rounded-[5px] px-2.5 py-0.5 text-xs font-medium">
              previous_response_id cached
            </span>
          </div>
          <p className="mb-3 text-xs text-[var(--ink-secondary)]">
            Continues from{' '}
            <code className="font-mono text-[var(--accent-primary)]">
              {currentRespId.slice(0, 20)}...
            </code>{' '}
            without re-uploading the repo.
          </p>

          <div className="mb-3 flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((sq) => (
              <button
                key={sq}
                type="button"
                disabled={asking}
                onClick={() => sendQuestion(sq)}
                className="btn-tactile hover-accent min-h-[44px] rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-left text-xs text-[var(--ink-primary)]"
              >
                {sq}
              </button>
            ))}
          </div>

          {thread.length > 0 && (
            <div className="mb-3 max-h-60 space-y-2.5 overflow-y-auto overscroll-contain pr-1">
              {thread.map((turn, i) => (
                <motion.div
                  key={`turn-${i}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  className="surface-inset p-3.5"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--accent-primary)]">
                      Q: {turn.q}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-[var(--signal-green)]">
                      cached{' '}
                      <span className="font-mono">
                        {turn.answer.usage.cachedTokens.toLocaleString()}
                      </span>
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--ink-primary)]">
                    {renderFormattedText(turn.answer.answer)}
                  </p>
                </motion.div>
              ))}
            </div>
          )}

          {errorMsg && (
            <div className="alert-red mb-3 rounded-[6px] p-3 text-xs">
              {errorMsg}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(question);
          }}
          className="flex gap-2"
        >
          <input
            id="followup-question-input"
            name="followupQuestion"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask Savant about any commit, file, or blast radius..."
            className="min-h-[44px] flex-1 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={asking || question.trim().length === 0}
            className="btn-tactile btn-primary inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-[7px] px-4 text-xs font-medium disabled:opacity-50"
          >
            <PaperPlaneRight size={14} weight="bold" aria-hidden="true" />
            {asking ? 'Asking...' : 'Ask'}
          </button>
        </form>
      </div>
    </section>
  );
}
