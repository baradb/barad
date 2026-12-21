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
 * Swap animation: a solid overlay of the current background covers the screen, the
 * theme flips underneath it (so no paint frame can flash), then a circular hole
 * grows from the button to reveal the new theme in place. Spam-safe and flash-free;
 * the icon does a quick press bounce. Reduced-motion applies the theme instantly.
 */
export function ThemeToggle() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const iconWrapRef = useRef<HTMLSpanElement>(null);
  const busy = useRef(false);
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function apply(next: Theme) {
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* storage blocked: the choice just won't persist */
    }
  }

  function pressIcon() {
    const el = iconWrapRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [
        { transform: "scale(1) rotate(0deg)" },
        { transform: "scale(0.6) rotate(-35deg)", offset: 0.35 },
        { transform: "scale(1.15) rotate(12deg)", offset: 0.7 },
        { transform: "scale(1) rotate(0deg)" },
      ],
      { duration: 480, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
    );
  }

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    pressIcon();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Reduced motion, or an overlay already running → flip instantly (spam-safe).
    if (reduce || busy.current) {
      apply(next);
      return;
    }

    const rect = btnRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth - 40;
    const cy = rect ? rect.top + rect.height / 2 : 40;

    busy.current = true;
    // Flash-proof reveal: cover the screen with a solid overlay of the CURRENT
    // background, flip the theme underneath (hidden by the overlay, so no paint
    // frame can flash), then grow a circular hole in the overlay from the button
    // to reveal the new theme in place. No snapshots, no View Transitions.
    circleReveal(cx, cy, () => apply(next), () => {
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
      {/* Both icons share a wrapper that does the press bounce. */}
      <span ref={iconWrapRef} className="relative inline-flex h-[18px] w-[18px] items-center justify-center" style={{ willChange: "transform" }}>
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
      </span>
    </button>
  );
}

/**
 * Covers the screen with a solid div of the CURRENT background colour, flips the
 * theme (hidden under the overlay), then grows a circular hole from (cx,cy) via a
 * radial mask to reveal the new theme in place. Uses a plain DOM element + WAAPI,
 * so it never snapshots the page and cannot flash. Cleans itself up.
 */
function circleReveal(cx: number, cy: number, flip: () => void, done: () => void) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const endR = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) + 4;

  // Snapshot the CURRENT (old) background colour before flipping.
  const oldBg = getComputedStyle(document.body).backgroundColor ||
    getComputedStyle(document.documentElement).backgroundColor;

  const overlay = document.createElement("div");
  overlay.style.cssText = [
    "position:fixed",
    "inset:0",
    "z-index:9998",
    "pointer-events:none",
    `background:${oldBg}`,
  ].join(";");
  // Start with a tiny transparent hole at the button, grow it to cover the screen.
  const mask = (r: number) =>
    `radial-gradient(circle ${r}px at ${cx}px ${cy}px, transparent 99%, #000 100%)`;
  overlay.style.webkitMaskImage = mask(0);
  overlay.style.maskImage = mask(0);
  document.body.appendChild(overlay);

  // Flip the theme now — it's hidden under the opaque overlay, so no flash.
  flip();

  const DUR = 620;
  let start = 0;
  function frame(now: number) {
    start ||= now;
    const p = Math.min(1, (now - start) / DUR);
    const eased = 1 - (1 - p) ** 2; // ease-out
    const r = eased * endR;
    overlay.style.webkitMaskImage = mask(r);
    overlay.style.maskImage = mask(r);
    if (p < 1) requestAnimationFrame(frame);
    else {
      overlay.remove();
      done();
    }
  }
  requestAnimationFrame(frame);
}
