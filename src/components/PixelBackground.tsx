"use client";

import { useEffect, useRef } from "react";

/**
 * The page's material, on one canvas: speckled graphite with twinkling stars at
 * night, paper with a drafting grid by day. The lattice bends toward the pointer
 * like a gravity well, and a click sends a ripple through it.
 */
const GAP = 32;
const SOFT = 0.6; // overall strength of the web and dots

type Ripple = { x: number; y: number; born: number };

/** A tileable speckle so the ground never reads as a flat fill. */
function speckle(dark: boolean) {
  const c = document.createElement("canvas");
  c.width = c.height = 240;
  const x = c.getContext("2d")!;
  for (let i = 0; i < 2600; i++) {
    const a = Math.random() ** 3 * (dark ? 0.22 : 0.14);
    x.fillStyle = dark ? `rgb(220 225 240 / ${a})` : `rgb(90 70 40 / ${a})`;
    x.fillRect(Math.random() * 240, Math.random() * 240, 1, 1);
  }
  return c;
}

export function PixelBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dark = true;
    let accent = "";
    let grain: CanvasPattern | null = null;
    let raf = 0;
    const mouse = { x: -999, y: -999, tx: -999, ty: -999 };
    const ripples: Ripple[] = [];
    let stars: { x: number; y: number; phase: number; speed: number; size: number }[] = [];
    let shot: { x: number; y: number; vx: number; born: number } | null = null;
    let nextShot = 2500;

    const theme = () => {
      dark = document.documentElement.classList.contains("dark");
      accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
      grain = ctx.createPattern(speckle(dark), "repeat");
      if (reduce) draw(0);
    };
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth;
      h = innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.round((w * h) / 7000) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        phase: Math.random() * 7,
        speed: 0.0006 + Math.random() * 0.0018,
        size: Math.random() < 0.12 ? 3 : Math.random() < 0.4 ? 2 : 1,
      }));
      if (reduce) draw(0);
    };

    /** Where a lattice point ends up once the cursor and ripples have pulled it. */
    const warp = (x: number, y: number, now: number): [number, number, number] => {
      const dx = mouse.x - x;
      const dy = mouse.y - y;
      const near = Math.exp(-(dx * dx + dy * dy) / 16000);
      let px = x + dx * near * 0.42;
      let py = y + dy * near * 0.42;
      let glow = near;
      for (const r of ripples) {
        const age = now - r.born;
        const rx = x - r.x;
        const ry = y - r.y;
        const d = Math.hypot(rx, ry) || 1;
        const band = Math.exp(-(((d - age * 0.6) / 34) ** 2)) * Math.max(0, 1 - age / 900);
        px += (rx / d) * band * 14;
        py += (ry / d) * band * 14;
        glow = Math.max(glow, band);
      }
      return [px, py, glow];
    };

    function draw(now: number) {
      ctx.clearRect(0, 0, w, h);
      if (grain) {
        ctx.globalAlpha = SOFT;
        ctx.fillStyle = grain;
        ctx.fillRect(0, 0, w, h);
      }
      mouse.x += (mouse.tx - mouse.x) * 0.16;
      mouse.y += (mouse.ty - mouse.y) * 0.16;
      while (ripples.length && now - ripples[0].born > 900) ripples.shift();

      const cols = Math.ceil(w / GAP) + 2;
      const rows = Math.ceil(h / GAP) + 2;
      const pts: [number, number, number][][] = [];
      for (let j = 0; j < rows; j++) {
        pts.push([]);
        for (let i = 0; i < cols; i++) pts[j].push(warp(i * GAP, j * GAP, now));
      }

      // lines: full blueprint by day, only the bent region by night
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const [x, y, g] = pts[j][i];
          for (const next of [pts[j][i + 1], pts[j + 1]?.[i]]) {
            if (!next) continue;
            const glow = Math.max(g, next[2]);
            const base = dark ? 0 : (i % 5 && j % 5) ? 0.055 : 0.085;
            if (base + glow < 0.04) continue;
            ctx.strokeStyle = glow > 0.12 ? accent : dark ? "#aab4d4" : "#1d3a78";
            ctx.globalAlpha = (glow > 0.12 ? glow * (dark ? 0.45 : 0.5) : base) * SOFT;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(next[0], next[1]);
            ctx.stroke();
          }
          ctx.fillStyle = g > 0.15 ? accent : dark ? "#c3cbe6" : "#1d3a78";
          ctx.globalAlpha = ((dark ? 0.16 : 0.2) + g * 0.8) * SOFT;
          const s = 1.5 + g * 3;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }

      if (dark) {
        ctx.fillStyle = "#eef1ff";
        for (const st of stars) {
          const [x, y] = warp(st.x, st.y, now);
          ctx.globalAlpha = 0.12 + 0.8 * Math.max(0, Math.sin(now * st.speed + st.phase)) ** 3;
          ctx.fillRect(x, y, st.size, st.size);
        }
        if (!reduce && now > nextShot) {
          shot = { x: Math.random() * w, y: Math.random() * h * 0.4, vx: Math.random() < 0.5 ? -0.7 : 0.7, born: now };
          nextShot = now + 4000 + Math.random() * 7000;
        }
        if (shot) {
          const age = now - shot.born;
          for (let k = 0; k < 16; k++) {
            const t = age - k * 14;
            if (t < 0) break;
            ctx.globalAlpha = (1 - k / 16) * Math.max(0, 1 - age / 1100);
            const s = k ? 2 : 4;
            ctx.fillRect(shot.x + shot.vx * t, shot.y + 0.34 * t, s, s);
          }
          if (age > 1100) shot = null;
        }
      }
      ctx.globalAlpha = 1;
    }

    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce) return;
      if (mouse.tx < -900) {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
      }
      mouse.tx = e.clientX;
      mouse.ty = e.clientY;
    };
    const leave = () => (mouse.x = mouse.y = mouse.tx = mouse.ty = -999);
    const down = (e: PointerEvent) => {
      if (!reduce) ripples.push({ x: e.clientX, y: e.clientY, born: performance.now() });
    };

    resize();
    theme();
    if (!reduce) raf = requestAnimationFrame(loop);
    const watch = new MutationObserver(theme);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    addEventListener("resize", resize);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", down);
    document.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      removeEventListener("resize", resize);
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", down);
      document.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-pixel-bg
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
}
