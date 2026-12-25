"use client";

import { useEffect, useRef } from "react";

/**
 * Theme-aware background behind everything.
 *
 * - Dark mode: a pixel field — a faint lattice with cells that twinkle in the
 *   accent and a cursor glow that lights nearby pixels.
 * - Light mode: an animated blueprint — faint drafting grid LINES, a cursor
 *   spotlight that brightens the lines it's over, and a slow accent scan line
 *   sweeping across. Same canvas, so themes cross-fade with the page.
 *
 * Canvas, pointer-events-none, re-reads tokens and the theme on class change.
 * Reduced-motion drops the twinkle/scan but keeps the static grid + cursor glow.
 *
 * Reversible: remove <PixelBackground/> and restore the `.draft-grid` div.
 */
const CELL = 14; // px grid pitch (pixel mode)
const DOT = 3; // px lit square size
const TWINKLERS = 200; // cells twinkling at once
const GRID = 32; // px blueprint line spacing (light mode)

type Twinkle = { gx: number; gy: number; born: number; life: number };

export function PixelBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Read themed colors + the current theme (re-read on class change).
    let base = "148 163 210";
    let accent = "120 110 240";
    let dark = true;
    function readTheme() {
      const cs = getComputedStyle(document.documentElement);
      accent = toRgb(cs.getPropertyValue("--accent").trim()) || accent;
      base = toRgb(cs.getPropertyValue("--faint").trim()) || base;
      dark = document.documentElement.classList.contains("dark");
    }

    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let dpr = 1;
    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / CELL) + 1;
      rows = Math.ceil(h / CELL) + 1;
    }

    const twinkles: Twinkle[] = [];
    function spawn(now: number) {
      twinkles.push({
        gx: (Math.random() * cols) | 0,
        gy: (Math.random() * rows) | 0,
        born: now,
        life: 1400 + Math.random() * 2600,
      });
    }

    // Occasional pixel shooting stars: a bright head + fading square-pixel tail that
    // streaks diagonally across the upper field, then fades. One at a time, spaced
    // a few seconds apart at random.
    type Shot = { x: number; y: number; vx: number; vy: number; born: number; life: number };
    const shots: Shot[] = [];
    let nextShotAt = -1; // seeded on the first dark frame (rAF timestamp based)
    function spawnShot(now: number) {
      const fromLeft = Math.random() < 0.5;
      const speed = 0.5 + Math.random() * 0.35; // px per ms
      const ang = (Math.random() * 0.25 + 0.12) * Math.PI; // shallow-ish downward
      const vx = (fromLeft ? 1 : -1) * Math.cos(ang) * speed;
      const vy = Math.sin(ang) * speed;
      shots.push({
        x: fromLeft ? -40 : w + 40,
        y: Math.random() * h * 0.45, // upper area
        vx,
        vy,
        born: now,
        life: 900 + Math.random() * 500,
      });
    }

    let mx = -9999;
    let my = -9999;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      mx = e.clientX;
      my = e.clientY;
    };
    const onLeave = () => {
      mx = -9999;
      my = -9999;
    };

    const R = 110; // cursor glow radius

    // Build a canvas-safe color from space-separated channels + alpha. The slash
    // syntax is accepted by both fillStyle and addColorStop (unlike mixed comma).
    const rgba = (ch: string, a: number) => `rgb(${ch} / ${a})`;
    const star = "214 219 255"; // light periwinkle-white for the twinkle stars

    // ---- Dark: pixel field ----
    function drawPixels(now: number) {
      if (!ctx) return;
      ctx.fillStyle = rgba(base, 0.12);
      for (let x = 0; x < cols; x++) {
        for (let y = 0; y < rows; y++) {
          ctx.fillRect(x * CELL, y * CELL, 1.4, 1.4);
        }
      }
      if (mx > -9000) {
        const cx0 = Math.max(0, ((mx - R) / CELL) | 0);
        const cx1 = Math.min(cols, ((mx + R) / CELL) | 0);
        const cy0 = Math.max(0, ((my - R) / CELL) | 0);
        const cy1 = Math.min(rows, ((my + R) / CELL) | 0);
        for (let x = cx0; x <= cx1; x++) {
          for (let y = cy0; y <= cy1; y++) {
            const px = x * CELL;
            const py = y * CELL;
            const d = Math.hypot(px - mx, py - my);
            if (d > R) continue;
            const a = (1 - d / R) ** 2 * 0.5;
            ctx.fillStyle = rgba(accent, a);
            ctx.fillRect(px - DOT / 2 + 0.7, py - DOT / 2 + 0.7, DOT, DOT);
          }
        }
      }
      if (!reduce) {
        while (twinkles.length < TWINKLERS) spawn(now);
        for (let i = twinkles.length - 1; i >= 0; i--) {
          const t = twinkles[i];
          const age = now - t.born;
          if (age > t.life) {
            twinkles.splice(i, 1);
            continue;
          }
          const a = Math.sin((age / t.life) * Math.PI); // 0 → 1 → 0 over its life
          // Bright pixel stars: a light periwinkle point with a size pulse and a
          // soft glow at peak, so they clearly twinkle against the dark ground.
          const sz = 2 + a * 2.6;
          const cx2 = t.gx * CELL + 0.5;
          const cy2 = t.gy * CELL + 0.5;
          ctx.save();
          ctx.shadowColor = rgba(accent, a * 0.9);
          ctx.shadowBlur = a * 6;
          ctx.fillStyle = rgba(star, a * 0.95);
          ctx.fillRect(cx2 - sz / 2, cy2 - sz / 2, sz, sz);
          ctx.restore();
        }

        // Shooting stars: spawn on a random timer, draw a pixel head + fading tail.
        if (nextShotAt < 0) nextShotAt = now + 1500 + Math.random() * 3000; // first one
        if (now >= nextShotAt) {
          spawnShot(now);
          nextShotAt = now + 4000 + Math.random() * 7000; // next one in 4–11s
        }
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i];
          const age = now - s.born;
          if (age > s.life) {
            shots.splice(i, 1);
            continue;
          }
          const fade = 1 - age / s.life; // overall brightness falls off
          const hx = s.x + s.vx * age;
          const hy = s.y + s.vy * age;
          if (hx < -60 || hx > w + 60 || hy > h + 60) continue;
          // tail: a row of square pixels trailing behind the head
          const segs = 10;
          const step = 7; // px between tail pixels, back along velocity
          const ux = s.vx / Math.hypot(s.vx, s.vy);
          const uy = s.vy / Math.hypot(s.vx, s.vy);
          ctx.save();
          for (let k = segs; k >= 0; k--) {
            const tx = hx - ux * step * k;
            const ty = hy - uy * step * k;
            const taper = 1 - k / (segs + 1); // brightest at head
            const alpha = fade * taper * taper;
            if (alpha < 0.02) continue;
            const sz = 1.5 + taper * 2.5;
            if (k === 0) {
              ctx.shadowColor = rgba(accent, fade);
              ctx.shadowBlur = 8;
            } else {
              ctx.shadowBlur = 0;
            }
            ctx.fillStyle = rgba(star, alpha);
            ctx.fillRect(tx - sz / 2, ty - sz / 2, sz, sz);
          }
          ctx.restore();
        }
      }
    }

    // ---- Light: animated blueprint with a "reactor core" of rising cubes ----
    const SCAN_MS = 11000; // one scan sweep period
    const LIFT_R = 130; // how far from the cursor cells rise into cubes
    // Draw one isometric cube at grid cell (gx,gy) with a given height (0..1).
    function cube(px: number, py: number, lift: number) {
      if (!ctx || lift <= 0.01) return;
      const s = GRID * 0.5; // cube footprint half-size
      const hgt = lift * GRID * 0.9; // how tall it pops
      const cx = px + GRID / 2;
      const cyb = py + GRID / 2; // base centre
      const cyt = cyb - hgt; // top centre
      // top face (square), then left and right faces for depth
      ctx.fillStyle = rgba(accent, 0.22 * lift);
      ctx.fillRect(cx - s, cyt - s, s * 2, s * 2);
      ctx.fillStyle = rgba(accent, 0.14 * lift); // left side
      ctx.beginPath();
      ctx.moveTo(cx - s, cyt - s);
      ctx.lineTo(cx - s, cyb - s);
      ctx.lineTo(cx - s, cyb + s);
      ctx.lineTo(cx - s, cyt + s);
      ctx.closePath();
      ctx.fill();
      // outline the top so the cube edge reads crisp
      ctx.strokeStyle = rgba(accent, 0.4 * lift);
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - s, cyt - s, s * 2, s * 2);
      // vertical edges down to the base
      ctx.beginPath();
      ctx.moveTo(cx - s, cyt - s); ctx.lineTo(cx - s, cyb - s);
      ctx.moveTo(cx + s, cyt - s); ctx.lineTo(cx + s, cyb - s);
      ctx.moveTo(cx - s, cyt + s); ctx.lineTo(cx - s, cyb + s);
      ctx.stroke();
    }

    function drawBlueprint(now: number) {
      if (!ctx) return;
      // Faint drafting grid lines. Very low alpha so body text never fights them.
      ctx.lineWidth = 1;
      ctx.strokeStyle = rgba(base, 0.045);
      ctx.beginPath();
      for (let x = 0; x <= w; x += GRID) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += GRID) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();

      // Scan line position (also lifts the cells it passes).
      const scanX = !reduce ? ((now % SCAN_MS) / SCAN_MS) * (w + 160) - 80 : -9999;
      if (!reduce) {
        const grad = ctx.createLinearGradient(scanX - 60, 0, scanX + 30, 0);
        grad.addColorStop(0, rgba(accent, 0));
        grad.addColorStop(1, rgba(accent, 0.04));
        ctx.fillStyle = grad;
        ctx.fillRect(scanX - 60, 0, 90, h);
      }

      // Reactor core: grid cells rise into cubes near the cursor and under the scan
      // line, so the field gains depth where the "reaction" passes over it. Only the
      // cells near those sources are drawn (cheap).
      const drawCellCubes = (centreX: number, centreY: number, radius: number, boost = 1) => {
        const gx0 = Math.floor((centreX - radius) / GRID) * GRID;
        const gx1 = centreX + radius;
        const gy0 = Math.floor((centreY - radius) / GRID) * GRID;
        const gy1 = centreY + radius;
        for (let x = gx0; x <= gx1; x += GRID) {
          for (let y = gy0; y <= gy1; y += GRID) {
            const cx = x + GRID / 2;
            const cy = y + GRID / 2;
            const d = Math.hypot(cx - centreX, cy - centreY);
            if (d > radius) continue;
            const lift = (1 - d / radius) ** 1.6 * boost;
            cube(x, y, lift);
          }
        }
      };
      if (mx > -9000) drawCellCubes(mx, my, LIFT_R, 1);
    }

    function draw(now: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      if (dark) drawPixels(now);
      else drawBlueprint(now);
      raf = requestAnimationFrame(draw);
    }

    let raf = 0;
    readTheme();
    resize();
    raf = requestAnimationFrame(draw);

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    const obs = new MutationObserver(readTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      obs.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-pixel-bg
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
      style={{
        maskImage: "radial-gradient(ellipse 120% 95% at 50% 0%, black 30%, transparent 92%)",
        WebkitMaskImage: "radial-gradient(ellipse 120% 95% at 50% 0%, black 30%, transparent 92%)",
      }}
    />
  );
}

/** Resolve a CSS color string to "r g b" by letting the browser compute it. */
function toRgb(value: string): string | null {
  if (!value) return null;
  const el = document.createElement("span");
  el.style.color = value;
  el.style.display = "none";
  document.body.appendChild(el);
  const rgb = getComputedStyle(el).color; // "rgb(r, g, b)" or "oklch(...)" resolved
  el.remove();
  const m = rgb.match(/(\d+(?:\.\d+)?)/g);
  if (!m || m.length < 3) return null;
  return `${Math.round(+m[0])} ${Math.round(+m[1])} ${Math.round(+m[2])}`;
}
