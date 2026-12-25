"use client";

import { useEffect, useRef } from "react";

/**
 * The name, built from dots. They fly into place once, then behave like a thermal
 * camera: the pointer deposits heat that runs blue to white and cools off.
 */
const BLEED_X = 24; // the page padding, so nothing widens the page
const BLEED_Y = 110; // room for dots to fly in from, so no hard edge shows
const RAMP = ["#2b4bff", "#a12bd6", "#ff3d6e", "#ff8a1f", "#ffd23f", "#fff6d5"];

type Dot = { x: number; y: number; sx: number; sy: number; heat: number };

export function HeatName({ text }: { text: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dots: Dot[] = [];
    let pitch = 3;
    let w = 0;
    let h = 0;
    let ink = "";
    let raf = 0;
    let born = 0;
    let stopped = false;

    const build = async () => {
      const family = getComputedStyle(canvas).fontFamily;
      await document.fonts.load(`700 80px ${family}`).catch(() => {});
      if (stopped) return;
      const probe = document.createElement("canvas").getContext("2d")!;
      probe.font = `700 100px ${family}`;
      const box = canvas.parentElement!.clientWidth;
      if (!box) return; // hidden page: the resize observer calls again once shown
      const size = Math.min(76, (box / probe.measureText(text).width) * 100);
      w = Math.ceil(box);
      h = Math.ceil(size * 1.2);
      pitch = size > 56 ? 3 : 2.4;
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const o = off.getContext("2d")!;
      o.font = `700 ${size}px ${family}`;
      o.textBaseline = "alphabetic";
      o.fillText(text, 0, size * 0.92);
      const data = o.getImageData(0, 0, w, h).data;
      dots = [];
      for (let y = 0; y < h; y += pitch)
        for (let x = 0; x < w; x += pitch)
          if (data[((y | 0) * w + (x | 0)) * 4 + 3] > 110)
            dots.push({
              x,
              y,
              sx: x + (Math.random() - 0.5) * BLEED_X * 2,
              sy: y + (Math.random() - 0.5) * BLEED_Y * 2,
              heat: 0,
            });
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const cw = w + BLEED_X * 2;
      const ch = h + BLEED_Y * 2;
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
      canvas.parentElement!.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, BLEED_X * dpr, BLEED_Y * dpr);
      born = born || (reduce ? -9999 : performance.now());
      wake();
    };

    function draw(now: number) {
      raf = 0;
      ctx.clearRect(-BLEED_X, -BLEED_Y, w + BLEED_X * 2, h + BLEED_Y * 2);
      const t = Math.min(1, (now - born) / 1100);
      const e = 1 - (1 - t) ** 4;
      let busy = t < 1;
      ctx.globalAlpha = e; // fade in while gathering
      for (const d of dots) {
        const x = d.sx + (d.x - d.sx) * e;
        const y = d.sy + (d.y - d.sy) * e;
        const s = pitch * 0.92 * (1 + d.heat * 0.45);
        ctx.fillStyle = d.heat > 0.04 ? RAMP[Math.min(5, (d.heat * 6) | 0)] : ink;
        ctx.fillRect(x - (s - pitch) / 2, y - (s - pitch) / 2, s, s);
        if (d.heat > 0.04) {
          d.heat *= 0.965;
          busy = true;
        }
      }
      if (busy) wake();
    }
    const wake = () => {
      raf ||= requestAnimationFrame(draw);
    };
    const theme = () => {
      ink = getComputedStyle(canvas).color;
      wake();
    };
    const heat = (e: PointerEvent) => {
      if (reduce) return;
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left - BLEED_X;
      const my = e.clientY - r.top - BLEED_Y;
      if (mx < -50 || my < -50 || mx > w + 50 || my > h + 50) return;
      for (const d of dots) {
        const k = 1 - Math.hypot(d.x - mx, d.y - my) / 46;
        if (k > 0) d.heat = Math.min(1, d.heat + k * k * 0.4);
      }
      wake();
    };

    theme();
    void build();
    const watch = new MutationObserver(theme);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const size = new ResizeObserver(() => {
      const box = canvas.parentElement!.clientWidth;
      if (box && Math.abs(box - w) > 2) void build();
    });
    size.observe(canvas.parentElement!);
    addEventListener("pointermove", heat, { passive: true });
    addEventListener("pointerdown", heat);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      watch.disconnect();
      size.disconnect();
      removeEventListener("pointermove", heat);
      removeEventListener("pointerdown", heat);
    };
  }, [text]);

  return (
    <h1 className="min-w-0">
      <span className="sr-only">{text}</span>
      <span className="relative block h-[92px]">
        <canvas
          ref={ref}
          aria-hidden="true"
          data-live
          className="pointer-events-none absolute font-sans text-foreground"
          style={{ left: -BLEED_X, top: -BLEED_Y }}
        />
      </span>
    </h1>
  );
}
