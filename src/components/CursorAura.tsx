"use client";

import { useEffect, useRef } from "react";

/**
 * A soft ring that follows the pointer with a springy lag and a little dot at the
 * exact position. The ring stretches slightly in the direction of travel while
 * moving, then relaxes — an aura around the cursor. Fine-pointer (mouse) only;
 * hidden on touch and under reduced-motion. Pure transform/opacity, rAF-driven.
 */
export function CursorAura() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot) return;

    let tx = -100;
    let ty = -100; // target (true pointer)
    let rx = -100;
    let ry = -100; // ring (lagging)
    let shown = false;
    let raf = 0;
    let lastMove = 0;

    function onMove(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      // frames warm up under the pointer (see .frame)
      const frame = (e.target as Element).closest?.<HTMLElement>(".frame");
      if (frame) {
        const box = frame.getBoundingClientRect();
        frame.style.setProperty("--mx", `${tx - box.left}px`);
        frame.style.setProperty("--my", `${ty - box.top}px`);
      }
      lastMove = performance.now();
      if (!shown) {
        shown = true;
        ring!.style.opacity = "1";
        dot!.style.opacity = "1";
      }
    }
    function onDown() {
      ring!.style.setProperty("--aura-press", "0.7");
    }
    function onUp() {
      ring!.style.setProperty("--aura-press", "1");
    }
    function onLeave() {
      ring!.style.opacity = "0";
      dot!.style.opacity = "0";
      shown = false;
    }

    function frame(now: number) {
      // Ring eases toward the pointer (spring lag); dot snaps to it.
      rx += (tx - rx) * 0.18;
      ry += (ty - ry) * 0.18;
      const dx = tx - rx;
      const dy = ty - ry;
      const speed = Math.min(Math.hypot(dx, dy), 60);
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      // stretch with travel; relax when still
      const stretch = 1 + speed / 90;
      const squash = 1 - speed / 240;
      const press = ring!.style.getPropertyValue("--aura-press") || "1";
      const moving = now - lastMove < 90;
      ring!.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%) rotate(${angle}deg) scale(${(moving ? stretch : 1) * Number(press)}, ${(moving ? squash : 1) * Number(press)})`;
      dot!.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -50%)`;
      raf = requestAnimationFrame(frame);
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        data-no-capture
        className="pointer-events-none fixed left-0 top-0 z-[10001] h-8 w-8 rounded-full border border-accent/60 opacity-0 transition-opacity duration-200"
        style={{ willChange: "transform", mixBlendMode: "normal" }}
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        data-no-capture
        className="pointer-events-none fixed left-0 top-0 z-[10001] h-1.5 w-1.5 rounded-full bg-accent opacity-0 transition-opacity duration-200"
        style={{ willChange: "transform" }}
      />
    </>
  );
}
