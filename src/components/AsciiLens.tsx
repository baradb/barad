"use client";

import { useEffect, useRef } from "react";

/** A round lens over a photo that redraws what is under it as ASCII. */
const RADIUS = 76;
const CELL = 7;
const GLYPHS = " .:-=+*#%@";

export function AsciiLens() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    const ctx = canvas.getContext("2d")!;
    const clear = () => ctx.clearRect(0, 0, canvas.width, canvas.height);

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const img = host.querySelector("img");
      if (!img?.naturalWidth) return;
      const box = host.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(box.width * dpr)) {
        canvas.width = Math.round(box.width * dpr);
        canvas.height = Math.round(box.height * dpr);
      }
      // sample the photo once per cell, matching object-cover
      const cols = Math.ceil(box.width / CELL);
      const rows = Math.ceil(box.height / CELL);
      const small = document.createElement("canvas");
      small.width = cols;
      small.height = rows;
      const s = small.getContext("2d", { willReadFrequently: true })!;
      const k = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
      const dw = (img.naturalWidth * k) / CELL;
      const dh = (img.naturalHeight * k) / CELL;
      s.drawImage(img, (box.width / CELL - dw) / 2, (box.height / CELL - dh) / 2, dw, dh);
      const data = s.getImageData(0, 0, cols, rows).data;

      const mx = e.clientX - box.left;
      const my = e.clientY - box.top;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, box.width, box.height);
      ctx.save();
      ctx.beginPath();
      ctx.arc(mx, my, RADIUS, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#07090d";
      ctx.fillRect(0, 0, box.width, box.height);
      ctx.font = `700 ${CELL + 2}px ui-monospace, Menlo, monospace`;
      ctx.textBaseline = "top";
      for (let y = Math.max(0, ((my - RADIUS) / CELL) | 0); y < Math.min(rows, (my + RADIUS) / CELL); y++)
        for (let x = Math.max(0, ((mx - RADIUS) / CELL) | 0); x < Math.min(cols, (mx + RADIUS) / CELL); x++) {
          const i = (y * cols + x) * 4;
          const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
          const lum = (0.3 * r + 0.6 * g + 0.1 * b) / 255;
          ctx.fillStyle = `rgb(${Math.min(255, r + 70)} ${Math.min(255, g + 70)} ${Math.min(255, b + 80)})`;
          ctx.fillText(GLYPHS[Math.min(9, (lum * 10) | 0)], x * CELL, y * CELL);
        }
      ctx.restore();
      ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--accent");
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx, my, RADIUS, 0, Math.PI * 2);
      ctx.stroke();
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", clear);
    return () => {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", clear);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" data-live className="pointer-events-none absolute inset-0 h-full w-full" />;
}
