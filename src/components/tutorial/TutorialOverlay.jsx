import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Compass, FastForward, Sparkles, X } from 'lucide-react';
import { useTutorial } from '../../context/useTutorial';
import { useGame } from '../../context/useGame';
import { TUTORIAL_CHAPTERS } from '../../data/tutorialSteps';
import { CritterAvatar } from '../hud/ProfileCard';

const SPOTLIGHT_PAD = 10;

function readTargetRect(targetName) {
  if (!targetName) return null;
  const el = document.querySelector(`[data-tutorial="${targetName}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  const x = Math.max(4, r.left - SPOTLIGHT_PAD);
  const y = Math.max(4, r.top - SPOTLIGHT_PAD);
  const maxW = Math.max(0, window.innerWidth - x - 4);
  const maxH = Math.max(0, window.innerHeight - y - 4);
  return {
    x,
    y,
    width: Math.min(r.width + SPOTLIGHT_PAD * 2, maxW),
    height: Math.min(r.height + SPOTLIGHT_PAD * 2, maxH),
    rx: Math.min(24, Math.max(12, Math.min(r.width, r.height) / 2)),
  };
}

export default function TutorialOverlay() {
  const {
    isActive,
    currentStep,
    stepIndex,
    totalSteps,
    isSubmitting,
    isWrongMode,
    dynamicTarget,
    nextStep,
    skipStep,
    skipTutorial,
    goToRequiredMode,
  } = useTutorial();
  const { state } = useGame();

  const activeTargetName = dynamicTarget?.target || currentStep?.target || null;
  const activeActionHint = dynamicTarget?.actionHint || currentStep?.actionHint || null;

  const maskId = useId();
  const [targetRect, setTargetRect] = useState(null);
  const [secondaryRect, setSecondaryRect] = useState(null);
  const [hasBlockingModal, setHasBlockingModal] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [confirmStepId, setConfirmStepId] = useState(null);
  const confirmSkipAll = Boolean(isActive && currentStep && confirmStepId === currentStep.id);

  // Track spotlight target element geometry with ResizeObserver + MutationObserver + scroll/resize
  useEffect(() => {
    if (!isActive || !currentStep) {
      return undefined;
    }

    let rafId = null;
    const measure = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      setTargetRect(readTargetRect(activeTargetName));
      setSecondaryRect(readTargetRect(currentStep.secondaryTarget));
      const openModal = document.querySelector('[role="dialog"][aria-modal="true"]');
      setHasBlockingModal(Boolean(openModal));
    };

    const scheduleMeasure = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        measure();
      });
    };

    scheduleMeasure();
    // Re-measure shortly after mount/transition for animated drawers/stations
    const t1 = setTimeout(measure, 120);
    const t2 = setTimeout(measure, 360);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleMeasure) : null;
    const primaryEl = activeTargetName
      ? document.querySelector(`[data-tutorial="${activeTargetName}"]`)
      : null;
    const secondaryEl = currentStep.secondaryTarget
      ? document.querySelector(`[data-tutorial="${currentStep.secondaryTarget}"]`)
      : null;
    if (resizeObserver) {
      if (primaryEl) resizeObserver.observe(primaryEl);
      if (secondaryEl) resizeObserver.observe(secondaryEl);
    }

    const mutationObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(scheduleMeasure)
        : null;
    if (mutationObserver) {
      mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class', 'data-tutorial'],
      });
    }

    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, true);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      clearTimeout(t1);
      clearTimeout(t2);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure, true);
    };
  }, [isActive, currentStep, activeTargetName]);

  if (!isActive || !currentStep) return null;

  // Step aside cleanly while a game modal (Index Grimoire or Bake Result) is open so it is never obscured
  if (
    hasBlockingModal &&
    (currentStep.id === 'open_index' || currentStep.id === 'bake_craft')
  ) {
    return null;
  }
  if (state.lastCookResult && currentStep.id === 'bake_craft') {
    return null;
  }

  const isCustomizeStepOpen = currentStep.id === 'cafe_customize' && state.customizeOpen;

  // Auto-position dialogue card (top vs. bottom) so it never overlaps the spotlighted target
  const targetCenterY = targetRect ? targetRect.y + targetRect.height / 2 : 0;
  const placeCardAtTop = Boolean(
    !isCustomizeStepOpen && targetRect && targetCenterY > viewport.h * 0.52
  );

  const progressPct = Math.round(((stepIndex + 1) / Math.max(1, totalSteps)) * 100);

  return createPortal(
    <div
      className="pointer-events-none fixed inset-0 z-[70]"
      aria-live="polite"
      data-tutorial-overlay="active"
    >
      {/* SVG Spotlight Cutout Overlay (pointer-events-none so clicks pass through to spotlight target & drawers) */}
      <svg
        aria-hidden
        className="pointer-events-none fixed inset-0 h-full w-full"
        width={viewport.w}
        height={viewport.h}
        viewBox={`0 0 ${viewport.w} ${viewport.h}`}
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="white" />
            {targetRect && (
              <rect
                x={targetRect.x}
                y={targetRect.y}
                width={targetRect.width}
                height={targetRect.height}
                rx={targetRect.rx}
                fill="black"
              />
            )}
            {secondaryRect && (
              <rect
                x={secondaryRect.x}
                y={secondaryRect.y}
                width={secondaryRect.width}
                height={secondaryRect.height}
                rx={secondaryRect.rx}
                fill="black"
              />
            )}
          </mask>
        </defs>

        {/* Warm espresso dim backdrop */}
        <rect
          x="0"
          y="0"
          width={viewport.w}
          height={viewport.h}
          fill="rgba(42, 32, 24, 0.44)"
          mask={`url(#${maskId})`}
        />

        {/* Honey-Gold Highlight Ring around primary target */}
        {targetRect && (
          <>
            <rect
              x={targetRect.x - 3}
              y={targetRect.y - 3}
              width={targetRect.width + 6}
              height={targetRect.height + 6}
              rx={targetRect.rx + 3}
              fill="none"
              stroke="#F5C754"
              strokeWidth="4"
              strokeOpacity="0.4"
            />
            <rect
              x={targetRect.x}
              y={targetRect.y}
              width={targetRect.width}
              height={targetRect.height}
              rx={targetRect.rx}
              fill="none"
              stroke="#F5C754"
              strokeWidth="3"
            />
          </>
        )}

        {/* Secondary soft dashed ring (e.g. Memo tracker on HUD overview) */}
        {secondaryRect && (
          <rect
            x={secondaryRect.x}
            y={secondaryRect.y}
            width={secondaryRect.width}
            height={secondaryRect.height}
            rx={secondaryRect.rx}
            fill="none"
            stroke="#F5C754"
            strokeWidth="2.5"
            strokeDasharray="6 4"
          />
        )}
      </svg>

      {/* Click-guard strips: prevent clicking un-highlighted elements during active tutorial steps */}
      {!isCustomizeStepOpen && !isWrongMode && (
        targetRect ? (
          <>
            {/* Top blocker */}
            <div
              className="pointer-events-auto fixed left-0 top-0 z-[71]"
              style={{ width: viewport.w, height: Math.max(0, targetRect.y) }}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            />
            {/* Bottom blocker */}
            <div
              className="pointer-events-auto fixed left-0 z-[71]"
              style={{
                top: targetRect.y + targetRect.height,
                width: viewport.w,
                height: Math.max(0, viewport.h - (targetRect.y + targetRect.height)),
              }}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            />
            {/* Left blocker */}
            <div
              className="pointer-events-auto fixed left-0 z-[71]"
              style={{
                top: targetRect.y,
                width: Math.max(0, targetRect.x),
                height: targetRect.height,
              }}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            />
            {/* Right blocker */}
            <div
              className="pointer-events-auto fixed z-[71]"
              style={{
                left: targetRect.x + targetRect.width,
                top: targetRect.y,
                width: Math.max(0, viewport.w - (targetRect.x + targetRect.width)),
                height: targetRect.height,
              }}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            />
          </>
        ) : (
          <div
            className="pointer-events-auto fixed inset-0 z-[71]"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          />
        )
      )}

      {/* Top-Right Floating Skip Tutorial Pill with lightweight inline confirm */}
      <div className="pointer-events-auto fixed right-4 top-4 z-[75] flex items-center gap-2">
        {!confirmSkipAll ? (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setConfirmStepId(currentStep.id)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0E3]/95 px-4 py-2 text-xs font-extrabold text-[#3E3126] shadow-[0_10px_24px_-12px_rgb(62_49_38/0.55)] ring-2 ring-[#D5B895]/80 transition hover:-translate-y-0.5 hover:bg-[#FAF6EC]"
          >
            <FastForward className="h-3.5 w-3.5 text-[#C27C1E]" />
            <span>Skip Tutorial</span>
          </button>
        ) : (
          <div className="flex animate-pop-in items-center gap-2 rounded-full bg-[#F5F0E3] py-1.5 pl-4 pr-2 text-xs font-extrabold text-[#3E3126] shadow-[0_14px_30px_-14px_rgb(62_49_38/0.6)] ring-2 ring-[#F5C754]">
            <span>Skip all?</span>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={skipTutorial}
              className="rounded-full bg-[#3A2E25] px-3 py-1 text-[11px] font-extrabold text-[#FAF6EC] transition hover:bg-[#524235] disabled:opacity-60"
            >
              {isSubmitting ? 'Saving…' : 'Yes, Skip'}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setConfirmStepId(null)}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E6DFCE] text-[#3E3126] transition hover:bg-[#DCD4C0]"
              aria-label="Cancel skip tutorial"
              title="Cancel"
            >
              <X className="h-3.5 w-3.5" strokeWidth={3} />
            </button>
          </div>
        )}
      </div>

      {/* Cozy Organic Dialogue Card (Auto-positioned top vs. bottom) */}
      <div
        className={`pointer-events-none fixed inset-x-0 z-[74] flex justify-center px-4 transition-all duration-300 ${
          placeCardAtTop ? 'top-16 sm:top-20' : 'bottom-20 sm:bottom-24'
        }`}
      >
        <div
          role="dialog"
          aria-label={`Onboarding tutorial: ${currentStep.title}`}
          className="pointer-events-auto relative w-full max-w-[640px] animate-rise-in rounded-[30px] bg-[#F5F0E3] px-6 pb-5 pt-7 text-[#3E3126] shadow-[0_20px_44px_-18px_rgb(62_49_38/0.6)] ring-2 ring-[#F5C754]/80"
        >
          {/* Speaker Nameplate Pill */}
          <div className="absolute -top-4 left-6 flex items-center gap-2 rounded-full bg-[#D5B895] py-1 pl-1.5 pr-4 shadow-sm">
            <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-[#FAF6EC]">
              <CritterAvatar size={28} />
            </span>
            <span className="font-display text-sm font-bold text-[#3E3126]">
              {currentStep.speaker || 'Chef Pip'}
            </span>
            <span className="rounded-full bg-[#F5F0E3]/80 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#5C4D3C]">
              Ch.{currentStep.chapter}/{TUTORIAL_CHAPTERS.length} · {currentStep.chapterTitle}
            </span>
          </div>

          {/* Title & Body */}
          <div className="mt-1">
            <h3 className="font-display text-lg font-bold leading-snug text-[#3E3126]">
              {currentStep.title}
            </h3>
            <p className="mt-1.5 text-sm font-semibold leading-relaxed text-[#4A3B2E]">
              {currentStep.body}
            </p>
          </div>

          {/* Progress Track */}
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#E6DFCE]">
            <div
              className="h-full rounded-full bg-[#F5C754] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Footer Controls: Progress + Skip (Current Step) + Primary CTA / Action Hint */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8C7D6B] tabular-nums">
              Step {stepIndex + 1} of {totalSteps}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {/* Muted Skip button: skips only the current step */}
              {!currentStep.isFinal && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={skipStep}
                  className="rounded-full bg-[#E6DFCE] px-3.5 py-2 text-xs font-extrabold text-[#5C4D3C] transition hover:bg-[#DCD4C0] hover:text-[#3E3126] disabled:opacity-50"
                >
                  Skip
                </button>
              )}

              {/* Primary CTA or Action Prompt */}
              {isWrongMode ? (
                <button
                  type="button"
                  onClick={goToRequiredMode}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C754] px-4 py-2 font-display text-xs font-bold text-[#3E3126] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#F2BD41]"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Take Me There</span>
                </button>
              ) : currentStep.type === 'read' || currentStep.isFinal || isCustomizeStepOpen ? (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={nextStep}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C754] px-5 py-2 font-display text-xs font-bold text-[#3E3126] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#F2BD41] disabled:opacity-60"
                >
                  {currentStep.isFinal ? (
                    <Sparkles className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5" />
                  )}
                  <span>{isSubmitting ? 'Saving…' : currentStep.ctaLabel || 'Next'}</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBE7A6] px-3.5 py-2 text-xs font-extrabold text-[#3E3126] ring-1 ring-[#F2BD41]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#C27C1E]" />
                  <span>{activeActionHint || 'Complete the highlighted action'}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
