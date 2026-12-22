import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface HarborLoadingScreenProps {
  /** 'boot' waits while Firebase initializes; 'scene' loads all harbor assets and completes 0% -> 100% before entering the main scene */
  mode?: 'boot' | 'scene';
  /** Harbor background URL displayed full-screen behind the loading bar before entering the main scene */
  backgroundUrl?: string;
  /** Real game/harbor image assets to preload and synchronize progress with */
  assetUrls?: string[];
  /** True once cloud/profile state and primary scene prerequisites are ready */
  isSceneReady?: boolean;
  /** Initial starting progress */
  initialProgress?: number;
  /** Fired right when progress hits 100% (while still 100% opaque) so the main scene can mount cleanly underneath */
  onPreReveal?: () => void;
  /** Fired when fade-out transition begins */
  onFadeStart?: () => void;
  /** Fired right when fade-out finishes so parent can unmount cleanly */
  onComplete?: () => void;
}

const getStageLabel = (pct: number, mode: 'boot' | 'scene'): string => {
  if (pct >= 100) return 'الميناء جاهز للإبحار!';
  if (mode === 'boot' || pct < 26) return 'جاري الاتصال بالسحابة وتجهيز الميناء...';
  if (pct < 58) return 'جاري تحميل مشهد البحر والمباني...';
  if (pct < 86) return 'جاري تجهيز الأسطول والسفن...';
  return 'جاري الدخول إلى المشهد الرئيسي...';
};

const preloadImage = (url: string): Promise<void> =>
  new Promise((resolve) => {
    if (!url || typeof window === 'undefined') {
      resolve();
      return;
    }
    const img = new Image();
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timeout = window.setTimeout(done, 1000);
    img.onload = () => {
      window.clearTimeout(timeout);
      done();
    };
    img.onerror = () => {
      window.clearTimeout(timeout);
      done();
    };
    img.decoding = 'async';
    img.src = url;
    if (img.complete) {
      window.clearTimeout(timeout);
      done();
    }
  });

export const HarborLoadingScreen: React.FC<HarborLoadingScreenProps> = ({
  mode = 'scene',
  backgroundUrl = '/assets/aistudio/IMG-20261215-WA0029_c4e7bd9d.webp',
  assetUrls = [],
  isSceneReady = true,
  initialProgress = 0,
  onPreReveal,
  onFadeStart,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'loading' | 'complete' | 'fading'>('loading');

  const displayRef = useRef<number>(initialProgress);
  const targetRef = useRef<number>(Math.max(initialProgress, mode === 'boot' ? 18 : 24));
  const assetsRatioRef = useRef<number>(0);
  const fontsReadyRef = useRef<boolean>(false);
  const sceneReadyRef = useRef<boolean>(isSceneReady);
  const modeRef = useRef<'boot' | 'scene'>(mode);
  const mountTimeRef = useRef<number>(performance.now());
  const completionTriggeredRef = useRef<boolean>(false);

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const captionRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const pctRef = useRef<HTMLDivElement | null>(null);

  const onPreRevealRef = useRef(onPreReveal);
  const onCompleteRef = useRef(onComplete);
  const onFadeStartRef = useRef(onFadeStart);
  onPreRevealRef.current = onPreReveal;
  onCompleteRef.current = onComplete;
  onFadeStartRef.current = onFadeStart;
  sceneReadyRef.current = isSceneReady;
  modeRef.current = mode;

  // Deduplicate real asset URLs to preload
  const uniqueAssets = useMemo(() => {
    const set = new Set<string>();
    if (backgroundUrl) set.add(backgroundUrl);
    for (const u of assetUrls) {
      if (u && typeof u === 'string') set.add(u);
    }
    return Array.from(set);
  }, [backgroundUrl, assetUrls]);

  // Preload actual harbor assets & fonts in parallel and sync progress ratio
  useEffect(() => {
    let cancelled = false;

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) fontsReadyRef.current = true;
      });
    } else {
      fontsReadyRef.current = true;
    }

    if (uniqueAssets.length === 0) {
      assetsRatioRef.current = 1;
      return;
    }

    let loadedCount = 0;
    const total = uniqueAssets.length;

    uniqueAssets.forEach((url) => {
      preloadImage(url).then(() => {
        if (cancelled) return;
        loadedCount += 1;
        assetsRatioRef.current = Math.min(1, loadedCount / total);
      });
    });

    // Safety ceiling so no slow/blocked external asset ever stalls loading
    const safetyTimer = window.setTimeout(() => {
      if (!cancelled) {
        assetsRatioRef.current = 1;
        fontsReadyRef.current = true;
      }
    }, 1500);

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
    };
  }, [uniqueAssets]);

  // Smooth requestAnimationFrame interpolation loop writing directly to DOM refs (0 React re-renders per frame)
  useEffect(() => {
    let rafId = 0;
    let holdTimer: number | null = null;
    let fadeTimer: number | null = null;
    let lastTime = performance.now();
    let lastCaption = '';
    let lastRoundedPct = -1;

    const MIN_SCENE_SWEEP_MS = 1400;
    const MAX_FORCE_COMPLETE_MS = 4800;

    const applyVisuals = (pctValue: number) => {
      const clampedFill = Math.min(100, Math.max(0, pctValue));
      const roundedPct = Math.min(100, Math.max(0, Math.round(clampedFill)));

      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${clampedFill / 100})`;
      }
      if (tipRef.current) {
        tipRef.current.style.opacity = clampedFill > 2 && clampedFill < 100 ? '1' : '0';
        tipRef.current.style.left = `${clampedFill}%`;
      }
      if (roundedPct !== lastRoundedPct) {
        lastRoundedPct = roundedPct;
        if (pctRef.current) {
          pctRef.current.textContent = `${roundedPct}%`;
        }
        if (overlayRef.current) {
          overlayRef.current.setAttribute('aria-valuenow', String(roundedPct));
        }
      }
      const nextCaption = getStageLabel(roundedPct, modeRef.current);
      if (nextCaption !== lastCaption) {
        lastCaption = nextCaption;
        if (captionRef.current) {
          captionRef.current.textContent = nextCaption;
        }
      }
    };

    applyVisuals(displayRef.current);

    const tick = (now: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      const elapsed = now - mountTimeRef.current;

      if (modeRef.current === 'boot') {
        const canBootFinish = sceneReadyRef.current || elapsed >= MAX_FORCE_COMPLETE_MS;
        if (canBootFinish) {
          targetRef.current = 100;
        } else {
          const bootCurve = 82 * (1 - Math.exp(-elapsed / 1800));
          const assetBonus = assetsRatioRef.current * 10;
          targetRef.current = Math.max(targetRef.current, Math.min(88, bootCurve + assetBonus));
        }
      } else {
        const timeGate = Math.min(1, elapsed / MIN_SCENE_SWEEP_MS);
        const rawRealProgress =
          assetsRatioRef.current * 64 +
          (fontsReadyRef.current ? 12 : 0) +
          (sceneReadyRef.current ? 24 : 0);

        const canFinish =
          (assetsRatioRef.current >= 0.99 && sceneReadyRef.current && elapsed >= MIN_SCENE_SWEEP_MS) ||
          elapsed >= MAX_FORCE_COMPLETE_MS;

        if (canFinish) {
          targetRef.current = 100;
        } else {
          const pacedTarget = Math.min(96, Math.max(timeGate * 86, rawRealProgress * (0.45 + 0.55 * timeGate)));
          targetRef.current = Math.max(targetRef.current, pacedTarget);
        }
      }

      const diff = targetRef.current - displayRef.current;
      const speed = targetRef.current >= 100 ? 8.0 : 3.2;
      const factor = 1 - Math.exp(-dt * speed);
      displayRef.current += diff * factor;

      if (targetRef.current >= 100 && displayRef.current >= 98.8) {
        displayRef.current = 100;
        applyVisuals(100);

        if (!completionTriggeredRef.current) {
          completionTriggeredRef.current = true;
          setPhase('complete');
          onPreRevealRef.current?.();

          holdTimer = window.setTimeout(() => {
            setPhase('fading');
            onFadeStartRef.current?.();

            fadeTimer = window.setTimeout(() => {
              onCompleteRef.current?.();
            }, 260);
          }, 80);
        }
        return;
      }

      applyVisuals(displayRef.current);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (holdTimer !== null) window.clearTimeout(holdTimer);
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
    };
  }, []);

  const initialRoundedPct = Math.min(100, Math.max(0, Math.round(initialProgress)));
  const initialStageLabel = getStageLabel(initialRoundedPct, mode);

  return (
    <div
      ref={overlayRef}
      className={`harbor-loading-overlay ${phase === 'fading' ? 'is-fading' : ''}`}
      role="progressbar"
      aria-label="تحميل اللعبة"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={initialRoundedPct}
    >
      {/* Full-screen opaque game background artwork shown BEFORE entering the main scene */}
      <div
        aria-hidden="true"
        className="harbor-loading-boot-bg"
        style={{ backgroundImage: `url('${backgroundUrl}')` }}
      />

      {/* Subtle bottom-only scrim so the game artwork above stays crisp while the loading bar pops */}
      <div aria-hidden="true" className="harbor-loading-bottom-scrim" />

      {/* Bottom Horizontal Wooden & Gold Loading Bar Zone */}
      <div className="harbor-loading-dock">
        <div ref={captionRef} className="harbor-loading-caption">{initialStageLabel}</div>

        {/* Locked to LTR so the Captain / Nautical Gear circular badge stays on the LEFT end */}
        <div className="harbor-loading-bar-wrap" dir="ltr">
          {/* Outer Dark Carved Wooden Frame with Subtle Gold Metallic Bevel */}
          <div className="harbor-wood-frame">
            {/* Corner decorative brass rivets */}
            <span aria-hidden="true" className="harbor-rivet harbor-rivet-tr" />
            <span aria-hidden="true" className="harbor-rivet harbor-rivet-br" />
            <span aria-hidden="true" className="harbor-rivet harbor-rivet-tl" />
            <span aria-hidden="true" className="harbor-rivet harbor-rivet-bl" />

            {/* Recessed Inner Track */}
            <div className="harbor-track-groove">
              {/* Smooth Glossy Golden-Orange Progress Fill */}
              <div
                ref={fillRef}
                className={`harbor-progress-fill ${phase === 'complete' ? 'is-complete' : ''}`}
                style={{
                  transform: `scaleX(${Math.min(100, Math.max(0, initialProgress)) / 100})`,
                }}
              >
                <div className="harbor-progress-specular" />
                <div className="harbor-progress-shimmer" />
              </div>

              {/* Leading-edge warm golden spark glow */}
              <div
                ref={tipRef}
                aria-hidden="true"
                className="harbor-progress-tip-glow"
                style={{ left: `${initialProgress}%`, opacity: initialProgress > 2 && initialProgress < 100 ? 1 : 0 }}
              />

              {/* Crisp Percentage Counter (0% - 100%) Centered Clearly Inside the Bar */}
              <div ref={pctRef} className="harbor-progress-percent" aria-live="polite">
                {initialRoundedPct}%
              </div>
            </div>
          </div>

          {/* Left Circular Captain / Nautical Gear Medallion Badge */}
          <div className="harbor-captain-emblem" aria-hidden="true">
            <svg viewBox="0 0 120 120" className="harbor-emblem-svg">
              <defs>
                <linearGradient id="helmGoldRing" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff3b0" />
                  <stop offset="28%" stopColor="#eab308" />
                  <stop offset="65%" stopColor="#a16207" />
                  <stop offset="100%" stopColor="#fde047" />
                </linearGradient>
                <linearGradient id="helmBronzeDark" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#5c3614" />
                  <stop offset="50%" stopColor="#3b200a" />
                  <stop offset="100%" stopColor="#1e0e04" />
                </linearGradient>
                <radialGradient id="emblemNavyCore" cx="50%" cy="38%" r="60%">
                  <stop offset="0%" stopColor="#1e3a5f" />
                  <stop offset="58%" stopColor="#0f2138" />
                  <stop offset="100%" stopColor="#060d18" />
                </radialGradient>
                <linearGradient id="captainGold" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fef9c3" />
                  <stop offset="45%" stopColor="#facc15" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
                <linearGradient id="emblemGlassSheen" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
                  <stop offset="55%" stopColor="rgba(255,255,255,0.06)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </linearGradient>
              </defs>

              {/* Rotating Nautical Helm / Maritime Gear Rim */}
              <g className={`harbor-helm-wheel ${phase === 'loading' ? 'is-spinning' : ''}`}>
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <g key={deg} transform={`rotate(${deg} 60 60)`}>
                    {/* Carved nautical gear spoke & knob handle */}
                    <rect
                      x="55.5"
                      y="4"
                      width="9"
                      height="17"
                      rx="3.5"
                      fill="url(#helmGoldRing)"
                      stroke="#451a03"
                      strokeWidth="1.4"
                    />
                    <circle
                      cx="60"
                      cy="6.5"
                      r="4.2"
                      fill="#fef08a"
                      stroke="#713f12"
                      strokeWidth="1.2"
                    />
                  </g>
                ))}
                {/* Outer gear ring */}
                <circle
                  cx="60"
                  cy="60"
                  r="46.5"
                  fill="none"
                  stroke="url(#helmGoldRing)"
                  strokeWidth="7.5"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="49.8"
                  fill="none"
                  stroke="#3b1d08"
                  strokeWidth="1.5"
                />
              </g>

              {/* Inner Wooden / Bronze Bezel Ring */}
              <circle
                cx="60"
                cy="60"
                r="42.5"
                fill="url(#helmBronzeDark)"
                stroke="url(#helmGoldRing)"
                strokeWidth="3.2"
              />

              {/* Deep Maritime Navy Medallion Core */}
              <circle
                cx="60"
                cy="60"
                r="36"
                fill="url(#emblemNavyCore)"
                stroke="#f59e0b"
                strokeWidth="1.6"
                strokeOpacity="0.85"
              />

              {/* Subtle Compass Ticks Inside Rim */}
              <g stroke="#fde68a" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round">
                <line x1="60" y1="27" x2="60" y2="31" />
                <line x1="60" y1="89" x2="60" y2="93" />
                <line x1="27" y1="60" x2="31" y2="60" />
                <line x1="89" y1="60" x2="93" y2="60" />
              </g>

              {/* Iconic Captain's Naval Hat & Golden Anchor Emblem */}
              <g transform="translate(0, 1)">
                {/* Anchor Shank & Curved Flukes */}
                <path
                  d="M60 56 L60 83 M51 64 L69 64 M43 72 C45 81 52 85 60 85 C68 85 75 81 77 72"
                  fill="none"
                  stroke="url(#captainGold)"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polygon points="41,70 46.5,73 42.5,76.5" fill="#fde047" />
                <polygon points="79,70 73.5,73 77.5,76.5" fill="#fde047" />

                {/* Captain's Tricorne / Naval Commander Hat */}
                <path
                  d="M36 53 C39 41 48 35 60 35 C72 35 81 41 84 53 C76 56 68 57.5 60 57.5 C52 57.5 44 56 36 53 Z"
                  fill="#1c1108"
                  stroke="url(#captainGold)"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                {/* Gold Hat Trim Band */}
                <path
                  d="M40 52 C47 54.5 53 55.2 60 55.2 C67 55.2 73 54.5 80 52"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                {/* Central Golden Naval Star Crest on Captain's Hat */}
                <polygon
                  points="60,39.5 62.2,44.4 67.5,44.9 63.5,48.3 64.7,53.3 60,50.5 55.3,53.3 56.5,48.3 52.5,44.9 57.8,44.4"
                  fill="#fef08a"
                  stroke="#92400e"
                  strokeWidth="0.9"
                />
              </g>

              {/* Top Glossy Specular Arc */}
              <ellipse cx="60" cy="39" rx="26" ry="13" fill="url(#emblemGlassSheen)" />
            </svg>
          </div>
        </div>
      </div>

      <style>{`
        .harbor-loading-overlay {
          position: fixed;
          inset: 0;
          z-index: 95000;
          background-color: #060a12;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          align-items: center;
          pointer-events: auto;
          opacity: 1;
          transform: translateZ(0);
          transition: opacity 250ms cubic-bezier(0.22, 1, 0.36, 1);
          font-family: "Cairo", system-ui, sans-serif;
          user-select: none;
          -webkit-user-select: none;
        }

        .harbor-loading-overlay.is-fading {
          opacity: 0;
          pointer-events: none;
        }

        .harbor-loading-overlay.is-fading .harbor-loading-dock {
          transform: translate3d(0, 18px, 0) scale(0.985);
        }

        .harbor-loading-boot-bg {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-position: center center;
          background-repeat: no-repeat;
          z-index: 0;
        }

        .harbor-loading-bottom-scrim {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: min(36vh, 360px);
          background: linear-gradient(
            180deg,
            rgba(7, 4, 2, 0) 0%,
            rgba(9, 5, 3, 0.42) 38%,
            rgba(9, 5, 3, 0.82) 76%,
            rgba(6, 3, 2, 0.94) 100%
          );
          pointer-events: none;
          z-index: 1;
        }

        .harbor-loading-dock {
          position: relative;
          z-index: 2;
          width: min(88vw, 840px);
          padding: 0 18px clamp(32px, 4.8vh, 66px);
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: clamp(10px, 1.4vh, 16px);
          transform: translate3d(0, 0, 0);
          transition: transform 250ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .harbor-loading-caption {
          color: #fef3c7;
          font-size: clamp(22px, 2.3vh, 28px);
          font-weight: 800;
          letter-spacing: 0.01em;
          text-align: center;
          line-height: 1.25;
          text-shadow:
            0 2px 6px rgba(0, 0, 0, 0.95),
            0 0 14px rgba(180, 83, 9, 0.45);
          direction: rtl;
          white-space: nowrap;
        }

        .harbor-loading-bar-wrap {
          position: relative;
          width: 100%;
          display: flex;
          align-items: center;
          padding-left: clamp(36px, 4.2vw, 48px);
          box-sizing: border-box;
        }

        /* Dark Brown Carved Wooden Frame with Subtle Gold / Brass Metallic Bevel */
        .harbor-wood-frame {
          position: relative;
          width: 100%;
          height: clamp(58px, 6.2vh, 76px);
          padding: clamp(7px, 0.85vh, 10px);
          padding-left: clamp(46px, 5vw, 62px);
          box-sizing: border-box;
          border-radius: 999px;
          background:
            repeating-linear-gradient(
              92deg,
              rgba(255, 224, 178, 0.04) 0px,
              rgba(255, 224, 178, 0.04) 2px,
              transparent 2px,
              transparent 16px
            ),
            linear-gradient(
              180deg,
              #4f2b13 0%,
              #381d0c 26%,
              #261307 62%,
              #3c1f0d 100%
            );
          border: 3px solid #c9963b;
          box-shadow:
            0 12px 28px rgba(0, 0, 0, 0.82),
            0 0 0 2px #261206,
            0 0 18px rgba(217, 154, 43, 0.25),
            inset 0 2px 2px rgba(254, 240, 138, 0.36),
            inset 0 -3px 6px rgba(12, 5, 2, 0.88);
          display: flex;
          align-items: center;
        }

        .harbor-rivet {
          position: absolute;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 35%, #fef08a 0%, #ca8a04 55%, #5c3409 100%);
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
          pointer-events: none;
          z-index: 4;
        }
        .harbor-rivet-tr { top: 6px; right: 20px; }
        .harbor-rivet-br { bottom: 6px; right: 20px; }
        .harbor-rivet-tl { top: 6px; left: 54px; }
        .harbor-rivet-bl { bottom: 6px; left: 54px; }

        .harbor-track-groove {
          position: relative;
          width: 100%;
          height: 100%;
          border-radius: 999px;
          overflow: hidden;
          background: linear-gradient(180deg, #100703 0%, #1d0e06 55%, #120804 100%);
          border: 1.5px solid rgba(217, 161, 62, 0.35);
          box-shadow:
            inset 0 5px 12px rgba(0, 0, 0, 0.94),
            inset 0 -2px 5px rgba(251, 191, 36, 0.14);
        }

        /* Glossy Golden-Orange Progress Fill */
        .harbor-progress-fill {
          position: absolute;
          inset: 0;
          transform-origin: left center;
          will-change: transform;
          border-radius: 999px;
          overflow: hidden;
          background: linear-gradient(
            90deg,
            #9a3412 0%,
            #d97706 24%,
            #f59e0b 58%,
            #fbbf24 84%,
            #fef08a 100%
          );
          box-shadow:
            inset 0 -4px 8px rgba(124, 45, 18, 0.65),
            inset 0 3px 6px rgba(255, 251, 214, 0.65);
        }

        .harbor-progress-fill.is-complete {
          filter: brightness(1.12);
          transition: filter 220ms ease;
        }

        .harbor-progress-specular {
          position: absolute;
          left: 0;
          right: 0;
          top: 2px;
          height: 44%;
          border-radius: 999px;
          background: linear-gradient(
            180deg,
            rgba(255, 255, 255, 0.46) 0%,
            rgba(255, 245, 200, 0.14) 70%,
            rgba(255, 255, 255, 0) 100%
          );
          pointer-events: none;
        }

        .harbor-progress-shimmer {
          position: absolute;
          top: 0;
          bottom: 0;
          left: -45%;
          width: 42%;
          background: linear-gradient(
            105deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(255, 251, 235, 0.14) 32%,
            rgba(255, 255, 255, 0.56) 50%,
            rgba(255, 251, 235, 0.14) 68%,
            rgba(255, 255, 255, 0) 100%
          );
          animation: harborShimmerSweep 1.65s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          pointer-events: none;
          will-change: transform;
        }

        .harbor-progress-tip-glow {
          position: absolute;
          top: 50%;
          width: 24px;
          height: 140%;
          transform: translate(-50%, -50%);
          background: radial-gradient(
            circle,
            rgba(255, 252, 224, 0.92) 0%,
            rgba(251, 191, 36, 0.55) 42%,
            rgba(234, 88, 12, 0) 75%
          );
          pointer-events: none;
          mix-blend-mode: screen;
        }

        .harbor-progress-percent {
          position: absolute;
          inset: 0;
          z-index: 5;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: clamp(26px, 3vh, 36px);
          font-weight: 900;
          font-variant-numeric: tabular-nums;
          letter-spacing: 0.02em;
          color: #fffdf5;
          text-shadow:
            0 2px 0 rgba(36, 15, 4, 0.96),
            0 -1px 0 rgba(36, 15, 4, 0.85),
            1.5px 0 0 rgba(36, 15, 4, 0.9),
            -1.5px 0 0 rgba(36, 15, 4, 0.9),
            0 3px 10px rgba(0, 0, 0, 0.95);
          pointer-events: none;
        }

        /* Circular Captain / Nautical Gear Badge Overlapping Left End */
        .harbor-captain-emblem {
          position: absolute;
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          width: clamp(96px, 10.2vh, 124px);
          height: clamp(96px, 10.2vh, 124px);
          z-index: 6;
          filter:
            drop-shadow(0 8px 16px rgba(0, 0, 0, 0.85))
            drop-shadow(0 0 14px rgba(245, 158, 11, 0.34));
          pointer-events: none;
        }

        .harbor-emblem-svg {
          width: 100%;
          height: 100%;
          display: block;
          overflow: visible;
        }

        .harbor-helm-wheel {
          transform-origin: 60px 60px;
        }

        .harbor-helm-wheel.is-spinning {
          animation: harborHelmRotate 14s linear infinite;
        }

        @keyframes harborShimmerSweep {
          0% { transform: translateX(0%); }
          100% { transform: translateX(460%); }
        }

        @keyframes harborHelmRotate {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        /* Compact Landscape Mobile Adaptation */
        @media (orientation: landscape) and (max-height: 760px) {
          .harbor-loading-dock {
            width: min(74vw, 720px);
            padding-bottom: clamp(16px, 3.6vh, 30px);
            gap: 8px;
          }
          .harbor-loading-caption {
            font-size: clamp(18px, 3vh, 23px);
          }
          .harbor-wood-frame {
            height: clamp(48px, 8.6vh, 60px);
            padding-left: 44px;
          }
          .harbor-captain-emblem {
            width: clamp(78px, 13.5vh, 96px);
            height: clamp(78px, 13.5vh, 96px);
          }
          .harbor-progress-percent {
            font-size: clamp(22px, 3.8vh, 28px);
          }
        }

        /* Respect Reduced Motion Preferences */
        @media (prefers-reduced-motion: reduce) {
          .harbor-progress-shimmer,
          .harbor-helm-wheel.is-spinning {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
};

export default React.memo(HarborLoadingScreen);
