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
 * Swap animation — a "pixel virus": blocks of the NEW background colour spread
 * across the screen from the corner nearest the button as a jittered wavefront,
 * leaving a hole around the button so the icon stays visible. Once the screen is
 * covered the theme flips underneath and the overlay fades out. The icon itself
 * does a quick press bounce. Reduced-motion applies the theme instantly.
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
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> };
    };

    // Spam-safe: if a transition is already running, OR the API is unavailable /
    // reduced-motion, just flip the theme instantly. This never aborts an in-flight
    // view transition (which is what caused the flash) and always responds to a
    // click, so you can click as fast as you like.
    if (busy.current || reduce || typeof doc.startViewTransition !== "function") {
      apply(next);
      return;
    }

    const rect = btnRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth - 40;
    const cy = rect ? rect.top + rect.height / 2 : 40;
    const endR = Math.hypot(
      Math.max(cx, window.innerWidth - cx),
      Math.max(cy, window.innerHeight - cy),
    );

    busy.current = true;
    document.documentElement.classList.add("vt-active");
    // View Transitions snapshots the real OLD and NEW pages; we flip the theme in
    // the callback, then clip the new snapshot as a circle growing from the button.
    const vt = doc.startViewTransition!(() => apply(next));
    vt.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(${hole()}px at ${cx}px ${cy}px)`,
              `circle(${endR}px at ${cx}px ${cy}px)`,
            ],
          },
          {
            duration: 650,
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {}); // a skipped/aborted transition is fine; theme already applied
    vt.finished.finally(() => {
      busy.current = false;
      document.documentElement.classList.remove("vt-active");
    });
  }

  // small starting radius so the icon sits in the new theme from the first frame
  function hole() {
    return (btnRef.current?.getBoundingClientRect().width ?? 36) / 2 + 2;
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
