"use client";

import { useEffect, useRef } from "react";

/**
 * The bottom of every page is a pixel scene: dithered water over a seabed, fish
 * that swim off when the pointer gets close, and a small ROV that follows it with
 * its headlight on.
 */
const PX = 4;
const H = 84; // scene height in scene pixels
const FADE = 34; // rows over which the water thins out into the page
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const FISH = ["x...xxx.", "xx.xxxxx", "xxxxxx.x", "xx.xxxxx", "x...xxx."];
const ROV = [".mmm..mmm.", "ffffffffff", "f.tt..tt.f", "fwffffff.f", "ffffffffff", "t........t"];

type Fish = { x: number; y: number; v: number; vy: number; c: number };

export function DeepFooter() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let seenWidth = 0;
    let dark = true;
    let water: ImageData;
    let fish: Fish[] = [];
    let raf = 0;
    const mouse = { x: -999, y: -999 };
    const rov = { x: 40, y: 30 };

    const scene = () => {
      dark = document.documentElement.classList.contains("dark");
      seenWidth = innerWidth;
      w = Math.ceil(innerWidth / PX);
      canvas.width = w;
      canvas.height = H;
      // water and seabed are painted once, with an ordered dither between tones
      const tones = dark
        ? [[14, 16, 20], [12, 27, 46], [10, 42, 66], [9, 56, 82]]
        : [[246, 242, 232], [199, 224, 233], [136, 190, 216], [86, 152, 196]];
      const beds = dark
        ? [[13, 34, 48], [9, 22, 32], [6, 13, 20]]
        : [[108, 150, 164], [66, 108, 128], [38, 72, 96]];
      water = ctx.createImageData(w, H);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < w; x++) {
          const t = Math.min(2.999, (Math.max(0, y - 20) / 64) * 3.2);
          let col = tones[(t | 0) + ((t % 1) * 16 > BAYER[(y % 4) * 4 + (x % 4)] ? 1 : 0)];
          for (let l = 0; l < 3; l++) {
            const ridge = H - 22 + l * 7 + Math.sin(x * (0.031 + l * 0.017) + l * 2) * 4 + Math.sin(x * 0.11 + l) * 1.6;
            if (y > ridge) col = beds[l];
          }
          water.data.set([col[0], col[1], col[2], 255], (y * w + x) * 4);

        }
      fish = Array.from({ length: Math.max(6, (w / 24) | 0) }, (_, i) => ({
        x: Math.random() * w,
        y: FADE + Math.random() * (H - FADE - 16),
        v: (0.03 + Math.random() * 0.04) * (Math.random() < 0.5 ? -1 : 1),
        vy: 0,
        c: i % 3,
      }));
      if (reduce) draw(0);
    };

    const sprite = (rows: string[], x: number, y: number, colors: Record<string, string>, flip: boolean) => {
      rows.forEach((row, j) =>
        [...row].forEach((ch, i) => {
          if (!colors[ch]) return;
          ctx.fillStyle = colors[ch];
          ctx.fillRect(Math.round(x) + (flip ? row.length - 1 - i : i), Math.round(y) + j, 1, 1);
        }),
      );
    };

    let last = 0;
    function draw(now: number) {
      // frames elapsed at 60Hz, so a 120Hz screen does not run at double speed
      const step = Math.max(0, Math.min(3, last ? (now - last) / 16.7 : 1));
      last = now;
      ctx.putImageData(water, 0, 0);
      // light rays from the surface
      ctx.fillStyle = dark ? "rgb(120 190 255 / 0.035)" : "rgb(255 255 255 / 0.16)";
      for (let i = 0; i < 5; i++) {
        const x = ((i * w) / 5 + Math.sin(now / 2400 + i * 2) * 12) | 0;
        for (let y = 20; y < H - 14; y++) ctx.fillRect(x - y * 0.5, y, 7 + (i % 3) * 3, 1);
      }
      for (const f of fish) {
        const dx = f.x - mouse.x;
        const dy = f.y - mouse.y;
        const d = Math.hypot(dx, dy);
        if (d < 24) {
          f.v += (dx / (d || 1)) * 0.005 * step;
          f.vy += (dy / (d || 1)) * 0.004 * step;
        }
        f.v = Math.max(-0.1, Math.min(0.1, f.v)); // a startled fish, not a torpedo
        if (Math.abs(f.v) > 0.03) f.v *= 0.98 ** step;
        f.vy *= 0.92 ** step;
        f.x = ((f.x + 8 + f.v * step + w + 16) % (w + 16)) - 8;
        f.y = Math.max(FADE - 8, Math.min(H - 16, f.y + (f.vy + Math.sin(now / 1200 + f.x) * 0.015) * step));
        const body = dark ? ["#ff8a3d", "#59d6ff", "#c9a0ff"][f.c] : ["#d4542a", "#10527a", "#6a3fa0"][f.c];
        sprite(FISH, f.x, f.y, { x: body }, f.v < 0);
      }
      const seen = mouse.x > -900;
      // always on screen: below the faded water, above the status card
      const tx = Math.max(2, Math.min(w - 12, seen ? mouse.x - 16 : w * 0.72 + Math.sin(now / 4500) * 20));
      const ty = seen ? Math.max(FADE - 8, Math.min(H - 28, mouse.y - 3)) : 44 + Math.sin(now / 1400) * 2;
      const left = tx < rov.x - 1;
      rov.x += (tx - rov.x) * 0.012 * step;
      rov.y += (ty - rov.y) * 0.018 * step;
      ctx.fillStyle = dark ? "rgb(190 225 255 / 0.5)" : "rgb(255 255 255 / 0.9)";
      for (let i = 0; i < 9; i++) {
        const age = (now / 110 + i * 41) % (H - FADE);
        ctx.fillRect((((i * w) / 9 + Math.sin(age / 6 + i) * 2) | 0), H - 10 - age, 1, 1);
      }
      // thin the whole scene out toward the top, so the page's web runs into it.
      // Baked into the pixels (not CSS) so it reads the same in every capture.
      ctx.globalCompositeOperation = "destination-in";
      const fade = ctx.createLinearGradient(0, 0, 0, FADE);
      fade.addColorStop(0, "transparent");
      fade.addColorStop(0.55, "rgb(0 0 0 / 0.4)");
      fade.addColorStop(1, "#000");
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, w, H);
      ctx.globalCompositeOperation = "source-over";
      // headlight cone, then the vehicle
      ctx.fillStyle = dark ? "rgb(255 236 170 / 0.09)" : "rgb(255 250 220 / 0.3)";
      for (let i = 0; i < 26; i++) ctx.fillRect(left ? rov.x - i : rov.x + 9 + i, rov.y + 3 - i / 5, 1, 1 + (i / 5) * 2);
      sprite(ROV, rov.x, rov.y, { m: "#d6246f", f: dark ? "#cfd6ea" : "#1d2a44", t: "#4f8cff", w: "#ffe9a0" }, left);
    }
    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / PX;
      mouse.y = (e.clientY - r.top) / PX;
    };
    const leave = () => (mouse.x = mouse.y = -999);

    scene();
    const see = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting && !reduce) raf = requestAnimationFrame(loop);
      else draw(0);
    });
    see.observe(canvas);
    // <html> also gets a class on every click, so only rebuild for a real change
    const resize = () => innerWidth !== seenWidth && scene();
    const watch = new MutationObserver(() => {
      if (document.documentElement.classList.contains("dark") === dark) return;
      scene();
      draw(performance.now());
    });
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    addEventListener("resize", resize);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      see.disconnect();
      watch.disconnect();
      removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-live
      className="block w-full [image-rendering:pixelated]"
      style={{ height: H * PX }}
    />
  );
}
