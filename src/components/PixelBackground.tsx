"use client";

import { useEffect, useRef } from "react";

/**
 * The page's material: a depth chart. Contour lines that never move, on speckled
 * graphite with stars at night and on paper by day. The pointer is a lamp that
 * picks out the lines around it, and a click sends pulses of light running
 * along the nearest lines.
 */
const CELL = 10; // contour sampling, css px
const STEP = 0.075; // depth between contour lines
const LAMP = 190; // lamp radius
const REACH = 150; // a click wakes the lines this close to it
const SPEED = 0.55; // px per ms along a line
const TAIL = 150; // px of light trailing each pulse
const LIFE = 1600; // ms

/** One contour: its points, and the distance along it to each of them. */
type Line = { pts: [number, number][]; at: number[]; closed: boolean; index: boolean };
/** A click's light on one line, starting `from` px along it. */
type Pulse = { line: Line; from: number; born: number };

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

/** Marching squares, with the pieces joined end to end into whole lines. */
function contours(w: number, h: number): Line[] {
  const cols = Math.ceil(w / CELL);
  const rows = Math.ceil(h / CELL);
  const z = Array.from({ length: rows + 1 }, (_, j) =>
    Array.from({ length: cols + 1 }, (_, i) => depth(i * CELL, j * CELL)),
  );
  const levels = new Map<number, [number, number][][]>(); // level -> segments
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
        if (!levels.has(k)) levels.set(k, []);
        for (let n = 0; n + 1 < cuts.length; n += 2) levels.get(k)!.push([cuts[n], cuts[n + 1]]);
      }
    }

  const key = (p: [number, number]) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  const lines: Line[] = [];
  for (const [k, segments] of levels) {
    const ends = new Map<string, number[]>(); // point -> segments touching it
    segments.forEach((seg, n) => {
      for (const p of seg) {
        if (!ends.has(key(p))) ends.set(key(p), []);
        ends.get(key(p))!.push(n);
      }
    });
    const used = new Set<number>();
    segments.forEach((seg, first) => {
      if (used.has(first)) return;
      used.add(first);
      const pts = [...seg];
      // grow from the tail, then turn round and grow from the head
      for (let side = 0; side < 2; side++) {
        for (;;) {
          const tip = key(pts[pts.length - 1]);
          const n = ends.get(tip)!.find((m) => !used.has(m));
          if (n === undefined) break;
          used.add(n);
          const [a, b] = segments[n];
          pts.push(key(a) === tip ? b : a);
        }
        pts.reverse();
      }
      const at = [0];
      for (let n = 1; n < pts.length; n++)
        at.push(at[n - 1] + Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]));
      lines.push({ pts, at, closed: key(pts[0]) === key(pts[pts.length - 1]), index: k % 5 === 0 });
    });
  }
  return lines;
}

/** Trace the part of a line between two distances along it (a loop wraps round). */
function trace(ctx: CanvasRenderingContext2D, { pts, at, closed }: Line, from: number, to: number) {
  const length = at[at.length - 1];
  if (!closed) {
    from = Math.max(0, from);
    to = Math.min(length, to);
  }
  if (to <= from) return;
  const point = (d: number): [number, number] => {
    const s = closed ? ((d % length) + length) % length : d;
    let lo = 0;
    let hi = at.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (at[mid] <= s) lo = mid;
      else hi = mid;
    }
    const t = (s - at[lo]) / (at[hi] - at[lo] || 1);
    return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t];
  };
  ctx.moveTo(...point(from));
  // short steps follow every bend
  for (let d = from + 4; d < to; d += 4) ctx.lineTo(...point(d));
  ctx.lineTo(...point(to));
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
    let lines: Line[] = [];
    let pulses: Pulse[] = [];
    let stars: { x: number; y: number; phase: number; speed: number; size: number }[] = [];
    let shot: { x: number; y: number; vx: number; born: number } | null = null;
    let nextShot = 2500;

    const paintChart = () => {
      dark = document.documentElement.classList.contains("dark");
      accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
      grain = ctx.createPattern(speckle(dark), "repeat");
      const fine = new Path2D();
      const index = new Path2D();
      for (const line of lines) {
        const path = line.index ? index : fine;
        line.pts.forEach(([x, y], n) => (n ? path.lineTo(x, y) : path.moveTo(x, y)));
      }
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
      lines = contours(w, h);
      pulses = [];
      stars = Array.from({ length: Math.round((w * h) / 7000) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        phase: Math.random() * 7,
        speed: 0.0006 + Math.random() * 0.0018,
        size: Math.random() < 0.12 ? 3 : Math.random() < 0.4 ? 2 : 1,
      }));
      paintChart();
    };

    /** The cursor's lamp: keep only the bright lines that fall inside it. */
    const lamp = () => {
      if (mouse.x < -900) return;
      const c = lit.getContext("2d")!;
      c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, w, h);
      const g = c.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, LAMP);
      g.addColorStop(0, "#000");
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.fillRect(mouse.x - LAMP, mouse.y - LAMP, LAMP * 2, LAMP * 2);
      c.globalCompositeOperation = "source-in";
      c.drawImage(bright, 0, 0, w, h);
      ctx.drawImage(lit, 0, 0, w, h);
    };

    /** Each click's light runs both ways along its lines, bending as they bend. */
    const run = (now: number) => {
      pulses = pulses.filter((p) => now - p.born < LIFE);
      ctx.strokeStyle = accent;
      ctx.lineCap = "round";
      for (const { line, from, born } of pulses) {
        const age = now - born;
        if (age <= 0) continue;
        const length = line.at[line.at.length - 1];
        // on a loop the two heads stop where they meet
        const reach = line.closed ? length / 2 : length;
        const head = age * SPEED;
        const fade = 1 - age / LIFE;
        for (let k = 0; k < 8; k++) {
          const far = Math.min(reach, head - (k * TAIL) / 8);
          const near = Math.max(0, head - ((k + 1) * TAIL) / 8);
          if (far <= near) continue;
          ctx.globalAlpha = fade * (1 - k / 8) * 0.9;
          ctx.lineWidth = k < 2 ? 2 : 1.4;
          ctx.beginPath();
          trace(ctx, line, from + near, from + far);
          trace(ctx, line, from - far, from - near);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1;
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
      lamp();
      run(now);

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
      if (reduce) return;
      const born = performance.now();
      // the closest point of every line in reach; nearer lines light first
      const near: { line: Line; from: number; d: number }[] = [];
      for (const line of lines) {
        let d = REACH;
        let from = -1;
        line.pts.forEach(([x, y], n) => {
          const gap = Math.hypot(x - e.clientX, y - e.clientY);
          if (gap < d) {
            d = gap;
            from = line.at[n];
          }
        });
        if (from >= 0) near.push({ line, from, d });
      }
      near.sort((a, b) => a.d - b.d);
      for (const { line, from, d } of near.slice(0, 8)) pulses.push({ line, from, born: born + d * 2 });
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
