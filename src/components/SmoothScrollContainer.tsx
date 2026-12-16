import { useEffect, useRef, useState, type ReactNode } from "react";
import Lenis from "lenis";
import type { ScrollFeel } from "../lib/appearance";

interface SmoothScrollContainerProps {
  scrollFeel: ScrollFeel;
  showProgressBar: boolean;
  scrollKey: string;
  children: ReactNode;
}

export function SmoothScrollContainer({
  scrollFeel,
  showProgressBar,
  scrollKey,
  children,
}: SmoothScrollContainerProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const elasticRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const content = contentRef.current;
    const elastic = elasticRef.current;
    if (!wrapper || !content || !elastic) return;

    const updateNativeProgress = () => {
      const max = wrapper.scrollHeight - wrapper.clientHeight;
      setProgress(max > 20 ? Math.min(1, Math.max(0, wrapper.scrollTop / max)) : 0);
    };

    // Velvety, critically-damped elastic overscroll (no harsh jump, no jitter oscillation)
    let impulse = 0;
    let currentY = 0;
    let lastWheelAt = 0;
    let lastFrameTime = performance.now();

    const maxStretch = scrollFeel === "ultra" ? 54 : 38;

    const onWheel = (e: WheelEvent) => {
      if (scrollFeel === "native") return;
      if (e.ctrlKey || e.metaKey) return; // Never fight Ctrl+Wheel zoom

      const maxScroll = Math.max(0, wrapper.scrollHeight - wrapper.clientHeight);
      const atTop = wrapper.scrollTop <= 1.5;
      const atBottom = wrapper.scrollTop >= maxScroll - 1.5;

      if ((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0)) {
        // Clamp per-tick wheel delta so high-DPI mice and trackpads feel equally gentle
        const clampedDelta = Math.max(-72, Math.min(72, e.deltaY));
        impulse -= clampedDelta * 0.34;
        impulse = Math.max(-340, Math.min(340, impulse));
        lastWheelAt = performance.now();
      } else if (Math.abs(impulse) > 0.2) {
        // Scrolling back inside content releases overscroll immediately and smoothly
        impulse *= 0.35;
      }
    };

    wrapper.addEventListener("wheel", onWheel, { passive: true });

    let lenis: Lenis | null = null;
    if (scrollFeel === "native") {
      wrapper.addEventListener("scroll", updateNativeProgress, { passive: true });
      updateNativeProgress();
    } else {
      lenis = new Lenis({
        wrapper,
        content,
        lerp: scrollFeel === "ultra" ? 0.068 : 0.095,
        duration: scrollFeel === "ultra" ? 1.25 : 0.95,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: scrollFeel === "ultra" ? 0.98 : 0.9,
        touchMultiplier: 1.4,
        autoResize: true,
      });
      lenisRef.current = lenis;
      lenis.on("scroll", (e: Lenis) => {
        setProgress(e.limit > 20 ? Math.min(1, Math.max(0, e.progress)) : 0);
      });
    }

    let rafId = 0;
    const raf = (time: number) => {
      if (lenis) lenis.raf(time);

      const dt = Math.min(0.05, Math.max(0.004, (time - lastFrameTime) / 1000));
      lastFrameTime = time;

      // Gently bleed off impulse after a short pause (frame-rate independent exponential decay)
      const msSinceWheel = time - lastWheelAt;
      if (msSinceWheel > 95) {
        const decay = Math.exp(-9.5 * dt);
        impulse *= decay;
        if (Math.abs(impulse) < 0.25) impulse = 0;
      }

      // Asymptotic soft rubber-band curve: pulls smoothly, never snaps violently
      const sign = Math.sign(impulse);
      const targetY = sign * maxStretch * (1 - Math.exp(-Math.abs(impulse) / 170));

      // Pure frame-rate independent exponential lerp (zero overshoot, zero vibration)
      const followRate = msSinceWheel > 95 ? 8.5 : 13.5;
      const alpha = 1 - Math.exp(-followRate * dt);
      currentY += (targetY - currentY) * alpha;

      if (Math.abs(currentY) < 0.06 && Math.abs(impulse) < 0.1) {
        currentY = 0;
        if (elastic.style.transform !== "") {
          elastic.style.transform = "";
        }
      } else {
        elastic.style.transform = `translate3d(0, ${currentY.toFixed(2)}px, 0)`;
      }

      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const ro = new ResizeObserver(() => {
      if (lenis) lenis.resize();
      else updateNativeProgress();
    });
    ro.observe(content);

    return () => {
      cancelAnimationFrame(rafId);
      wrapper.removeEventListener("wheel", onWheel);
      if (scrollFeel === "native") {
        wrapper.removeEventListener("scroll", updateNativeProgress);
      }
      ro.disconnect();
      if (lenis) {
        lenis.destroy();
        lenisRef.current = null;
      }
      elastic.style.transform = "";
    };
  }, [scrollFeel]);

  // Reset scroll to top on view/profile change
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else if (wrapperRef.current) {
      wrapperRef.current.scrollTop = 0;
    }
    setProgress(0);
  }, [scrollKey]);

  return (
    <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
      {showProgressBar && (
        <div
          className="pointer-events-none absolute top-0 right-0 left-0 z-20 h-[2px]"
          style={{ backgroundColor: "transparent" }}
        >
          <div
            className="h-full origin-left transition-opacity duration-300"
            style={{
              width: `${progress * 100}%`,
              opacity: progress > 0.01 ? 1 : 0,
              background: "var(--fw-accent-gradient)",
            }}
          />
        </div>
      )}

      <main
        ref={wrapperRef}
        className="fw-smooth-main relative z-10 min-w-0 flex-1 overflow-y-auto"
        style={{
          paddingLeft: "var(--fw-main-px, 28px)",
          paddingRight: "var(--fw-main-px, 28px)",
          paddingTop: "var(--fw-main-py, 24px)",
          paddingBottom: "var(--fw-main-py, 24px)",
        }}
      >
        <div ref={contentRef} className="pb-12">
          <div ref={elasticRef} className="will-change-transform">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
