/**
 * Theme swap as a tide. Dark mode is under water: going dark, pixel water rises
 * over the page; going light, it drains away. The two screens are the browser's
 * own snapshots (View Transitions), so nothing on the page is redrawn or moved:
 * the dark one is simply clipped to whatever is below the waterline.
 */
const PX = 8; // css px per water pixel
const DURATION = 1500; // ms
const ROV = [".mmm..mmm.", "ffffffffff", "f.tt..tt.f", "fwffffff.f", "ffffffffff", "t........t"];
const ROV_COLOURS: Record<string, string> = { m: "#ff3d8b", f: "#dfe6fb", t: "#4f8cff", w: "#ffe9a0" };

/** Top of the water in each column, snapped to the pixel grid. */
function surface(fill: number, time: number, mouseX: number) {
  const w = innerWidth;
  const h = innerHeight;
  const eased = (1 - Math.cos(Math.PI * fill)) / 2;
  const level = h + 16 - eased * (h + 32); // just off screen, so it shows at once
  const amp = Math.sin(Math.PI * fill) * 34;
  return Array.from({ length: Math.ceil(w / PX) + 1 }, (_, i) => {
    const x = i * PX;
    const swell = Math.sin(x * 0.009 + time * 0.006) * amp + Math.sin(x * 0.027 - time * 0.009) * amp * 0.35;
    const wake = Math.exp(-(((x - mouseX) / 90) ** 2)) * amp * 1.4; // the pointer lifts the water
    return Math.round((level + swell - wake) / PX) * PX;
  });
}

const clipBelow = (tops: number[]) =>
  `path("M0 ${innerHeight + 90}V${tops[0]}${tops.map((y) => `V${y}h${PX}`).join("")}V${innerHeight + 90}Z")`;

/**
 * Run the swap. Returns `reverse`: calling it mid-way turns the tide round where
 * it is, and calling it again turns it back.
 */
export function tideSwap(toDark: boolean, flip: () => void, done: () => void) {
  const root = document.documentElement;
  const canvas = document.createElement("canvas");
  canvas.dataset.tide = "";
  canvas.style.cssText =
    "position:fixed;inset:0;width:100vw;height:100vh;z-index:9998;pointer-events:none;image-rendering:pixelated";
  const bubbles = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), v: 0.3 + Math.random() }));

  let flipped = false;
  let over = false;
  let ready = false;
  let dir = 1; // 1 = towards the new theme, -1 = back
  let raf = 0;
  let mouseX = -999;
  const move = (e: PointerEvent) => (mouseX = e.clientX);
  addEventListener("pointermove", move);

  const doFlip = () => {
    flipped = !flipped;
    flip();
  };
  // `t` is progress towards the new theme; water fill is how dark the screen is.
  const setWater = (t: number, time: number) => {
    const tops = surface(toDark ? t : 1 - t, time, mouseX);
    root.style.setProperty("--tide-clip", clipBelow(tops));
    return tops;
  };

  root.classList.add("theme-swapping", toDark ? "tide-rise" : "tide-drain");
  setWater(0, 0); // in place before the first frame, so nothing flashes

  const transition = document.startViewTransition(() => {
    if (over) return; // called off before the browser got here
    doFlip();
    document.body.appendChild(canvas);
  });

  const paint = (tops: number[], t: number, time: number) => {
    const w = innerWidth;
    const h = innerHeight;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, w, h);
    // Only the live layer can be drawn on: inside the water while it rises,
    // in the air above it while it drains.
    const side = toDark ? 1 : -1;
    const fade = Math.min(1, Math.sin(Math.PI * t) * 3);
    tops.forEach((y, i) => {
      const x = i * PX;
      const edge = toDark ? y : y - PX;
      ctx.globalAlpha = fade;
      ctx.fillStyle = "#e8f7ff";
      ctx.fillRect(x, edge, PX, PX);
      ctx.fillStyle = "#59c8ff";
      ctx.globalAlpha = 0.75 * fade;
      ctx.fillRect(x, edge + side * PX, PX, PX);
      ctx.globalAlpha = 0.4 * fade;
      if ((i + ((time / 90) | 0)) % 3) ctx.fillRect(x, edge + side * PX * 2, PX, PX);
      ctx.globalAlpha = 0.2 * fade;
      if (i % 2) ctx.fillRect(x, edge + side * PX * 4, PX, PX);
    });
    ctx.fillStyle = toDark ? "#bfe6ff" : "#2f7fc4";
    for (const b of bubbles) {
      const x = Math.round((b.x * w) / 4) * 4;
      const top = tops[Math.min(tops.length - 1, (x / PX) | 0)];
      const travel = (b.y + (time / 1400) * b.v) % 1;
      // bubbles rise to the surface; drips fall from the air onto it
      const y = toDark ? h - travel * (h - top) : travel * top;
      ctx.globalAlpha = 0.6 * fade;
      const s = b.v > 0.9 ? 6 : 3;
      ctx.fillRect(x, y, toDark ? s : 3, toDark ? s : s * 3);
    }
    if (toDark) {
      const x = t * (w + 200) - 100;
      const y = tops[Math.max(0, Math.min(tops.length - 1, ((x + 25) / PX) | 0))] + 44;
      ctx.globalAlpha = fade * 0.14;
      ctx.fillStyle = "#ffe9a0";
      for (let k = 0; k < 24; k++) ctx.fillRect(x + 50 + k * 8, y + 16 - k * 2, 8, 6 + k * 4);
      ctx.globalAlpha = fade;
      ROV.forEach((row, j) =>
        [...row].forEach((c, k) => {
          if (!ROV_COLOURS[c]) return;
          ctx.fillStyle = ROV_COLOURS[c];
          ctx.fillRect(x + k * 5, y + j * 5, 5, 5);
        }),
      );
    }
    ctx.globalAlpha = 1;
  };

  const end = () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    removeEventListener("pointermove", move);
    // Forwards ends in the new theme, backwards in the old one.
    if (flipped !== dir > 0) doFlip();
    canvas.remove();
    transition.skipTransition();
    transition.finished.finally(() => {
      root.classList.remove("theme-swapping", "tide-rise", "tide-drain");
      root.style.removeProperty("--tide-clip");
      done();
    });
  };

  transition.ready.then(
    () => {
      ready = true;
      let t = 0;
      let last = 0;
      const frame = (now: number) => {
        t += last ? (Math.min(50, now - last) / DURATION) * dir : 0;
        last = now;
        if (t >= 1 || (dir < 0 && t <= 0)) return end();
        paint(setWater(t, now), t, now);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    },
    () => end(), // the browser skipped it (hidden tab, resize)
  );

  return () => {
    if (over) return;
    dir = -dir;
    if (!ready) end(); // second click before anything moved: call it off
  };
}
