"use client";

import { useEffect, useRef } from "react";

/**
 * The page's material: a depth chart. Contour lines that never move, on speckled
 * graphite with stars at night and on paper by day. The pointer is a lamp that
 * picks out the lines around it, and a click sends out a sonar ping.
 */
const CELL = 10; // contour sampling, css px
const STEP = 0.075; // depth between contour lines
const LAMP = 190; // lamp radius
const PING = 1400; // ms

type Ping = { x: number; y: number; born: number };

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

/** Smooth value noise with a fixed seed, so a resize redraws the same seabed. */
function noise(x: number, y: number) {
  const hash = (i: number, j: number) => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = (x - i) ** 2 * (3 - 2 * (x - i));
  const v = (y - j) ** 2 * (3 - 2 * (y - j));
  const top = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
  const bottom = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
  return top + (bottom - top) * v;
}
const depth = (x: number, y: number) => noise(x / 260, y / 260) * 0.8 + noise(x / 90 + 40, y / 90 + 40) * 0.2;

/** Marching squares: two paths, the ordinary lines and every fifth (index) line. */
function contours(w: number, h: number) {
  const paths = [new Path2D(), new Path2D()];
  const cols = Math.ceil(w / CELL);
  const rows = Math.ceil(h / CELL);
  const z = Array.from({ length: rows + 1 }, (_, j) =>
    Array.from({ length: cols + 1 }, (_, i) => depth(i * CELL, j * CELL)),
  );
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const corners = [
        [i, j, z[j][i]],
        [i + 1, j, z[j][i + 1]],
        [i + 1, j + 1, z[j + 1][i + 1]],
        [i, j + 1, z[j + 1][i]],
      ];
      const values = corners.map((c) => c[2]);
      for (let k = Math.ceil(Math.min(...values) / STEP); k * STEP < Math.max(...values); k++) {
        const level = k * STEP;
        const cuts: [number, number][] = [];
        corners.forEach(([ax, ay, a], n) => {
          const [bx, by, b] = corners[(n + 1) % 4];
          if (a < level === b < level) return;
          const t = (level - a) / (b - a);
          cuts.push([(ax + (bx - ax) * t) * CELL, (ay + (by - ay) * t) * CELL]);
        });
        const path = paths[k % 5 ? 0 : 1];
        for (let n = 0; n + 1 < cuts.length; n += 2) {
          path.moveTo(...cuts[n]);
          path.lineTo(...cuts[n + 1]);
        }
      }
    }
  return paths;
}

export function PixelBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const chart = document.createElement("canvas"); // faint lines, always shown
    const bright = document.createElement("canvas"); // accent lines, shown where lit
    const lit = document.createElement("canvas"); // scratch: lamp and pings
    let w = 0;
    let h = 0;
    let dpr = 1;
    let dark = true;
    let accent = "";
    let grain: CanvasPattern | null = null;
    let raf = 0;
    const mouse = { x: -999, y: -999 };
    const pings: Ping[] = [];
    let stars: { x: number; y: number; phase: number; speed: number; size: number }[] = [];
    let shot: { x: number; y: number; vx: number; born: number } | null = null;
    let nextShot = 2500;

    const paintChart = () => {
      dark = document.documentElement.classList.contains("dark");
      accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
      grain = ctx.createPattern(speckle(dark), "repeat");
      const [fine, index] = contours(w, h);
      for (const [layer, colour, alpha] of [
        [chart, dark ? "#aab4d4" : "#1d3a78", dark ? 0.055 : 0.08],
        [bright, accent, 0.5],
      ] as const) {
        const c = layer.getContext("2d")!;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, w, h);
        c.strokeStyle = colour;
        c.globalAlpha = alpha;
        c.stroke(fine);
        c.globalAlpha = Math.min(1, alpha * 1.8);
        c.stroke(index);
      }
      if (reduce) draw(0);
    };
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth;
      h = innerHeight;
      for (const c of [canvas, chart, bright, lit]) {
        c.width = w * dpr;
        c.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lit.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.round((w * h) / 7000) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        phase: Math.random() * 7,
        speed: 0.0006 + Math.random() * 0.0018,
        size: Math.random() < 0.12 ? 3 : Math.random() < 0.4 ? 2 : 1,
      }));
      paintChart();
    };

    /** Draw light as a mask, then keep only the bright lines that fall inside it. */
    const light = (now: number) => {
      while (pings.length && now - pings[0].born > PING) pings.shift();
      if (mouse.x < -900 && !pings.length) return;
      const c = lit.getContext("2d")!;
      c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, w, h);
      const glow = (x: number, y: number, r: number, stops: [number, number][]) => {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        for (const [at, a] of stops) g.addColorStop(at, `rgb(0 0 0 / ${a})`);
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      };
      if (mouse.x > -900) glow(mouse.x, mouse.y, LAMP, [[0, 1], [1, 0]]);
      for (const p of pings) {
        const age = Math.max(0, now - p.born) / PING;
        glow(p.x, p.y, 40 + age * 520, [[0, 0], [0.7, 0], [0.9, 1 - age], [1, 0]]);
      }
      c.globalCompositeOperation = "source-in";
      c.drawImage(bright, 0, 0, w, h);
      ctx.drawImage(lit, 0, 0, w, h);
    };

    function draw(now: number) {
      ctx.clearRect(0, 0, w, h);
      if (grain) {
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = grain;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(chart, 0, 0, w, h);
      light(now);

      if (dark) {
        ctx.fillStyle = "#eef1ff";
        for (const st of stars) {
          ctx.globalAlpha = 0.12 + 0.8 * Math.max(0, Math.sin(now * st.speed + st.phase)) ** 3;
          ctx.fillRect(st.x, st.y, st.size, st.size);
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
        ctx.globalAlpha = 1;
      }
    }

    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce) return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const leave = () => (mouse.x = mouse.y = -999);
    const down = (e: PointerEvent) => {
      if (!reduce) pings.push({ x: e.clientX, y: e.clientY, born: performance.now() });
    };

    resize();
    if (!reduce) raf = requestAnimationFrame(loop);
    // <html> also gets a class on every click, so only repaint for a real change
    const watch = new MutationObserver(() => {
      if (document.documentElement.classList.contains("dark") !== dark) paintChart();
    });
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
