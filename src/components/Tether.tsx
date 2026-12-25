"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The list hangs off a tether, and a small ROV rides down it as you scroll. Each
 * entry (`data-stop`) has a knot that lights once the ROV has reached it. Wide
 * screens only: there is no margin for it on a phone.
 */
export function Tether({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current!;
    let raf = 0;
    const place = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      // 0 at the top of the page, 1 at the bottom, so the ROV always finishes its run
      const max = document.documentElement.scrollHeight - innerHeight;
      const depth = max > 0 ? Math.min(1, scrollY / max) : 0;
      const y = depth * (rect.height - 24);
      el.style.setProperty("--depth", `${y}px`);
      for (const stop of el.querySelectorAll<HTMLElement>("[data-stop]"))
        stop.toggleAttribute("data-reached", stop.offsetTop <= y + 8);
    };
    const later = () => (raf ||= requestAnimationFrame(place));
    place();
    const size = new ResizeObserver(later);
    size.observe(el);
    addEventListener("scroll", later, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      removeEventListener("scroll", later);
    };
  }, []);

  return (
    <div ref={box} className="relative mt-10">
      <div aria-hidden="true" className="absolute inset-y-0 -left-10 hidden w-px bg-rule-strong lg:block">
        <div className="h-(--depth) w-px bg-accent" />
        {/* the vehicle, in the same pixels as the one in the footer */}
        <svg
          viewBox="0 0 10 6"
          width="30"
          height="18"
          shapeRendering="crispEdges"
          className="absolute top-(--depth) -left-[15px]"
        >
          <path fill="#d6246f" d="M1 0h3v1H1zM6 0h3v1H6z" />
          <path fill="currentColor" d="M0 1h10v1H0zM0 2h1v2H0zM9 2h1v2H9zM1 3h7v1H1zM0 4h10v1H0z" />
          <path fill="#4f8cff" d="M2 2h2v1H2zM6 2h2v1H6zM0 5h1v1H0zM9 5h1v1H9z" />
        </svg>
      </div>
      <ol className="space-y-12">{children}</ol>
    </div>
  );
}
