"use client";

/**
 * A blueprint-style line schematic that nods to Barad's underwater ROV: an
 * extrusion frame with four thrusters and a sealed electronics cylinder. Drawn
 * in the accent as self-tracing strokes that idle with a slow float. Pure SVG,
 * no assets; it reads as a drafting sketch, not clip-art. Decorative only.
 */
export function HeroSchematic({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 240"
      fill="none"
      aria-hidden="true"
      className={`hero-schematic ${className}`}
      style={{ animation: "hero-float 9s ease-in-out infinite" }}
    >
      <defs>
        <style>{`
          .hs-line {
            stroke: var(--accent);
            stroke-width: 1.4;
            stroke-linecap: round;
            stroke-linejoin: round;
            stroke-dasharray: 600;
            stroke-dashoffset: 600;
            animation: draw-line 1.6s var(--ease-out) forwards;
          }
          .hs-2 { animation-delay: 0.25s; }
          .hs-3 { animation-delay: 0.5s; }
          .hs-4 { animation-delay: 0.75s; }
          .hs-dot { fill: var(--accent); opacity: 0; animation: fade-dot 0.5s ease forwards 1.4s; }
          @keyframes fade-dot { to { opacity: 1; } }
        `}</style>
      </defs>

      {/* isometric frame (top face) */}
      <path className="hs-line" d="M70 96 L170 60 L250 96 L150 132 Z" />
      {/* vertical struts */}
      <path className="hs-line hs-2" d="M70 96 L70 150" />
      <path className="hs-line hs-2" d="M170 60 L170 114" />
      <path className="hs-line hs-2" d="M250 96 L250 150" />
      <path className="hs-line hs-2" d="M150 132 L150 186" />
      {/* bottom face */}
      <path className="hs-line hs-3" d="M70 150 L170 114 L250 150 L150 186 Z" />

      {/* sealed electronics cylinder, centre */}
      <ellipse className="hs-line hs-3" cx="160" cy="123" rx="26" ry="11" />
      <path className="hs-line hs-3" d="M134 123 L134 150 M186 123 L186 150" />
      <ellipse className="hs-line hs-4" cx="160" cy="150" rx="26" ry="11" />

      {/* four thrusters (small rings) at the corners */}
      <circle className="hs-line hs-4" cx="60" cy="128" r="12" />
      <circle className="hs-dot" cx="60" cy="128" r="2.4" />
      <circle className="hs-line hs-4" cx="260" cy="128" r="12" />
      <circle className="hs-dot" cx="260" cy="128" r="2.4" />
      <circle className="hs-line hs-4" cx="150" cy="200" r="12" />
      <circle className="hs-dot" cx="150" cy="200" r="2.4" />
      <circle className="hs-line hs-4" cx="178" cy="78" r="12" />
      <circle className="hs-dot" cx="178" cy="78" r="2.4" />

      {/* dimension tick, bottom-left — the drafting detail */}
      <path className="hs-line hs-4" d="M40 214 L120 214 M40 210 L40 218 M120 210 L120 218" />
    </svg>
  );
}
