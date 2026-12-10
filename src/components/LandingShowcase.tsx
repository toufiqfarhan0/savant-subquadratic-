'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowCounterClockwise } from '@phosphor-icons/react';
import type { LiveBenchmarkSpec } from '@/lib/preset-view-data';
import { Navbar } from './Navbar';

interface LandingShowcaseProps {
  specs: LiveBenchmarkSpec[];
  subqOnline: boolean;
}

const PREVIEW_LABELS: Record<string, string> = {
  'stripe-webhook-pool-deadlock': 'Pool leak',
  'multi-tenant-cache-bleed': 'Cache bleed',
  'double-credit-refund-race': 'Ledger race',
};

const PIN_STEPS = [
  {
    step: 1,
    heading: 'It reads the whole repo',
    hand: 'With vector RAG, chunking retrieves isolated snippets and drops calling files.',
    savant: 'SubQ Snap packs every source file, diff, and stack frame in one pass.',
  },
  {
    step: 2,
    heading: 'It links distant commits',
    hand: 'With manual blame, you only inspect the latest commit touching a crash line.',
    savant: 'Savant 4M reads the full commit sequence together to catch interacting edits.',
  },
  {
    step: 3,
    heading: 'It settles the root cause',
    hand: 'On your own, you patch downstream symptoms and wait for the next incident.',
    savant: 'ChronoTrace names the root commit, explains the failure, and drafts the fix.',
  },
] as const;

function formatTokenShort(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`;
  return `${Math.max(1, Math.round(tokens / 1000))}k`;
}

export function LandingShowcase({ specs, subqOnline }: LandingShowcaseProps) {
  const primary = specs[0]!;
  const primaryChain = primary.liveResult?.analysis.causalChain ?? null;

  const [pinStep, setPinStep] = useState<number>(1);
  const [jsReady, setJsReady] = useState<boolean>(false);
  const [selectedPreviewIdx, setSelectedPreviewIdx] = useState<number>(0);

  const sceneRef = useRef<HTMLElement | null>(null);
  const sceneInnerRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLDivElement | null>(null);
  const letterRef = useRef<HTMLDivElement | null>(null);
  const liftRef = useRef<HTMLElement | null>(null);
  const ppiRef = useRef<HTMLSpanElement | null>(null);
  const replyRef = useRef<HTMLDivElement | null>(null);
  const paidRef = useRef<HTMLSpanElement | null>(null);
  const animsRef = useRef<Animation[]>([]);
  const pinSectionRef = useRef<HTMLDivElement | null>(null);

  const runDeskAnimation = useCallback((immediate = false) => {
    animsRef.current.forEach((anim) => anim.cancel());
    animsRef.current = [];

    const inner = sceneInnerRef.current;
    const file = fileRef.current;
    const letter = letterRef.current;
    const lift = liftRef.current;
    const ppi = ppiRef.current;
    const reply = replyRef.current;
    const paid = paidRef.current;
    if (!inner || !file || !letter || !lift || !ppi || !reply || !paid) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (immediate || prefersReduced) {
      inner.style.opacity = '1';
      letter.style.transform = 'translate(0px, 0px) rotate(0deg)';
      lift.style.opacity = '0';
      ppi.style.opacity = '1';
      reply.style.opacity = '1';
      reply.style.transform = 'rotate(7deg)';
      paid.style.opacity = '1';
      paid.style.transform = 'rotate(-4deg) scale(1)';
      file.style.transform = 'rotate(-3deg)';
      return;
    }

    const ease = {
      out: 'cubic-bezier(0.16, 1, 0.3, 1)',
      glide: 'cubic-bezier(0.45, 0, 0.15, 1)',
      soft: 'cubic-bezier(0.4, 0, 0.2, 1)',
      press: 'cubic-bezier(0.5, 0, 0.75, 0)',
    };

    const play = (
      el: HTMLElement,
      kf: Keyframe[],
      options: KeyframeAnimationOptions,
    ) => {
      const anim = el.animate(kf, { fill: 'both', ...options });
      animsRef.current.push(anim);
      return anim;
    };

    play(inner, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 700,
      easing: ease.out,
    });

    play(
      letter,
      [
        {
          transform:
            'translate(calc(var(--u) * 0.9), calc(var(--u) * -16.2)) rotate(-2.2deg)',
          easing: ease.glide,
        },
        {
          offset: 0.2,
          transform:
            'translate(calc(var(--u) * 0.9), calc(var(--u) * -16.2)) rotate(-2.2deg)',
          easing: ease.glide,
        },
        { transform: 'translate(0px, 0px) rotate(0deg)' },
      ],
      { duration: 1700, delay: 700 },
    );

    play(
      lift,
      [
        { opacity: 1 },
        { opacity: 1, offset: 0.2 },
        { opacity: 0, offset: 0.75 },
        { opacity: 0 },
      ],
      { duration: 1700, delay: 700 },
    );

    play(ppi, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 480,
      delay: 2550,
      easing: ease.soft,
    });

    play(
      reply,
      [
        {
          opacity: 0,
          transform:
            'translate(calc(var(--u) * 22), calc(var(--u) * 6)) rotate(16deg)',
        },
        { opacity: 1, offset: 0.3 },
        { opacity: 1, transform: 'translate(0px, 0px) rotate(7deg)' },
      ],
      { duration: 1150, delay: 3050, easing: ease.out },
    );

    play(
      paid,
      [
        { opacity: 0, transform: 'rotate(-4deg) scale(1.14)', easing: ease.press },
        {
          opacity: 1,
          offset: 0.55,
          transform: 'rotate(-4deg) scale(0.985)',
          easing: ease.out,
        },
        { opacity: 1, transform: 'rotate(-4deg) scale(1)' },
      ],
      { duration: 520, delay: 4400 },
    );

    play(
      file,
      [
        { transform: 'rotate(-3deg)' },
        {
          offset: 0.5,
          transform: 'rotate(-3deg) translate(0.4px, 0.6px)',
          easing: ease.out,
        },
        { transform: 'rotate(-3deg)' },
      ],
      { duration: 520, delay: 4400, easing: ease.press },
    );
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    let started = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        const isVisible = Boolean(entry?.isIntersecting);
        animsRef.current.forEach((anim) => {
          if (anim.playState === 'finished') return;
          if (isVisible) anim.play();
          else anim.pause();
        });
        if (isVisible && !started) {
          started = true;
          const waitFonts =
            typeof document !== 'undefined' && document.fonts?.ready
              ? Promise.race([
                  document.fonts.ready,
                  new Promise<void>((resolve) => setTimeout(resolve, 900)),
                ])
              : Promise.resolve();
          waitFonts.then(() => runDeskAnimation(false));
        }
      },
      { threshold: 0.15 },
    );

    io.observe(scene);
    const fallback = setTimeout(() => {
      if (!started) {
        started = true;
        runDeskAnimation(true);
      }
    }, 3500);

    return () => {
      clearTimeout(fallback);
      io.disconnect();
      animsRef.current.forEach((anim) => anim.cancel());
      animsRef.current = [];
    };
  }, [runDeskAnimation]);

  useEffect(() => {
    setJsReady(true);
    const root = pinSectionRef.current;
    if (!root) return;

    const panels = Array.from(root.querySelectorAll<HTMLLIElement>('[data-pin-step]'));
    if (panels.length === 0) return;

    const wide = window.matchMedia('(min-width: 60rem)');
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && wide.matches) {
            const stepAttr = entry.target.getAttribute('data-pin-step');
            if (stepAttr) setPinStep(Number(stepAttr));
          }
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );

    panels.forEach((panel) => io.observe(panel));
    const sync = () => {
      if (!wide.matches) setPinStep(3);
    };
    wide.addEventListener('change', sync);

    return () => {
      wide.removeEventListener('change', sync);
      io.disconnect();
    };
  }, []);

  const primaryTriggerCommit = primary.commitsPreview[0];
  const primaryOriginCommit = primary.commitsPreview[primary.commitsPreview.length - 1];
  const heroSignalLine =
    primary.stackTrace.split('\n')[0]?.split(':')[0] ?? 'ConnectionAcquireTimeout';
  const heroReplyText = primaryChain?.[primaryChain.length - 1]
    ? `${primaryChain[primaryChain.length - 1]!.file} · ${primaryChain[primaryChain.length - 1]!.sha}`
    : `${primaryTriggerCommit?.sha ?? 'f30d98a'} links back to ${primaryOriginCommit?.sha ?? '9a41c02'}`;

  const activePreview = specs[selectedPreviewIdx] ?? primary;
  const activeLive = activePreview.liveResult;
  const ragPct = Math.round(activePreview.ragBaseline.recall * 100);
  const ragFoundCount = activePreview.ragBaseline.foundCulpritShas.length;
  const ragTotalCulprits =
    activePreview.ragBaseline.foundCulpritShas.length +
    activePreview.ragBaseline.missedCulpritShas.length;
  const shortLabel = PREVIEW_LABELS[activePreview.id] ?? activePreview.repoName;
  const briefCode = String(42 + selectedPreviewIdx).padStart(4, '0');
  const triggerPreviewCommit = activePreview.commitsPreview[0];
  const originPreviewCommit =
    activePreview.commitsPreview[activePreview.commitsPreview.length - 1];

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Inline #deboss filter for pressed coral stamp into textured cotton paper */}
      <svg className="coral-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="deboss" x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="3" seed="6" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -0.9 1.38" result="cover" />
          <feComposite in="SourceGraphic" in2="cover" operator="in" result="ink" />
          <feOffset in="SourceAlpha" dx="1.1" dy="1.3" result="o1" />
          <feComposite in="SourceAlpha" in2="o1" operator="out" result="wall" />
          <feGaussianBlur in="wall" stdDeviation="0.45" result="wallb" />
          <feFlood floodColor="rgb(74, 29, 18)" floodOpacity="0.7" />
          <feComposite in2="wallb" operator="in" />
          <feComposite in2="SourceAlpha" operator="in" result="shade" />
          <feOffset in="SourceAlpha" dx="-0.7" dy="-0.8" result="o2" />
          <feComposite in="SourceAlpha" in2="o2" operator="out" result="floor" />
          <feGaussianBlur in="floor" stdDeviation="0.35" result="floorb" />
          <feFlood floodColor="rgb(255, 246, 239)" floodOpacity="0.55" />
          <feComposite in2="floorb" operator="in" />
          <feComposite in2="SourceAlpha" operator="in" result="light" />
          <feOffset in="SourceAlpha" dx="0.6" dy="0.7" result="o3" />
          <feComposite in="o3" in2="SourceAlpha" operator="out" result="lip" />
          <feFlood floodColor="rgb(255, 255, 255)" floodOpacity="0.9" />
          <feComposite in2="lip" operator="in" result="lipw" />
          <feOffset in="SourceAlpha" dx="-0.5" dy="-0.6" result="o4" />
          <feComposite in="o4" in2="SourceAlpha" operator="out" result="edge" />
          <feGaussianBlur in="edge" stdDeviation="0.3" result="edgeb" />
          <feFlood floodColor="rgb(58, 42, 30)" floodOpacity="0.22" />
          <feComposite in2="edgeb" operator="in" result="edgew" />
          <feMerge>
            <feMergeNode in="lipw" />
            <feMergeNode in="edgew" />
            <feMergeNode in="ink" />
            <feMergeNode in="shade" />
            <feMergeNode in="light" />
          </feMerge>
        </filter>
      </svg>

      <div className="flex min-h-screen flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
        <div id="top" className="coral-desk">
          <Navbar activeRoute="home" />

          <main id="main-content" tabIndex={-1}>
            {/* 1. Desk Hero with animated window envelope, cotton dossier, and debossed stamp */}
            <section aria-labelledby="hero-heading" className="coral-hero">
              <div className="coral-container coral-hero__grid">
                <div className="coral-hero__text">
                  <h1 id="hero-heading" className="coral-hero__title">
                    Find the commit behind the crash.
                  </h1>
                  <p className="coral-hero__lead">
                    Full-repository forensics that reads your codebase, commit diffs, and stack
                    trace in one SubQ Savant 4M call, then hands you the fix.
                  </p>
                  <div className="coral-hero__actions">
                    <Link href="/workbench" className="btn btn-ink no-underline">
                      Open workbench
                    </Link>
                    <a href="#how-it-traces" className="stock-action no-underline">
                      See how it traces
                    </a>
                  </div>
                  <div className="coral-hero__terms">
                    <span>
                      4M tokens, zero chunking.{' '}
                      {subqOnline ? 'Live SubQ API connected.' : 'Configure SUBQ_API_KEY.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => runDeskAnimation(false)}
                      className="coral-replay-btn"
                    >
                      <ArrowCounterClockwise size={14} weight="regular" aria-hidden="true" />
                      <span>Replay desk</span>
                    </button>
                  </div>
                </div>

                <figure
                  ref={sceneRef}
                  className="coral-scene"
                  role="img"
                  aria-label={`An overhead felt desk: forensic dossier 0042 for ${primary.repoName} on textured cotton stock. The stack trace slip slides into the glassine window envelope while the patch card tucks beneath and Savant stamps the dossier Traced in coral ink.`}
                >
                  <div ref={sceneInnerRef} className="coral-scene__in" aria-hidden="true">
                    {/* Correspondence reply / causal card */}
                    <div ref={replyRef} className="coral-sheet coral-reply">
                      <p className="coral-reply__text">{heroReplyText}</p>
                      <p className="coral-reply__who">
                        {primary.filesCount} files · {primary.commitsCount} commits
                      </p>
                    </div>

                    {/* Main A5 Cotton Dossier */}
                    <div ref={fileRef} className="coral-sheet coral-inv coral-inv--file">
                      <span className="coral-inv__from">ChronoTrace</span>
                      <span className="coral-mono">C</span>
                      <span className="coral-inv__addr">
                        <b>{primary.repoName}</b>
                        Branch: {primary.branch}
                        <br />
                        Single-pass 4M context
                      </span>
                      <span className="coral-inv__no">
                        Incident <span className="fig">0042</span>
                      </span>
                      <span className="coral-inv__dates">
                        <span>
                          Ingest <span className="fig">Snap 1.3</span>
                        </span>
                        <span>
                          Reason <span className="fig">Savant 4M</span>
                        </span>
                      </span>
                      <span className="coral-inv__lines">
                        <span>Files packed</span>
                        <span className="fig">{primary.filesCount} files</span>
                        <span>Git history loaded</span>
                        <span className="fig">{primary.commitsCount} commits</span>
                        <span className="coral-inv__total">Context</span>
                        <span className="fig coral-inv__total">
                          {formatTokenShort(primary.estimatedTokens)} tok
                        </span>
                      </span>
                      <span className="coral-inv__pay">Live SubQ execution inside Workbench.</span>
                      <span ref={paidRef} className="coral-deboss">
                        Traced
                      </span>
                    </div>

                    {/* DL Window Envelope */}
                    <div className="coral-env">
                      <div className="coral-env__flapwrap">
                        <div className="coral-env__flap">
                          <i className="coral-env__gum" />
                        </div>
                      </div>
                      <div className="coral-env__back" />
                      <div ref={letterRef} className="coral-sheet coral-letter">
                        <i ref={liftRef} className="coral-sheet__lift" />
                        <span className="coral-letter__from">Stack Trace Signal</span>
                        <span className="coral-letter__addr">
                          <b>{primary.repoName}</b>
                          {heroSignalLine}
                        </span>
                      </div>
                      <div className="coral-env__glass" />
                      <div className="coral-env__front">
                        <div className="coral-env__paper" />
                        <span ref={ppiRef} className="coral-env__ppi">
                          <b>Savant 4M</b>1 call · 0 RAG
                        </span>
                      </div>
                    </div>
                  </div>
                </figure>
              </div>
            </section>
          </main>
        </div>

        {/* 2. Pinned 3-Step Run on clean paper stock */}
        <section id="how-it-traces" aria-labelledby="pin-heading" className="coral-q--chase">
          <div className="coral-container">
            <div className="coral-q__head">
              <h2 id="pin-heading">How does Savant find it?</h2>
              <p className="lead">
                Here is one production failure, from full repository ingestion to verified root commit.
              </p>
            </div>

            <div className={`coral-pin ${jsReady ? 'js' : ''}`} ref={pinSectionRef}>
              <figure
                className="coral-folio coral-pin__visual"
                data-step={String(pinStep)}
                role="img"
                aria-label={`Interactive three-step forensic record for ${primary.repoName}, showing full repository pack, cross-commit causal link, and settled Traced stamp.`}
              >
                <div className="coral-folio__in" aria-hidden="true">
                  <div className="coral-sheet coral-record">
                    <div className="coral-record__bar">
                      <span className="coral-record__mark">ChronoTrace</span>
                      <span className="coral-record__tabs">
                        <span className="is-on">Repos</span>
                        <span>Commits</span>
                        <span>Diffs</span>
                      </span>
                    </div>

                    <div className="coral-record__head">
                      <span className="coral-record__who">{primary.repoName}</span>
                      <span className="coral-record__what">
                        <span>Incident</span>
                        <span className="fig">0042</span>
                        <span className="fig">{formatTokenShort(primary.estimatedTokens)} tok</span>
                      </span>
                    </div>

                    <ol className="coral-record__steps">
                      <li>
                        <span>Repo packed via SubQ Snap 1.3</span>
                        <span className="fig">{primary.filesCount} files</span>
                      </li>
                      <li>
                        <span>Zero top-k chunk truncation</span>
                        <span className="fig">100% intact</span>
                      </li>
                      <li data-at="1">
                        <span>Trigger diff isolated</span>
                        <span className="fig">{primaryTriggerCommit?.sha ?? 'f30d98a'}</span>
                      </li>
                      <li data-at="2">
                        <span>Causal interaction linked</span>
                        <span className="fig">{primaryOriginCommit?.sha ?? '9a41c02'}</span>
                      </li>
                      <li data-at="3">
                        <span>Minimal fix ready to patch</span>
                        <span className="fig">Verified</span>
                      </li>
                    </ol>

                    <span className="coral-deboss coral-deboss--record" data-at="3">
                      Traced
                    </span>
                  </div>

                  {/* 4 Stacked Correspondence Index Cards */}
                  <div className="coral-cards" aria-hidden="true">
                    <div className="coral-card">
                      <span className="coral-card__tab">
                        <span>auth-rotator</span>
                        <span className="fig">0039</span>
                      </span>
                    </div>
                    <div className="coral-card">
                      <span className="coral-card__tab">
                        <span>cache-bleed</span>
                        <span className="fig">0040</span>
                      </span>
                    </div>
                    <div className="coral-card">
                      <span className="coral-card__tab">
                        <span>ledger-lock</span>
                        <span className="fig">0041</span>
                      </span>
                      <p className="coral-card__who">Filed with 0041</p>
                    </div>
                    <div className="coral-card coral-card--front" data-at="2">
                      <span className="coral-card__tab">
                        <span>{shortLabel}</span>
                        <span className="fig">0042</span>
                      </span>
                      <p className="coral-card__text">
                        {primary.ragBaseline.explanation.slice(0, 92)}
                      </p>
                      <p className="coral-card__who">
                        BM25 baseline misses {100 - Math.round(primary.ragBaseline.recall * 100)}% ·
                        Savant links {primary.commitsCount} commits
                      </p>
                    </div>
                  </div>
                </div>
              </figure>

              <ol className="coral-pin__panels" role="list">
                {PIN_STEPS.map((item) => {
                  const isOn = pinStep === item.step;
                  return (
                    <li
                      key={item.step}
                      data-pin-step={item.step}
                      className={`coral-pin__panel ${isOn ? 'is-on' : ''}`}
                    >
                      <button
                        type="button"
                        onClick={(event) => {
                          setPinStep(item.step);
                          event.currentTarget.closest('li')?.scrollIntoView({
                            block: 'center',
                            behavior: 'smooth',
                          });
                        }}
                        className="coral-pin__trigger"
                      >
                        <h3>{item.heading}</h3>
                        <p className="coral-pin__hand">{item.hand}</p>
                        <p className="coral-pin__savant">{item.savant}</p>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>

        {/* 3. Groove Benchmark Switcher + Dual-Document Spread */}
        <section
          id="deliverables"
          aria-labelledby="receive-heading"
          className="coral-q--receive coral-well-band"
        >
          <div className="coral-container">
            <div className="coral-q__head coral-q__head--split">
              <div className="coral-q__words">
                <h2 id="receive-heading">What does Savant catch?</h2>
                <p className="lead">
                  Switch across all three multi-commit incident repositories to inspect the failure
                  mechanism and where chunked vector search drops the thread.
                </p>
              </div>

              <fieldset className="coral-tone">
                <legend className="coral-tone__legend">Select incident benchmark</legend>
                <div className="coral-tone__track">
                  {specs.map((spec, idx) => {
                    const label = PREVIEW_LABELS[spec.id] ?? spec.repoName;
                    const active = selectedPreviewIdx === idx;
                    return (
                      <label
                        key={spec.id}
                        className={`coral-tone__stop ${active ? 'coral-tone__stop--active' : ''}`}
                      >
                        <input
                          type="radio"
                          name="benchmark-repo"
                          value={spec.id}
                          checked={active}
                          onChange={() => setSelectedPreviewIdx(idx)}
                        />
                        <span>{label}</span>
                      </label>
                    );
                  })}
                  <i
                    className="coral-tone__thumb"
                    aria-hidden="true"
                    style={{ transform: `translateX(${selectedPreviewIdx * 100}%)` }}
                  />
                </div>
                <p className="sr-only" aria-live="polite" data-tone-say="">
                  {shortLabel}: {activePreview.title}
                </p>
              </fieldset>
            </div>

            <figure className="coral-showcase">
              <div
                className="coral-client"
                role="img"
                aria-label={`Incident brief ${briefCode} for ${activePreview.repoName}: ${activePreview.title}. Vector RAG baseline reaches only ${ragPct}% recall (${ragFoundCount} of ${ragTotalCulprits} culprit commits).`}
              >
                <div className="coral-client__in">
                  <div className="coral-doc coral-mail">
                    <div className="coral-mail__head">
                      <p className="coral-mail__subject">{activePreview.title}</p>
                      <div className="coral-mail__meta">
                        <span>Repository</span>
                        <span>{activePreview.repoName}</span>
                        <span>Target load</span>
                        <span className="fig">
                          {formatTokenShort(activePreview.estimatedTokens)} tokens (0% cropped)
                        </span>
                        <span>BM25 baseline</span>
                        <span className="fig">
                          {ragPct}% recall ({ragFoundCount}/{ragTotalCulprits} culprit commits)
                        </span>
                      </div>
                    </div>

                    <div className="coral-mail__body">
                      <p>{activePreview.summary}</p>
                      <pre className="coral-mail__trace">{activePreview.stackTrace}</pre>
                      <p>Why vector retrieval misses it: {activePreview.ragBaseline.explanation}</p>
                      <Link href={`/workbench?preset=${activePreview.id}`} className="coral-mail__link">
                        Trace {activePreview.repoName} live
                      </Link>
                    </div>

                    <p className="coral-mail__foot">
                      <span>
                        {activeLive
                          ? `Verified live trace: ${activeLive.usage.latencyMs}ms (${activeLive.responseId})`
                          : 'Honest benchmark specification — dispatch executes live against SubQ API'}
                      </span>
                    </p>
                  </div>

                  {/* Overlapping Cotton Spec Ledger */}
                  <div className="coral-sheet coral-bill" aria-hidden="true">
                    <span className="coral-mono">C</span>
                    <span className="coral-bill__top">
                      <span className="coral-bill__title">
                        Brief <span className="fig">{briefCode}</span>
                      </span>
                      <i className="coral-status">{activeLive ? 'Live ran' : 'Live ready'}</i>
                    </span>

                    <span className="coral-bill__parties">
                      <span>
                        Ingest<b>SubQ Snap 1.3</b>
                      </span>
                      <span>
                        Reason<b>SubQ Savant 4M</b>
                      </span>
                    </span>

                    <span className="coral-bill__meta">
                      <span>
                        Branch<b className="fig">{activePreview.branch}</b>
                      </span>
                      <span>
                        Tokens<b className="fig">{activePreview.estimatedTokens.toLocaleString('en-US')}</b>
                      </span>
                    </span>

                    <span className="coral-bill__lines">
                      <span>{originPreviewCommit?.title ?? 'Earlier setup commit'}</span>
                      <span className="fig">{originPreviewCommit?.sha ?? '9a41c02'}</span>
                      <span>{triggerPreviewCommit?.title ?? 'Crash trigger commit'}</span>
                      <span className="fig">{triggerPreviewCommit?.sha ?? 'f30d98a'}</span>
                      <span>Files in context</span>
                      <span className="fig">{activePreview.filesCount}</span>
                      <span className="coral-bill__total">BM25 recall</span>
                      <span className="fig coral-bill__total">{ragPct}%</span>
                    </span>

                    <span className="coral-bill__pay">
                      Open Workbench to run live causal synthesis.
                    </span>
                  </div>
                </div>
              </div>
              <figcaption>
                Incident {briefCode} ({activePreview.repoName}) — single-call context comparison.
              </figcaption>
            </figure>
          </div>
        </section>

        {/* 4. Dark Ink Board + Folded Cotton Envelope Back CTA */}
        <section id="scale" aria-labelledby="scale-heading" className="coral-band coral-offer">
          <div className="coral-container coral-offer__grid">
            <div className="coral-offer__text">
              <h2 id="scale-heading">Built for full context.</h2>
              <p className="coral-price">
                <span className="coral-price__fig">4M</span>
                <span className="coral-price__unit">tokens in one call</span>
              </p>
              <ul className="coral-inc" role="list" aria-label="Architecture guarantees">
                <li>Full repository source and commit diffs packed together</li>
                <li>SubQ Snap 1.3 pre-ranking without vector chunk loss</li>
                <li>Stateful follow-up debugging via previous_response_id</li>
                <li>Strict live SubQ API execution with zero cached fakes</li>
              </ul>
            </div>

            <div className="coral-post" id="start">
              <div className="coral-post__env">
                <i className="coral-post__side--l" aria-hidden="true" />
                <i className="coral-post__side--r" aria-hidden="true" />
                <i className="coral-post__bottom" aria-hidden="true" />
                <span className="coral-post__flapwrap" aria-hidden="true">
                  <i className="coral-post__flap" />
                </span>
                <div className="coral-post__act">
                  <Link href="/workbench" className="btn btn-ink no-underline">
                    Open live workbench
                  </Link>
                  <p className="coral-post__terms">Start with a real repository or stack trace.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Editorial Close */}
        <footer className="coral-close">
          <div className="coral-container">
            <p className="coral-close__line">Push the trace. Savant finds the cause.</p>
            <div className="coral-close__row">
              <Link href="#top" className="coral-wordmark">
                ChronoTrace
              </Link>
              <nav className="coral-close__links" aria-label="Footer navigation">
                <a href="#how-it-traces">How it traces</a>
                <a href="#deliverables">Benchmarks</a>
                <a href="#scale">Scale</a>
                <Link href="/how-it-works">How it works</Link>
                <Link href="/workbench">Workbench</Link>
                <Link href="/pipeline">Pipeline</Link>
                <Link href="/pitch">Pitch</Link>
              </nav>
              <p className="coral-close__legal">SubQ Savant 1.4 and SubQ Snap 1.3</p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
