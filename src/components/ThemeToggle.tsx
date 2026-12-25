"use client";

import { useRef, useSyncExternalStore } from "react";
import { primeShot, shatterSwap } from "@/lib/shatter";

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
 * the layout (no flash). Clicking shatters the screen into a black hole on the
 * button (lib/shatter); reduced motion flips instantly.
 */
export function ThemeToggle() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const iconWrapRef = useRef<HTMLSpanElement>(null);
  const reverse = useRef<(() => void) | null>(null);
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  /** Reads the DOM, not React state, so rapid clicks never lose a flip. */
  function flip() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      /* storage blocked: the choice just won't persist */
    }
  }

  /** The new icon springs out of the hole as it snaps shut. */
  function popIcon() {
    iconWrapRef.current?.animate(
      [
        { transform: "scale(0) rotate(-200deg)" },
        { transform: "scale(1.45) rotate(15deg)", offset: 0.7 },
        { transform: "scale(1) rotate(0deg)" },
      ],
      { duration: 520, easing: "cubic-bezier(0.34, 1.4, 0.5, 1)" },
    );
  }

  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const prime = () => {
    if (!reduced() && !reverse.current) void primeShot();
  };

  function toggle() {
    // Clicking mid-animation turns the pixels round, as often as you like.
    if (reverse.current) return reverse.current();
    if (reduced()) return flip();

    const rect = btnRef.current!.getBoundingClientRect();
    let finished = false;
    const turn = shatterSwap(rect.left + rect.width / 2, rect.top + rect.height / 2, flip, () => {
      finished = true;
      reverse.current = null;
      popIcon();
    });
    if (!finished) reverse.current = turn;
  }

  const isDark = theme === "dark";

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={toggle}
      onPointerEnter={prime}
      onPointerDown={prime}
      onFocus={prime}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      className="group relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-rule text-faint transition-colors hover:border-rule-strong hover:text-foreground"
    >
      {/* Both icons share a wrapper that springs back after the swap. */}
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
