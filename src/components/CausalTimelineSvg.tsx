'use client';

import { useState } from 'react';
import type { CausalNode, SnapCommitScore } from '@/types/chronotrace';

interface CausalTimelineSvgProps {
  chain: CausalNode[];
  snapScores: SnapCommitScore[];
  invariantBroken: string;
  rootCauseSummary: string;
}

export function CausalTimelineSvg({
  chain,
  snapScores,
  invariantBroken,
  rootCauseSummary,
}: CausalTimelineSvgProps) {
  const [selectedStep, setSelectedStep] = useState<number>(chain[0]?.step ?? 1);
  const selectedNode = chain.find((c) => c.step === selectedStep) ?? chain[0];

  const nodeCount = Math.max(1, chain.length);
  const svgWidth = 760;
  const paddingX = 95;
  const spanX = svgWidth - paddingX * 2;

  return (
    <section className="bezel-panel p-4 sm:p-5" aria-label="Causal commit timeline graph">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="mono-label text-xs font-semibold text-[#E8EEF8]">
            02 // Multi-Commit Causal Radar (Click Node to Inspect)
          </h2>
          <p className="mt-1 text-xs text-[#8FA3BF]">{rootCauseSummary}</p>
        </div>
        <span className="mono-label shrink-0 self-start rounded border border-[#F87171]/40 bg-[#F87171]/15 px-2.5 py-1 text-xs text-[#F87171]">
          Broken Invariant
        </span>
      </div>

      <div className="mb-4 rounded-[6px] border border-[#F87171]/30 bg-[#0B1220] px-3 py-2 font-mono text-xs text-[#E8EEF8]">
        {invariantBroken}
      </div>

      {/* Interactive SVG Causal Arc Timeline */}
      <div className="overflow-x-auto rounded-[6px] border border-[#243857] bg-[#0B1220] p-3">
        <svg
          viewBox={`0 0 ${svgWidth} 190`}
          className="h-44 min-w-[600px] w-full"
          role="img"
          aria-label="Interactive timeline of causal commits"
        >
          {/* Baseline axis */}
          <line x1="40" y1="115" x2={svgWidth - 40} y2="115" stroke="#243857" strokeWidth="2" />

          {/* Connecting causal curves */}
          {chain.map((node, idx) => {
            if (idx === chain.length - 1) return null;
            const x1 = paddingX + (nodeCount === 1 ? spanX / 2 : (idx / (nodeCount - 1)) * spanX);
            const x2 = paddingX + ((idx + 1) / Math.max(1, nodeCount - 1)) * spanX;
            const midX = (x1 + x2) / 2;
            return (
              <path
                key={`arc-${node.sha}`}
                d={`M ${x1} 115 Q ${midX} 35 ${x2} 115`}
                fill="none"
                stroke="#D4A72C"
                strokeWidth="2"
                strokeDasharray="5 3"
              />
            );
          })}

          {/* Commit nodes */}
          {chain.map((node, idx) => {
            const x =
              nodeCount === 1 ? svgWidth / 2 : paddingX + (idx / (nodeCount - 1)) * spanX;
            const isSelected = selectedNode?.step === node.step;
            const fillColor =
              node.roleInChain === 'origin'
                ? '#8FA3BF'
                : node.roleInChain === 'amplifier'
                  ? '#D4A72C'
                  : '#F87171';

            return (
              <g
                key={`${node.sha}-${node.step}`}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`Inspect causal step ${node.step}: ${node.sha} ${node.title}`}
                className="cursor-pointer focus:outline-none"
                onClick={() => setSelectedStep(node.step)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedStep(node.step);
                  }
                }}
              >
                <circle cx={x} cy="115" r="24" fill="transparent" />
                {isSelected && (
                  <circle cx={x} cy="115" r="22" fill="none" stroke="#D4A72C" strokeWidth="1.5" />
                )}
                <circle
                  cx={x}
                  cy="115"
                  r="13"
                  fill={fillColor}
                  stroke="#0B1220"
                  strokeWidth="3"
                />
                <text
                  x={x}
                  y="119"
                  textAnchor="middle"
                  fill="#0B1220"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  {node.step}
                </text>
                <text
                  x={x}
                  y="147"
                  textAnchor="middle"
                  fill="#E8EEF8"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  {node.sha}
                </text>
                <text
                  x={x}
                  y="164"
                  textAnchor="middle"
                  fill="#8FA3BF"
                  fontSize="10"
                  fontFamily="ui-monospace, monospace"
                >
                  {node.roleInChain.toUpperCase()} · {Math.round(node.snapSuspicion * 100)}%
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected commit inspector + Snap radar top scores */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {selectedNode && (
          <div className="rounded-[6px] border border-[#243857] bg-[#0B1220] p-3.5 lg:col-span-7">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="mono-label text-xs font-bold text-[#D4A72C]">
                Step {selectedNode.step} · {selectedNode.sha} ({selectedNode.roleInChain})
              </span>
              <span className="font-mono text-xs text-[#8FA3BF]">
                {selectedNode.dateIso.slice(0, 10)} · {selectedNode.author}
              </span>
            </div>
            <div className="text-sm font-semibold text-[#E8EEF8]">{selectedNode.title}</div>
            <div className="mt-1 font-mono text-xs text-[#4ADE80]">{selectedNode.file}</div>
            <p className="mt-2 text-xs leading-relaxed text-[#E8EEF8]">{selectedNode.mechanism}</p>
            <div className="mt-3 rounded border border-[#F87171]/30 bg-[#F87171]/10 p-2.5 text-xs text-[#E8EEF8]">
              <span className="mono-label mr-1.5 text-xs font-bold text-[#F87171]">
                Why RAG missed:
              </span>
              {selectedNode.whyRagMissed}
            </div>
          </div>
        )}

        <div className="rounded-[6px] border border-[#243857] bg-[#0B1220] p-3.5 lg:col-span-5">
          <div className="mono-label mb-2.5 text-xs font-semibold text-[#E8EEF8]">
            SubQ Snap Commit Suspicion Radar (/v1/systemone)
          </div>
          <div className="space-y-2.5">
            {snapScores.slice(0, 5).map((item) => {
              const pct = Math.round(item.suspicion * 100);
              return (
                <div key={item.sha}>
                  <div className="mb-1 flex items-center justify-between font-mono text-xs">
                    <span className="text-[#E8EEF8]">{item.sha}</span>
                    <span className={pct >= 70 ? 'text-[#D4A72C]' : 'text-[#8FA3BF]'}>
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded bg-[#142238]">
                    <div
                      className="h-full rounded transition-all duration-300"
                      style={{
                        width: `${Math.max(4, pct)}%`,
                        backgroundColor: pct >= 70 ? '#D4A72C' : '#8FA3BF',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
