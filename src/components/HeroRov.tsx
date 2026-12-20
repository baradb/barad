"use client";

import { useEffect, useRef, useState } from "react";

/**
 * An interactive wireframe of Barad's underwater ROV, built from CSS 3D edges in
 * a preserve-3d scene. Drag (mouse or touch) to orbit; it idles with a slow spin
 * until you grab it, and resumes a moment after you let go. Blueprint look: thin
 * accent edges, four thruster rings, a sealed centre cylinder. Reduced-motion
 * stops the idle spin but keeps dragging.
 *
 * The frame is a box (W×H×D). Edges are absolutely-positioned 1px bars rotated
 * into place; this stays light and themeable (stroke = currentColor = --accent).
 */

const W = 150; // box width  (x)
const H = 60; // box height (y)
const D = 110; // box depth  (z)

// Eight corners of the box, centred at origin.
const hw = W / 2;
const hh = H / 2;
const hd = D / 2;
type P = [number, number, number];
const corners: P[] = [
  [-hw, -hh, -hd],
  [hw, -hh, -hd],
  [hw, -hh, hd],
  [-hw, -hh, hd], // top
  [-hw, hh, -hd],
  [hw, hh, -hd],
  [hw, hh, hd],
  [-hw, hh, hd], // bottom
];
// 12 edges of the box as corner-index pairs.
const boxEdges: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 0], // top
  [4, 5], [5, 6], [6, 7], [7, 4], // bottom
  [0, 4], [1, 5], [2, 6], [3, 7], // struts
];

/** A single straight edge between two 3D points, drawn as a thin bar. */
function Edge({ a, b, w = 2 }: { a: P; b: P; w?: number }) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  // Rotate the X axis to point from a to b: yaw then pitch.
  const yaw = Math.atan2(dx, dz) * (180 / Math.PI);
  const pitch = -Math.asin(dy / (len || 1)) * (180 / Math.PI);
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const mz = (a[2] + b[2]) / 2;
  return (
    <span
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: `${len}px`,
        height: `${w}px`,
        background: "currentColor",
        borderRadius: "2px",
        transformStyle: "preserve-3d",
        transform: `translate3d(${mx}px, ${my}px, ${mz}px) translate(-50%, -50%) rotateY(${yaw}deg) rotateX(${pitch}deg)`,
      }}
    />
  );
}

/** A flat ring (thruster) as a real bordered circle, placed and oriented in 3D. */
function Ring({ pos, r = 15, face = "y" }: { pos: P; r?: number; face?: "y" | "z" | "x" }) {
  // face "y": lies flat; "z": faces front/back; "x": faces left/right.
  const orient = face === "y" ? "rotateX(90deg)" : face === "x" ? "rotateY(90deg)" : "";
  return (
    <span
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: `${r * 2}px`,
        height: `${r * 2}px`,
        marginLeft: `${-r}px`,
        marginTop: `${-r}px`,
        border: "1.6px solid currentColor",
        borderRadius: "50%",
        transformStyle: "preserve-3d",
        transform: `translate3d(${pos[0]}px, ${pos[1]}px, ${pos[2]}px) ${orient}`,
      }}
    />
  );
}

/**
 * A flat filled rectangular panel in 3D (the magenta buoyancy boards on top). Lies
 * in the X–Z plane at height y, centred at (x, z), sized pw × pd.
 */
function Panel({
  x,
  y,
  z,
  pw,
  pd,
  color,
}: {
  x: number;
  y: number;
  z: number;
  pw: number;
  pd: number;
  color: string;
}) {
  return (
    <span
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: `${pw}px`,
        height: `${pd}px`,
        marginLeft: `${-pw / 2}px`,
        marginTop: `${-pd / 2}px`,
        background: color,
        border: "1px solid rgba(0,0,0,0.25)",
        transformStyle: "preserve-3d",
        transform: `translate3d(${x}px, ${y}px, ${z}px) rotateX(90deg)`,
      }}
    />
  );
}

/** A thruster: a ring with a small hub and cross blades, oriented like a Ring.
 *  `yaw` adds an extra rotation about the vertical axis (for 45°-vectored mounts). */
function Thruster({
  pos,
  r = 12,
  face = "y",
  yaw = 0,
}: {
  pos: P;
  r?: number;
  face?: "y" | "z" | "x";
  yaw?: number;
}) {
  const base = face === "y" ? "rotateX(90deg)" : face === "x" ? "rotateY(90deg)" : "";
  const orient = `rotateY(${yaw}deg) ${base}`;
  return (
    <span
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: `${r * 2}px`,
        height: `${r * 2}px`,
        marginLeft: `${-r}px`,
        marginTop: `${-r}px`,
        transformStyle: "preserve-3d",
        transform: `translate3d(${pos[0]}px, ${pos[1]}px, ${pos[2]}px) ${orient}`,
      }}
    >
      {/* outer duct */}
      <span style={{ position: "absolute", inset: 0, border: "1.6px solid currentColor", borderRadius: "50%" }} />
      {/* hub */}
      <span
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: `${r * 0.5}px`,
          height: `${r * 0.5}px`,
          margin: `${-r * 0.25}px 0 0 ${-r * 0.25}px`,
          border: "1.4px solid currentColor",
          borderRadius: "50%",
        }}
      />
      {/* three blades */}
      {[0, 60, 120].map((deg) => (
        <span
          key={deg}
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: `${r * 1.7}px`,
            height: "1.2px",
            marginLeft: `${-r * 0.85}px`,
            background: "currentColor",
            opacity: 0.8,
            transform: `rotate(${deg}deg)`,
          }}
        />
      ))}
    </span>
  );
}

export function HeroRov() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const rot = useRef({ x: -18, y: -28 });
  const vel = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);
  const lastIdle = useRef(0);
  const [grabbed, setGrabbed] = useState(false);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;

    function frame(now: number) {
      last ||= now;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (!dragging.current) {
        // momentum from a fling
        rot.current.y += vel.current.y * dt;
        rot.current.x += vel.current.x * dt;
        vel.current.x *= 0.94;
        vel.current.y *= 0.94;
        // resume idle spin ~1.2s after release when nearly still
        if (!reduce && now - lastIdle.current > 1200 && Math.abs(vel.current.y) < 4) {
          rot.current.y += 10 * dt;
        }
      }
      // keep pitch sane
      rot.current.x = Math.max(-80, Math.min(80, rot.current.x));
      if (scene) {
        scene.style.transform = `rotateX(${rot.current.x}deg) rotateY(${rot.current.y}deg)`;
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  function onPointerDown(e: React.PointerEvent) {
    dragging.current = true;
    setGrabbed(true);
    vel.current = { x: 0, y: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!dragging.current) return;
    const dx = e.movementX;
    const dy = e.movementY;
    rot.current.y += dx * 0.5;
    rot.current.x -= dy * 0.5;
    vel.current.y = dx * 0.5 * 60 * 0.016 * 4; // carry a little momentum
    vel.current.x = -dy * 0.5 * 60 * 0.016 * 4;
  }
  function onPointerUp() {
    dragging.current = false;
    setGrabbed(false);
    lastIdle.current = performance.now();
  }

  return (
    <div
      className="relative select-none"
      style={{ perspective: "720px", touchAction: "none", cursor: grabbed ? "grabbing" : "grab" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      role="img"
      aria-label="Interactive wireframe of the underwater ROV. Drag to rotate."
    >
      <div
        className="mx-auto"
        style={{ width: "100%", height: "200px", display: "grid", placeItems: "center" }}
      >
        <div
          ref={sceneRef}
          className="text-accent"
          style={{
            transformStyle: "preserve-3d",
            transform: "rotateX(-18deg) rotateY(-28deg)",
            width: 0,
            height: 0,
          }}
        >
          {boxEdges.map(([i, j], k) => (
            <Edge key={`e${k}`} a={corners[i]} b={corners[j]} />
          ))}

          {/* extra extrusion crossbars so the frame reads as aluminium rail, not a bare box */}
          <Edge a={[-hw, 0, -hd]} b={[-hw, 0, hd]} w={1.4} />
          <Edge a={[hw, 0, -hd]} b={[hw, 0, hd]} w={1.4} />
          <Edge a={[-hw, 0, -hd]} b={[hw, 0, -hd]} w={1.4} />
          <Edge a={[-hw, 0, hd]} b={[hw, 0, hd]} w={1.4} />
          {/* mid uprights along the long sides */}
          <Edge a={[0, -hh, -hd]} b={[0, hh, -hd]} w={1.4} />
          <Edge a={[0, -hh, hd]} b={[0, hh, hd]} w={1.4} />

          {/* two magenta buoyancy panels on top, running front-to-back */}
          <Panel x={-34} y={-hh - 4} z={0} pw={34} pd={D - 8} color="#c0266e" />
          <Panel x={34} y={-hh - 4} z={0} pw={34} pd={D - 8} color="#c0266e" />

          {/* horizontal sealed electronics cylinder across the middle */}
          <Ring pos={[-hw + 20, 4, 0]} r={16} face="x" />
          <Ring pos={[hw - 20, 4, 0]} r={16} face="x" />
          <Ring pos={[-hw + 30, 4, 0]} r={16} face="x" />
          <Ring pos={[hw - 30, 4, 0]} r={16} face="x" />
          <Edge a={[-hw + 20, -12, 0]} b={[hw - 20, -12, 0]} w={1.4} />
          <Edge a={[-hw + 20, 20, 0]} b={[hw - 20, 20, 0]} w={1.4} />
          <Edge a={[-hw + 20, 4, -16]} b={[hw - 20, 4, -16]} w={1.4} />
          <Edge a={[-hw + 20, 4, 16]} b={[hw - 20, 4, 16]} w={1.4} />
          {/* end caps + a tether run exiting the back */}
          <Edge a={[-hw + 20, -12, 0]} b={[-hw + 20, 20, 0]} w={1.6} />
          <Edge a={[hw - 20, -12, 0]} b={[hw - 20, 20, 0]} w={1.6} />
          <Edge a={[hw - 20, 4, 0]} b={[hw + 10, -6, -hd + 6]} w={1.4} />

          {/* diagonal cross-bracing on the end faces for rigidity */}
          <Edge a={[-hw, -hh, -hd]} b={[-hw, hh, hd]} w={1} />
          <Edge a={[hw, -hh, -hd]} b={[hw, hh, hd]} w={1} />

          {/* TWO vertical thrusters on top, facing up (depth control), sitting in the
             open channel between the two buoyancy panels */}
          <Thruster pos={[0, -hh - 2, -28]} r={13} face="y" />
          <Thruster pos={[0, -hh - 2, 28]} r={13} face="y" />

          {/* FOUR corner thrusters, each vectored 45° from the sides (horizontal drive).
             face "z" stands them upright facing front/back; yaw ±45 angles them out. */}
          <Thruster pos={[-hw + 4, 4, -hd + 4]} r={12} face="z" yaw={45} />
          <Thruster pos={[hw - 4, 4, -hd + 4]} r={12} face="z" yaw={-45} />
          <Thruster pos={[-hw + 4, 4, hd - 4]} r={12} face="z" yaw={-45} />
          <Thruster pos={[hw - 4, 4, hd - 4]} r={12} face="z" yaw={45} />

          {/* mounting brackets tying the corner thrusters to the frame */}
          <Edge a={[-hw, hh, -hd]} b={[-hw + 8, 6, -hd + 8]} w={1.2} />
          <Edge a={[hw, hh, -hd]} b={[hw - 8, 6, -hd + 8]} w={1.2} />
          <Edge a={[-hw, hh, hd]} b={[-hw + 8, 6, hd - 8]} w={1.2} />
          <Edge a={[hw, hh, hd]} b={[hw - 8, 6, hd - 8]} w={1.2} />

          {/* front camera/sensor pod */}
          <Ring pos={[0, 16, hd]} r={6} face="z" />
          <Edge a={[-8, 24, hd]} b={[8, 24, hd]} w={2.5} />
        </div>
      </div>
      <p className="tag pointer-events-none mt-1 text-center opacity-70">drag to rotate</p>
    </div>
  );
}
