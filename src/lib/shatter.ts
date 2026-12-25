import { domToCanvas } from "modern-screenshot";

/**
 * Theme swap: the screen breaks into square pixels that spiral into a black hole
 * on the toggle. The new theme is flipped live underneath, so it shows exactly
 * where pixels have left. WebGL, because it moves ~20k pixels per frame.
 */

const TILE = 8; // css px per pixel block
const DURATION = 1500; // ms

// highp in both shaders: shared uniforms must match or the program won't link.
const VERT = `
precision highp float;
attribute vec3 a_cell; // column, row, random
uniform vec2 u_res, u_hole;
uniform float u_dpr, u_t, u_maxd, u_tile;
varying vec2 v_cell;
varying float v_pull, v_flash;
void main() {
  vec2 v = (a_cell.xy + 0.5) * u_tile - u_hole;
  float r0 = length(v);
  // a wave: pixels nearest the hole break first
  float delay = r0 / u_maxd * 0.56 + a_cell.z * 0.07;
  float l = clamp((u_t - delay) / 0.36, 0.0, 1.0);
  float crack = smoothstep(0.0, 0.22, l);
  float e = pow(l, 2.6); // gravity: slow, then violent
  float r = r0 * (1.0 - e); // only ever inward: pushing out made the page lurch left
  // swirl turns toward the toggle's side, so nothing drifts left on the way in
  float ang = atan(v.y, v.x) - e * e * 2.4;
  vec2 pos = u_hole + vec2(cos(ang), sin(ang)) * r;
  float size = u_tile * (1.0 - 0.2 * crack) * (1.0 - 0.8 * e);
  v_cell = a_cell.xy;
  v_pull = e;
  v_flash = smoothstep(-0.05, 0.0, u_t - delay) * (1.0 - smoothstep(0.0, 0.2, l));
  vec2 clip = pos / u_res * 2.0 - 1.0;
  gl_Position = l >= 1.0 ? vec4(2.0, 2.0, 0.0, 1.0) : vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = size * u_dpr;
}`;

const FRAG = `
precision highp float;
uniform sampler2D u_shot;
uniform vec2 u_res;
uniform vec3 u_accent;
uniform float u_tile;
varying vec2 v_cell;
varying float v_pull, v_flash;
void main() {
  vec3 c = texture2D(u_shot, (v_cell + gl_PointCoord) * u_tile / u_res).rgb;
  c = mix(c, u_accent, clamp(v_pull * 1.1 + v_flash * 0.45, 0.0, 1.0));
  c += vec3(smoothstep(0.55, 1.0, v_pull) * 0.5); // white hot at the horizon
  gl_FragColor = vec4(c, 1.0);
}`;

/* ---------- screen capture ---------- */

type Shot = { key: string; at: number; promise: Promise<HTMLCanvasElement | null> };
let cached: Shot | null = null;

const viewKey = () =>
  [document.documentElement.className, scrollX, scrollY, innerWidth, innerHeight].join("|");

/** Canvases are left out of the DOM clone, so their pixels are painted in here. */
function drawCanvases(ctx: CanvasRenderingContext2D, layer: "under" | "over") {
  if (layer === "under") {
    const bg = document.querySelector<HTMLCanvasElement>("canvas[data-pixel-bg]");
    if (bg) ctx.drawImage(bg, 0, 0, innerWidth, innerHeight);
    return;
  }
  ctx.save();
  // never paint scrolled content over the stuck header
  const top = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
  ctx.beginPath();
  ctx.rect(0, top, innerWidth, innerHeight - top);
  ctx.clip();
  for (const c of document.querySelectorAll<HTMLCanvasElement>("canvas[data-live]")) {
    const r = c.getBoundingClientRect();
    if (!c.width || !r.width || r.bottom < 0 || r.top > innerHeight) continue;
    ctx.imageSmoothingEnabled = !c.className.includes("pixelated");
    ctx.drawImage(c, r.left, r.top, r.width, r.height);
  }
  ctx.restore();
}

async function capture(): Promise<HTMLCanvasElement | null> {
  const w = innerWidth;
  const h = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const y = scrollY;

  // Stuck elements have to be pushed back down inside the unscrolled clone.
  const pinned = [...document.querySelectorAll<HTMLElement>("header, [data-pin-candidate]")].filter(
    (el) => ["fixed", "sticky"].includes(getComputedStyle(el).position),
  );
  pinned.forEach((el) => el.setAttribute("data-pin", ""));
  // Centred columns get their real position written down, so the clone cannot
  // re-solve `margin: auto` differently and slide the page sideways.
  const centred = [...document.querySelectorAll<HTMLElement>(".mx-auto")].map((el) => {
    const before = el.style.cssText;
    const { marginLeft, width } = getComputedStyle(el);
    Object.assign(el.style, { marginLeft, marginRight: "0px", width });
    return () => (el.style.cssText = before);
  });

  try {
    const content = await domToCanvas(document.body, {
      width: w,
      height: h,
      scale: dpr,
      timeout: 1200,
      style: { transform: `translateY(${-y}px)`, margin: "0" },
      filter: (node) => {
        if (!(node instanceof Element)) return true;
        if (node.matches("canvas, script, nextjs-portal, [data-no-capture]")) return false;
        // Anything wholly below the fold is never seen; skipping it halves the wait
        // without moving what is above it.
        const box = node.getBoundingClientRect();
        return !(box.height > 0 && box.top > h);
      },
      onCloneNode: (clone) => {
        (clone as Element)
          .querySelectorAll<HTMLElement>("[data-pin]")
          .forEach((el) => (el.style.translate = `0 ${y}px`));
      },
    });
    const out = document.createElement("canvas");
    out.width = content.width;
    out.height = content.height;
    const ctx = out.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = getComputedStyle(document.documentElement).backgroundColor;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.scale(out.width / w, out.height / h);
    drawCanvases(ctx, "under");
    ctx.drawImage(content, 0, 0, w, h);
    drawCanvases(ctx, "over");
    return out;
  } catch {
    return null;
  } finally {
    pinned.forEach((el) => el.removeAttribute("data-pin"));
    centred.forEach((restore) => restore());
  }
}

/** Capture ahead of the click (hover / press / focus) so the break is instant. */
export function primeShot() {
  const key = viewKey();
  if (cached && cached.key === key && performance.now() - cached.at < 3000) return cached.promise;
  cached = { key, at: performance.now(), promise: capture() };
  return cached.promise;
}

/* ---------- the black hole ---------- */

function makeHole(x: number, y: number) {
  const el = (css: string) => {
    const d = document.createElement("div");
    d.dataset.noCapture = "";
    d.style.cssText = `position:fixed;left:${x}px;top:${y}px;border-radius:50%;pointer-events:none;translate:-50% -50%;${css}`;
    document.body.appendChild(d);
    return d;
  };
  const disk = el(
    "z-index:9999;width:58px;height:58px;filter:blur(0.6px);" +
      "background:conic-gradient(from 0deg,transparent,var(--accent),#fff,transparent 45%,var(--accent) 70%,transparent);" +
      "mask:radial-gradient(circle,transparent 17px,#000 19px,transparent 29px);",
  );
  const core = el(
    "z-index:10000;width:34px;height:34px;background:#000;" +
      "box-shadow:0 0 0 1px #fff,0 0 9px 2px var(--accent),0 0 24px 4px var(--accent);",
  );
  const open = [{ scale: 0 }, { scale: 1 }];
  const ease = "cubic-bezier(0.34,1.5,0.5,1)";
  core.animate(open, { duration: 320, easing: ease, fill: "both" });
  disk.animate(open, { duration: 420, easing: ease, fill: "both" });
  const spinning = disk.animate([{ rotate: "0deg" }, { rotate: "360deg" }], {
    duration: 520,
    iterations: Infinity,
  });
  // a large start time keeps playback valid when it runs backwards
  spinning.currentTime = 520_000;
  const spin = (dir: number) => spinning.updatePlaybackRate(dir);

  const remove = () => {
    core.remove();
    disk.remove();
  };
  /** Snap shut, then send out one thin shockwave. */
  const collapse = async () => {
    const shut = { duration: 240, easing: "cubic-bezier(0.5,-0.6,0.9,0.4)", fill: "forwards" } as const;
    disk.animate([{ scale: 1.2 }, { scale: 0 }], shut);
    await core.animate([{ scale: 1 }, { scale: 0 }], shut).finished.catch(() => {});
    remove();
    const ring = el("z-index:9999;width:28px;height:28px;border:1.5px solid var(--accent);");
    ring
      .animate(
        [
          { scale: 0.2, opacity: 1 },
          { scale: 7, opacity: 0 },
        ],
        { duration: 480, easing: "cubic-bezier(0.1,0.8,0.2,1)", fill: "forwards" },
      )
      .finished.finally(() => ring.remove());
  };
  return { spin, collapse };
}

/* ---------- the shatter ---------- */

function cssRgb(value: string): [number, number, number] {
  const c = document.createElement("canvas").getContext("2d");
  if (!c) return [0.4, 0.45, 1];
  c.fillStyle = value;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

function createField(shot: HTMLCanvasElement, hx: number, hy: number) {
  const w = innerWidth;
  const h = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  canvas.dataset.noCapture = "";
  canvas.dataset.shatter = "";
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:9998;pointer-events:none;`;
  const gl = canvas.getContext("webgl", { antialias: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("shatter:", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  const cols = Math.ceil(w / TILE);
  const rows = Math.ceil(h / TILE);
  const cells = new Float32Array(cols * rows * 3);
  for (let y = 0, i = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells[i++] = x;
      cells[i++] = y;
      cells[i++] = Math.random();
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, cells, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "a_cell");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, shot);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const u = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform2f(u("u_res"), w, h);
  gl.uniform2f(u("u_hole"), hx, hy);
  gl.uniform1f(u("u_dpr"), dpr);
  gl.uniform1f(u("u_tile"), TILE);
  gl.uniform1f(u("u_maxd"), Math.hypot(Math.max(hx, w - hx), Math.max(hy, h - hy)));
  gl.uniform3fv(u("u_accent"), cssRgb(getComputedStyle(document.documentElement).getPropertyValue("--accent")));
  const time = u("u_t");
  gl.viewport(0, 0, canvas.width, canvas.height);

  return {
    canvas,
    draw(t: number) {
      gl.uniform1f(time, t);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, cols * rows);
    },
    dispose() {
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/**
 * Run the swap. `flip` changes the theme. Returns `reverse`: calling it mid-way
 * turns the pixels round where they are and pulls them back into the old screen;
 * calling it again sends them into the hole once more.
 */
export function shatterSwap(hx: number, hy: number, flip: () => void, done: () => void) {
  const root = document.documentElement;
  const shotPromise = primeShot();
  const hole = makeHole(hx, hy);
  let field: ReturnType<typeof createField> = null;
  let flipped = false;
  let over = false;
  let dir = 1; // 1 = into the hole, -1 = back out
  let raf = 0;

  const doFlip = () => {
    flipped = !flipped;
    root.classList.add("theme-swapping"); // no colour fades under the pixels
    flip();
    cached = null;
  };
  const end = () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    // Forwards ends in the new theme, backwards in the old one.
    if (flipped !== dir > 0) doFlip();
    field?.dispose();
    void hole.collapse();
    // let the style change land before transitions come back
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-swapping")));
    done();
  };

  const timeout = new Promise<null>((r) => setTimeout(() => r(null), 1500));
  void Promise.race([shotPromise, timeout]).then((shot) => {
    if (over) return;
    field = shot ? createField(shot, hx, hy) : null;
    if (!field) return end();
    field.draw(0);
    document.body.appendChild(field.canvas); // old screen covers the page...
    doFlip(); // ...so the new theme goes live unseen
    let t = 0;
    let last = 0;
    const frame = (now: number) => {
      t += last ? ((now - last) / DURATION) * dir : 0;
      last = now;
      if (t >= 1 || (dir < 0 && t <= 0)) return end();
      field!.draw(t);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });

  return () => {
    if (over) return;
    dir = -dir;
    hole.spin(dir);
    if (!field) end(); // second click before anything broke: call it off
  };
}
