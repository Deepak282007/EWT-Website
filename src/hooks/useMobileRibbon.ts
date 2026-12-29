import { useEffect, type MutableRefObject, type RefObject } from 'react';

export interface Ribbon3DOptions {
  /** Selector for each card slot inside the scrollable rail. */
  itemSelector: string;
  /** Optional selector inside each card slot for horizontal parallax drift (e.g. hollow outline code). */
  parallaxSelector?: string;
  /** Horizontal parallax multiplier in pixels. */
  parallaxPx?: number;
  /** Parabolic vertical dip in pixels at viewport edges. */
  arcY?: number;
  /** Z-depth pushback in pixels at viewport edges (negative recedes away). */
  depthZ?: number;
  /** Y-axis rotation in degrees at viewport edges. */
  tiltY?: number;
  /** Z-axis tilt in degrees at viewport edges. */
  tiltZ?: number;
  /** Extra scale boost for the centered card. */
  centerScale?: number;
  /** Apply only below this viewport width (e.g. 1024 for mobile/tablet rails). Pass Infinity for all sizes. */
  maxWidth?: number;
  /** Optional dependency toggle for conditionally mounted rails (e.g. !isDesktop). */
  enabled?: boolean;
  /** Gently auto-scroll horizontally on mobile/tablet until user interacts (default true). */
  autoScroll?: boolean;
  /** Auto-scroll speed in CSS px/sec (default 28). */
  autoScrollSpeed?: number;
  /** Pause duration in ms when reaching either end before reversing (default 1400ms). */
  pauseAtEdgeMs?: number;
  /** Idle wait in ms after user interaction before gently resuming (default 3200ms). */
  resumeIdleMs?: number;
  /** Optional ref populated with an imperative pause(ms?) callback for external pill/arrow controls. */
  pauseRef?: MutableRefObject<((durationMs?: number) => void) | null>;
}

export interface MobileAutoScrollOptions {
  /** Apply only below this viewport width (default 1024px so desktop is untouched). */
  maxWidth?: number;
  /** Glide speed in CSS px/sec (default 30). */
  speedPxPerSec?: number;
  /** Pause duration in ms when reaching either end before reversing (default 1400ms). */
  pauseAtEdgeMs?: number;
  /** Idle wait in ms after user touch/pointer/wheel before gently resuming (default 3200ms). */
  resumeIdleMs?: number;
  /** Toggle on/off externally (e.g. while a lightbox modal is open). */
  enabled?: boolean;
  /** Optional ref populated with an imperative pause(ms?) callback for external pill/arrow controls. */
  pauseRef?: MutableRefObject<((durationMs?: number) => void) | null>;
}

/**
 * Gently auto-scrolls a horizontal mobile rail while it is visible on screen.
 * Immediately yields on touch, pointer, wheel, focus, or external pill/arrow controls;
 * respects user momentum scrolling and resumes smoothly after idle.
 * Never runs on desktop (>= maxWidth) or under prefers-reduced-motion.
 */
export function useMobileAutoScroll(
  railRef: RefObject<HTMLElement | null>,
  opts: MobileAutoScrollOptions = {},
): void {
  const {
    maxWidth = 1024,
    speedPxPerSec = 38,
    pauseAtEdgeMs = 950,
    resumeIdleMs = 2200,
    enabled = true,
    pauseRef,
  } = opts;

  useEffect(() => {
    if (!enabled) return;
    const rail = railRef.current;
    if (!rail) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    let inView = typeof IntersectionObserver === 'undefined';
    let userPausedUntil = 0;
    let edgePausedUntil = 0;
    let isHorizDragging = false;
    let direction = 1;
    let lastTime = 0;
    let virtualLeft = rail.scrollLeft;
    let lastProgrammaticLeft = rail.scrollLeft;
    let lastWrittenInt = Math.round(rail.scrollLeft);
    let lastWriteAt = 0;
    let stuckFrames = 0;
    let snapDisabled = false;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchActive = false;

    const restoreSnap = () => {
      if (snapDisabled) {
        rail.style.scrollSnapType = '';
        snapDisabled = false;
      }
    };

    const disableSnap = () => {
      if (!snapDisabled) {
        rail.style.scrollSnapType = 'none';
        snapDisabled = true;
      }
    };

    const pauseFor = (durationMs = resumeIdleMs, shouldRestoreSnap = false) => {
      userPausedUntil = Math.max(userPausedUntil, performance.now() + durationMs);
      virtualLeft = rail.scrollLeft;
      lastProgrammaticLeft = rail.scrollLeft;
      lastWrittenInt = Math.round(rail.scrollLeft);
      stuckFrames = 0;
      if (shouldRestoreSnap) restoreSnap();
    };

    if (pauseRef) {
      pauseRef.current = (durationMs?: number) => {
        pauseFor(durationMs ?? resumeIdleMs, true);
      };
    }

    const step = (now: number) => {
      raf = 0;
      if (!inView || document.hidden || window.innerWidth >= maxWidth) {
        restoreSnap();
        return;
      }
      if (isHorizDragging || now < userPausedUntil || now < edgePausedUntil) {
        lastTime = now;
        virtualLeft = rail.scrollLeft;
        lastWrittenInt = Math.round(rail.scrollLeft);
        raf = requestAnimationFrame(step);
        return;
      }
      const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
      if (maxScroll <= 12) {
        restoreSnap();
        raf = requestAnimationFrame(step);
        return;
      }
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
      lastTime = now;
      if (dt > 0) {
        disableSnap();
        virtualLeft += direction * speedPxPerSec * dt;

        if (virtualLeft >= maxScroll) {
          virtualLeft = maxScroll;
          direction = -1;
          edgePausedUntil = now + pauseAtEdgeMs;
          stuckFrames = 0;
        } else if (virtualLeft <= 0) {
          virtualLeft = 0;
          direction = 1;
          edgePausedUntil = now + pauseAtEdgeMs;
          stuckFrames = 0;
        }

        const nextInt = Math.round(virtualLeft);
        if (nextInt !== lastWrittenInt) {
          const prevActual = rail.scrollLeft;
          lastWriteAt = now;
          rail.scrollLeft = nextInt;
          const actual = rail.scrollLeft;
          lastWrittenInt = nextInt;
          lastProgrammaticLeft = actual;

          // Edge-clamping guard for mobile Chrome fractional DPR (1-2px short of maxScroll)
          if (Math.abs(actual - prevActual) < 0.25) {
            stuckFrames += 1;
            if (stuckFrames >= 12) {
              if (actual > maxScroll * 0.65) {
                direction = -1;
                virtualLeft = actual;
                edgePausedUntil = now + pauseAtEdgeMs;
              } else if (actual < maxScroll * 0.35) {
                direction = 1;
                virtualLeft = actual;
                edgePausedUntil = now + pauseAtEdgeMs;
              }
              stuckFrames = 0;
            }
          } else {
            stuckFrames = 0;
          }
        }
      }
      raf = requestAnimationFrame(step);
    };

    const startLoop = () => {
      if (!raf && inView && !document.hidden && window.innerWidth < maxWidth) {
        virtualLeft = rail.scrollLeft;
        lastProgrammaticLeft = rail.scrollLeft;
        lastWrittenInt = Math.round(rail.scrollLeft);
        lastTime = performance.now();
        raf = requestAnimationFrame(step);
      }
    };
    const stopLoop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      restoreSnap();
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              inView = Boolean(entry?.isIntersecting);
              if (inView) startLoop();
              else stopLoop();
            },
            { threshold: 0.08 },
          )
        : null;
    io?.observe(rail);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    const onResize = () => {
      if (window.innerWidth >= maxWidth) stopLoop();
      else startLoop();
    };

    // Only pause on actual horizontal swipes — vertical page scrolling must NEVER freeze rails!
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      touchActive = true;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!touchActive) return;
      const t = e.touches[0];
      if (!t) return;
      const dx = Math.abs(t.clientX - touchStartX);
      const dy = Math.abs(t.clientY - touchStartY);
      if (dx > 8 && dx > dy * 1.15) {
        isHorizDragging = true;
        pauseFor(resumeIdleMs, false);
      }
    };
    const onTouchEnd = () => {
      touchActive = false;
      if (isHorizDragging) {
        isHorizDragging = false;
        pauseFor(resumeIdleMs, true);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      isHorizDragging = true;
      pauseFor(resumeIdleMs, false);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      isHorizDragging = false;
      pauseFor(resumeIdleMs, true);
    };
    const onWheelOrFocus = () => {
      pauseFor(resumeIdleMs, true);
    };
    const onScrollSync = () => {
      const now = performance.now();
      const driftedFromAuto = Math.abs(rail.scrollLeft - lastProgrammaticLeft) > 3;
      const isUserScroll = isHorizDragging || (now - lastWriteAt > 120 && driftedFromAuto);
      if (isUserScroll) {
        virtualLeft = rail.scrollLeft;
        lastProgrammaticLeft = rail.scrollLeft;
        lastWrittenInt = Math.round(rail.scrollLeft);
        if (isHorizDragging || driftedFromAuto) {
          userPausedUntil = now + resumeIdleMs;
        }
      }
    };

    rail.addEventListener('touchstart', onTouchStart, { passive: true });
    rail.addEventListener('touchmove', onTouchMove, { passive: true });
    rail.addEventListener('touchend', onTouchEnd, { passive: true });
    rail.addEventListener('touchcancel', onTouchEnd, { passive: true });
    rail.addEventListener('pointerdown', onPointerDown, { passive: true });
    rail.addEventListener('pointerup', onPointerUp, { passive: true });
    rail.addEventListener('pointercancel', onPointerUp, { passive: true });
    rail.addEventListener('wheel', onWheelOrFocus, { passive: true });
    rail.addEventListener('focusin', onWheelOrFocus);
    rail.addEventListener('scroll', onScrollSync, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize, { passive: true });

    startLoop();

    return () => {
      stopLoop();
      io?.disconnect();
      if (pauseRef) pauseRef.current = null;
      rail.removeEventListener('touchstart', onTouchStart);
      rail.removeEventListener('touchmove', onTouchMove);
      rail.removeEventListener('touchend', onTouchEnd);
      rail.removeEventListener('touchcancel', onTouchEnd);
      rail.removeEventListener('pointerdown', onPointerDown);
      rail.removeEventListener('pointerup', onPointerUp);
      rail.removeEventListener('pointercancel', onPointerUp);
      rail.removeEventListener('wheel', onWheelOrFocus);
      rail.removeEventListener('focusin', onWheelOrFocus);
      rail.removeEventListener('scroll', onScrollSync);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
    };
  }, [railRef, maxWidth, speedPxPerSec, pauseAtEdgeMs, resumeIdleMs, enabled, pauseRef]);
}

/**
 * Attaches smooth GPU-composited 3D perspective carousel physics (arc Y, depth Z,
 * rotateY/rotateZ, center focus lift, optional inner parallax) to any horizontal snap rail,
 * plus gentle touch-yielding auto-scroll on mobile/tablet.
 * Respects prefers-reduced-motion and cleans up all transforms on unmount/resize.
 */
export function useMobileRibbon3D(
  railRef: RefObject<HTMLElement | null>,
  opts: Ribbon3DOptions,
): void {
  const {
    itemSelector,
    parallaxSelector,
    parallaxPx = 22,
    arcY = 18,
    depthZ = 28,
    tiltY = 11,
    tiltZ = 3.2,
    centerScale = 0.035,
    maxWidth = 1024,
    enabled = true,
    autoScroll = true,
    autoScrollSpeed = 28,
    pauseAtEdgeMs = 1400,
    resumeIdleMs = 3200,
    pauseRef,
  } = opts;

  useMobileAutoScroll(railRef, {
    maxWidth,
    speedPxPerSec: autoScrollSpeed,
    pauseAtEdgeMs,
    resumeIdleMs,
    enabled: enabled && autoScroll,
    pauseRef,
  });

  useEffect(() => {
    if (!enabled) return;
    const rail = railRef.current;
    if (!rail) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const items = Array.from(rail.querySelectorAll<HTMLElement>(itemSelector));
    if (items.length === 0) return;
    const parallaxNodes = parallaxSelector
      ? items.map((el) => el.querySelector<HTMLElement>(parallaxSelector))
      : [];

    let raf = 0;
    let active = false;
    let inView = typeof IntersectionObserver === 'undefined';

    const clearAll = () => {
      for (let i = 0; i < items.length; i += 1) {
        items[i].style.transform = '';
        const inner = parallaxNodes[i];
        if (inner) inner.style.transform = '';
      }
    };

    const render = () => {
      raf = 0;
      if (window.innerWidth >= maxWidth) {
        if (active) {
          clearAll();
          active = false;
        }
        return;
      }
      if (!inView) return;
      active = true;
      const vw = Math.max(320, window.innerWidth);
      const half = vw / 2;

      for (let i = 0; i < items.length; i += 1) {
        const el = items[i];
        const r = el.getBoundingClientRect();
        // Skip cards far off-screen to keep 120fps headroom on budget phones
        if (r.right < -vw || r.left > vw * 2) continue;
        const center = r.left + r.width / 2;
        const norm = Math.max(-1.4, Math.min(1.4, (center - half) / half));
        const abs = Math.abs(norm);

        const y = arcY * abs * abs;
        const z = -depthZ * Math.min(1.2, abs * abs) + depthZ * 0.35;
        const ry = -norm * tiltY;
        const rz = norm * tiltZ;
        const scale = 1 + centerScale * Math.max(0, 1 - abs * 1.15);

        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

        const inner = parallaxNodes[i];
        if (inner) {
          inner.style.transform = `translate3d(${(norm * -parallaxPx).toFixed(2)}px, 0, 0)`;
        }
      }
    };

    const schedule = () => {
      if (!raf && inView) raf = requestAnimationFrame(render);
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              inView = Boolean(entry?.isIntersecting);
              if (inView) schedule();
            },
            { rootMargin: '150px 0px' },
          )
        : null;
    io?.observe(rail);

    // Initial pass + listeners for both horizontal flick and vertical scroll
    render();
    rail.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      io?.disconnect();
      if (raf) cancelAnimationFrame(raf);
      rail.removeEventListener('scroll', schedule);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      clearAll();
    };
  }, [railRef, itemSelector, parallaxSelector, parallaxPx, arcY, depthZ, tiltY, tiltZ, centerScale, maxWidth, enabled]);
}
