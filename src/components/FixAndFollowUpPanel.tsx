'use client';

import { useState } from 'react';
import { Check, Copy, Send, Wrench } from 'lucide-react';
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
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12" aria-label="Patch and Stateful Follow-Up">
      {/* Patch & Test */}
      <div className="bezel-panel p-4 sm:p-5 lg:col-span-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
            <h2 className="mono-label text-xs font-semibold text-[#E8EEF8]">
              04 // Verified Fix & Regression Test
            </h2>
          </div>
          <button
            type="button"
            onClick={copyPatch}
            className="mono-label inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[#243857] bg-[#0B1220] px-3 text-xs text-[#E8EEF8] hover:border-[#D4A72C]"
          >
            {copiedDiff ? <Check className="h-3.5 w-3.5 text-[#4ADE80]" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedDiff ? 'Copied' : 'Copy Patch'}
          </button>
        </div>

        <p className="mb-3 text-xs text-[#8FA3BF]">
          Target: <code className="text-[#E8EEF8]">{patch.targetFile}</code> — {patch.explanation}
        </p>

        <pre className="mb-3 overflow-x-auto rounded-[6px] border border-[#243857] bg-[#0B1220] p-3 font-mono text-xs leading-relaxed text-[#4ADE80]">
          {patch.unifiedDiff}
        </pre>

        <div className="mono-label mb-1.5 text-xs text-[#8FA3BF]">Generated Regression Test</div>
        <pre className="overflow-x-auto rounded-[6px] border border-[#243857] bg-[#0B1220] p-3 font-mono text-xs leading-relaxed text-[#E8EEF8]">
          {patch.regressionTest}
        </pre>
      </div>

      {/* Stateful Responses API Follow-up */}
      <div className="bezel-panel flex flex-col justify-between p-4 sm:p-5 lg:col-span-6">
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="mono-label text-xs font-semibold text-[#E8EEF8]">
              05 // Stateful Follow-Up (previous_response_id)
            </h2>
            <span className="mono-label text-xs text-[#4ADE80]">
              Server Context Cached
            </span>
          </div>
          <p className="mb-3 text-xs text-[#8FA3BF]">
            Continues directly from <code className="text-[#D4A72C]">{currentRespId.slice(0, 18)}…</code> without re-uploading the codebase.
          </p>

          <div className="mb-3 flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((sq) => (
              <button
                key={sq}
                type="button"
                disabled={asking}
                onClick={() => sendQuestion(sq)}
                className="min-h-[44px] rounded-[6px] border border-[#243857] bg-[#0B1220] px-3 py-2 text-left text-xs text-[#E8EEF8] transition-colors hover:border-[#D4A72C]"
              >
                {sq}
              </button>
            ))}
          </div>

          {thread.length > 0 && (
            <div className="mb-3 max-h-60 space-y-2.5 overflow-y-auto pr-1">
              {thread.map((turn, i) => (
                <div key={`turn-${i}`} className="rounded-[6px] border border-[#243857] bg-[#0B1220] p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#D4A72C]">
                      Q: {turn.q}
                    </span>
                    <span className="mono-label shrink-0 text-xs text-[#4ADE80]">
                      cached {turn.answer.usage.cachedTokens.toLocaleString()}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#E8EEF8]">
                    {turn.answer.answer}
                  </p>
                </div>
              ))}
            </div>
          )}

          {errorMsg && (
            <div className="mb-3 rounded border border-[#F87171]/40 bg-[#F87171]/10 p-2.5 text-xs text-[#F87171]">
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
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask Savant about any commit, file, or blast radius..."
            className="min-h-[44px] flex-1 rounded-[6px] border border-[#243857] bg-[#0B1220] px-3 text-xs text-[#E8EEF8] placeholder:text-[#8FA3BF] focus:border-[#D4A72C] focus:outline-none"
          />
          <button
            type="submit"
            disabled={asking || question.trim().length === 0}
            className="mono-label inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] bg-[#D4A72C] px-4 text-xs font-bold text-[#0B1220] hover:bg-[#e1b53b] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {asking ? 'Asking...' : 'Ask'}
          </button>
        </form>
      </div>
    </section>
  );
}
