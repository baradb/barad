"use client";

import { useRef, useSyncExternalStore } from "react";

type Theme = "light" | "dark";

// The theme lives on <html>'s class (set pre-paint by the layout script). Read it
// through useSyncExternalStore so SSR and the first client render agree (no
// hydration mismatch) and the button re-renders when the class flips.
function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}
function getSnapshot(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}
function getServerSnapshot(): Theme {
  return "dark"; // matches the dark-by-default no-flash script
}

/**
 * Light/dark switch. The theme is applied before paint by the inline script in
 * the layout (no flash); clicking flips the class and remembers the choice.
 *
 * The swap is a pixel dissolve: a full-screen canvas fills with blocks of the
 * NEW background colour, spreading outward from the toggle as a dithered pixel
 * wavefront. At the midpoint the theme flips underneath, then the blocks clear
 * the same way, revealing the new theme. On-theme with the pixel background.
 * Reduced-motion applies the theme instantly.
 */
export function ThemeToggle() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function apply(next: Theme) {
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* storage blocked: the choice just won't persist */
    }
    // No setState: useSyncExternalStore picks up the class change via the observer.
  }

  function toggle() {
    if (busy.current) return;
    const next: Theme = theme === "dark" ? "light" : "dark";

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply(next);
      return;
    }

    busy.current = true;
    const rect = btnRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth - 40;
    const cy = rect ? rect.top + rect.height / 2 : 40;
    // The colour the blocks paint = the NEW theme's background.
    const nextBg = next === "dark" ? "#1c1d21" : "#f7f6f1";
    pixelDissolve(cx, cy, nextBg, () => apply(next), () => {
      busy.current = false;
    });
  }

  const isDark = theme === "dark";

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      className="group relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-rule text-faint transition-colors hover:border-rule-strong hover:text-foreground"
    >
      {/* Both icons share the box; the active one is shown. */}
      <span
        className="absolute transition-all duration-300"
        style={{
          opacity: isDark ? 0 : 1,
          transform: isDark ? "rotate(-90deg) scale(0.5)" : "rotate(0deg) scale(1)",
        }}
      >
        {/* sun */}
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.6" />
          <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M12 2.5v2.4M12 19.1v2.4M4.2 4.2l1.7 1.7M18.1 18.1l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.2 19.8l1.7-1.7M18.1 5.9l1.7-1.7" />
          </g>
        </svg>
      </span>
      <span
        className="absolute transition-all duration-300"
        style={{
          opacity: isDark ? 1 : 0,
          transform: isDark ? "rotate(0deg) scale(1)" : "rotate(90deg) scale(0.5)",
        }}
      >
        {/* moon */}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M20 14.5A8 8 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </button>
  );
}

/**
 * Paints a full-screen grid of blocks that fill in outward from (cx,cy) with a
 * dithered (jittered) wavefront, flips the theme at full cover, then clears the
 * blocks the same way. ~900ms total.
 */
function pixelDissolve(
  cx: number,
  cy: number,
  color: string,
  flip: () => void,
  done: () => void,
) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const canvas = document.createElement("canvas");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.cssText = `position:fixed;inset:0;z-index:9999;pointer-events:none;width:${w}px;height:${h}px;`;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    flip();
    done();
    return;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const SIZE = 22; // block size
  const cols = Math.ceil(w / SIZE);
  const rows = Math.ceil(h / SIZE);
  const maxDist = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));

  // Each block gets a reveal time proportional to its distance, with jitter so the
  // edge is dithered rather than a clean circle.
  const times: number[][] = [];
  for (let x = 0; x < cols; x++) {
    times[x] = [];
    for (let y = 0; y < rows; y++) {
      const px = x * SIZE + SIZE / 2;
      const py = y * SIZE + SIZE / 2;
      const d = Math.hypot(px - cx, py - cy) / maxDist;
      times[x][y] = d + (Math.random() - 0.5) * 0.14;
    }
  }

  const FILL = 450; // ms to fully cover
  const HOLD = 60;
  const CLEAR = 450;
  const total = FILL + HOLD + CLEAR;
  let start = 0;
  let flipped = false;

  ctx.fillStyle = color;

  function frame(now: number) {
    start ||= now;
    const t = now - start;
    ctx!.clearRect(0, 0, w, h);

    if (t < FILL) {
      const p = t / FILL;
      paint(ctx!, times, cols, rows, SIZE, (rt) => rt <= p);
      requestAnimationFrame(frame);
    } else if (t < FILL + HOLD) {
      paint(ctx!, times, cols, rows, SIZE, () => true); // full cover
      if (!flipped) {
        flipped = true;
        flip();
      }
      requestAnimationFrame(frame);
    } else if (t < total) {
      const p = (t - FILL - HOLD) / CLEAR;
      // Clear nearest-first (same wavefront): a block stays only if its time > p.
      paint(ctx!, times, cols, rows, SIZE, (rt) => rt > p);
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
      done();
    }
  }
  requestAnimationFrame(frame);
}

function paint(
  ctx: CanvasRenderingContext2D,
  times: number[][],
  cols: number,
  rows: number,
  size: number,
  show: (revealTime: number) => boolean,
) {
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      if (show(times[x][y])) {
        ctx.fillRect(x * size, y * size, size - 1, size - 1);
      }
    }
  }
}

