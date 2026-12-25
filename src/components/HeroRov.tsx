"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The ROV as a cloud of particles: it assembles from nothing, turns when dragged,
 * and scatters away from the pointer before springing back. Thrusters match the
 * real build: two vertical on top, four on the corners vectored at 45 degrees,
 * and a claw low on the front (+x) with its camera behind it.
 */
type V = [number, number, number];
type Kind = "frame" | "thruster" | "prop" | "panel" | "tube" | "claw" | "grip";
type P = { at: V; kind: Kind; hub?: V; axis?: V; sx: number; sy: number; vx: number; vy: number };

const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function model() {
  const pts: P[] = [];
  const put = (at: V, kind: Kind, hub?: V, axis?: V) =>
    pts.push({ at, kind, hub, axis, sx: (Math.random() - 0.5) * 300, sy: (Math.random() - 0.5) * 240, vx: 0, vy: 0 });
  const line = (a: V, b: V, kind: Kind = "frame", step = 3) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step);
    for (let i = 0; i <= n; i++) put(add(a, add(b, a, -1), i / n), kind);
  };
  /** Circle of radius r around c, in the plane facing `axis`. */
  const ring = (c: V, r: number, axis: V, kind: Kind, n = 34) => {
    const u = cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
    const len = Math.hypot(...u);
    const a = u.map((q) => q / len) as V;
    const b = cross(axis, a);
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      put(add(add(c, a, Math.cos(t) * r), b, Math.sin(t) * r), kind);
    }
  };
  const thruster = (c: V, axis: V, r: number) => {
    ring(c, r, axis, "thruster");
    ring(add(c, axis, 5), r, axis, "thruster");
    ring(add(c, axis, 2.5), r * 0.25, axis, "thruster", 10);
    const u = cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
    const len = Math.hypot(...u);
    const a = u.map((q) => q / len) as V;
    const b = cross(axis, a);
    for (let blade = 0; blade < 3; blade++)
      for (let s = 3; s < r - 1; s += 2) {
        const t = (blade / 3) * Math.PI * 2 + s * 0.05;
        put(add(add(add(c, axis, 2.5), a, Math.cos(t) * s), b, Math.sin(t) * s), "prop", add(c, axis, 2.5), axis);
      }
  };

  const [W, H, D] = [78, 32, 58];
  for (const y of [-H, 0, H]) {
    for (const z of [-D, D]) line([-W, y, z], [W, y, z]);
    for (const x of [-W, W]) line([x, y, -D], [x, y, D]);
  }
  for (const x of [-W, 0, W]) for (const z of [-D, D]) line([x, -H, z], [x, H, z]);
  // buoyancy panels
  for (const x of [-42, 42])
    for (let i = -15; i <= 15; i += 3.75) for (let z = -D; z <= D; z += 4) put([x + i, -H - 8, z], "panel");
  // electronics tube
  for (let x = -48; x <= 48; x += 12) ring([x, 2, 0], 17, [1, 0, 0], "tube", 22);
  for (const [y, z] of [[-17, 0], [17, 0], [0, 17], [0, -17]]) line([-48, y + 2, z], [48, y + 2, z], "tube", 4);
  thruster([0, -H - 6, -28], [0, -1, 0], 15);
  thruster([0, -H - 6, 28], [0, -1, 0], 15);
  const q = Math.SQRT1_2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) thruster([sx * (W + 5), 8, sz * (D + 5)], [sx * q, 0, sz * q], 14);
  // camera and claw drive housing, sitting on two rails
  const box = (x: number, y: number, z: number) => [x ? W - 2 : W - 26, y ? H - 2 : H - 22, z ? 11 : -11] as V;
  for (const a of [0, 1])
    for (const b of [0, 1]) {
      line(box(0, a, b), box(1, a, b), "claw");
      line(box(a, 0, b), box(a, 1, b), "claw");
      line(box(a, b, 0), box(a, b, 1), "claw");
    }
  ring([W - 1, H - 14, 0], 6, [1, 0, 0], "tube", 18);
  // two jaws, opening sideways, with yellow pads on the tips
  const grip = H - 7;
  for (const side of [-1, 1])
    for (const y of [grip - 3, grip + 3]) {
      const hinge: V = [W, y, side * 8];
      const elbow: V = [W + 22, y, side * 24];
      const tip: V = [W + 42, y, side * 9];
      line(hinge, elbow, "claw", 2.5);
      line(elbow, tip, "claw", 2.5);
      line([W + 42, y, side * 7], [W + 32, y, side * 10], "grip", 2);
    }
  return pts;
}

export function HeroRov() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [W, H] = [340, 260];
    const LOCK = 160; // px of drag before it locks
    const B = 90; // bleed around the box, so assembling particles never hit an edge
    const area = canvas.parentElement!;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = (W + B * 2) * dpr;
    canvas.height = (H + B * 2) * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, B * dpr, B * dpr);
    const pts = model();
    // opens as an isometric view from above (negative pitch looks down)
    let yaw = -Math.PI / 4;
    let pitch = -Math.atan(Math.SQRT1_2);
    let spin = 0.00025;
    // x, y: last pointer position; fromX, fromY: where the drag began
    let drag: { x: number; y: number; fromX: number; fromY: number; locked: boolean } | null = null;
    const mouse = { x: -999, y: -999 };
    let raf = 0;
    let born = 0;
    let last = 0;
    let colors: Record<Kind, string>;
    const theme = () => {
      const s = getComputedStyle(document.documentElement);
      const v = (n: string) => s.getPropertyValue(n).trim();
      colors = { frame: v("--muted"), thruster: v("--accent"), prop: v("--foreground"), panel: "#d6246f", tube: v("--faint"), claw: v("--foreground"), grip: "#e8b21a" };
      if (reduce) draw(5000);
    };

    function draw(now: number) {
      born ||= now;
      const dt = Math.min(50, now - (last || now));
      last = now;
      if (!drag && !reduce && now - born > 4000) { // hold the opening view a moment
        yaw += spin * dt;
        spin += (0.00025 - spin) * 0.02;
      }
      const t = reduce ? 1 : Math.min(1, (now - born) / 1600);
      const ease = 1 - (1 - t) ** 3;
      ctx.clearRect(-B, -B, W + B * 2, H + B * 2);
      const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      for (const p of pts) {
        let at = p.at;
        if (p.hub && p.axis && !reduce) {
          // Rodrigues rotation of the blade about its thruster axis
          const r = add(at, p.hub, -1);
          const a = now * 0.012;
          const c = cross(p.axis, r);
          const d = (p.axis[0] * r[0] + p.axis[1] * r[1] + p.axis[2] * r[2]) * (1 - Math.cos(a));
          at = add(p.hub, [0, 1, 2].map((i) => r[i] * Math.cos(a) + c[i] * Math.sin(a) + p.axis![i] * d) as V);
        }
        const x = at[0] * cy - at[2] * sy;
        const z0 = at[0] * sy + at[2] * cy;
        const y = at[1] * cp + z0 * sp;
        const z = z0 * cp - at[1] * sp;
        const k = 460 / (460 + z);
        const hx = W / 2 + x * k * 1.28;
        const hy = H / 2 + y * k * 1.28;
        // spring offset from home, pushed by the pointer
        const dx = hx + p.sx - mouse.x;
        const dy = hy + p.sy - mouse.y;
        const d = Math.hypot(dx, dy);
        if (t === 1 && d < 42) {
          p.vx += (dx / (d || 1)) * (1 - d / 42) * 3;
          p.vy += (dy / (d || 1)) * (1 - d / 42) * 3;
        }
        if (t === 1) {
          p.vx = (p.vx - p.sx * 0.05) * 0.84;
          p.vy = (p.vy - p.sy * 0.05) * 0.84;
          p.sx += p.vx;
          p.sy += p.vy;
        }
        const s = (p.kind === "panel" || p.kind === "grip" ? 3 : p.kind === "frame" || p.kind === "claw" ? 2.4 : 2.1) * k;
        ctx.globalAlpha = Math.max(0.2, Math.min(1, k * k * 1.05 - 0.15)) * ease;
        ctx.fillStyle = colors[p.kind];
        const off = t === 1 ? 1 : 1 - ease;
        ctx.fillRect(hx + p.sx * off - s / 2, hy + p.sy * off - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    }
    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    const local = (e: PointerEvent) => {
      const r = area.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * W;
      mouse.y = ((e.clientY - r.top) / r.height) * H;
    };
    const move = (e: PointerEvent) => {
      if (reduce && !drag) return;
      local(e);
      if (!drag) return;
      const dx = e.clientX - drag.x;
      yaw += dx * 0.009;
      pitch = Math.max(-1.2, Math.min(1.2, pitch - (e.clientY - drag.y) * 0.009));
      spin = dx * 0.0004;
      drag.x = e.clientX;
      drag.y = e.clientY;
      // drag far enough and it stays in drag mode after the button is let go
      if (!drag.locked && e.pointerType === "mouse" && Math.hypot(drag.x - drag.fromX, drag.y - drag.fromY) > LOCK) {
        drag.locked = true;
        setLocked(true);
      }
      if (reduce) draw(5000);
    };
    const release = () => {
      drag = null;
      setLocked(false);
    };
    const down = (e: PointerEvent) => {
      if (drag?.locked) return release(); // clicking the figure lets go
      drag = { x: e.clientX, y: e.clientY, fromX: e.clientX, fromY: e.clientY, locked: false };
      area.setPointerCapture(e.pointerId);
    };
    const up = () => {
      if (!drag?.locked) drag = null;
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && drag && release();
    const leave = () => (mouse.x = mouse.y = -999);
    addEventListener("pointermove", move);
    addEventListener("keydown", escape);
    area.addEventListener("pointerdown", down);
    area.addEventListener("pointerup", up);
    area.addEventListener("pointercancel", release);
    area.addEventListener("pointerleave", leave);
    theme();
    const watch = new MutationObserver(theme);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    if (!reduce) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      removeEventListener("pointermove", move);
      removeEventListener("keydown", escape);
      release();
      area.removeEventListener("pointerdown", down);
      area.removeEventListener("pointerup", up);
      area.removeEventListener("pointercancel", release);
      area.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div>
      <div
        role="img"
        aria-label="Interactive model of the underwater ROV. Drag to rotate."
        className="relative h-[260px] w-[340px] cursor-grab touch-none active:cursor-grabbing"
      >
        <canvas
          ref={ref}
          data-live
          className="pointer-events-none absolute -top-[90px] -left-[90px] h-[440px] w-[520px] max-w-none"
        />
      </div>
      <p className="tag mt-1 text-center">{locked ? "click the figure to let go" : "drag to rotate"}</p>
    </div>
  );
}
