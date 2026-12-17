// Field Instruments · kinetic diagrams for the web
// A single, side-effect-only ES module. Importing it on a server is a no-op.
const { sin, cos, exp, PI, abs, min, max, round } = Math;
const TAU = PI * 2;
const clamp = (v, lo = 0, hi = 1) => min(hi, max(lo, v));

function dot(c, x, y, radius, color) {
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  c.fillStyle = color;
  c.fill();
}

function halo(c, x, y, radius, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

function pin(c, x, y, radius = 4) {
  halo(c, x, y, radius * 5, "#ff7f2480");
  dot(c, x, y, radius + 0.7, "#d7501b");
  dot(c, x, y, radius, "#ff953d");
  dot(c, x, y - 0.4, radius * 0.63, "#ffcc73");
}

function grid(c, w, h) {
  c.fillStyle = "#05152c";
  c.fillRect(0, 0, w, h);
  halo(c, 0.56 * w, 0.47 * h, 0.7 * w, "#0c437096");
  c.beginPath();
  const d = 40;
  for (let x = (w / 2) % d; x <= w; x += d) {
    c.moveTo(x, 0);
    c.lineTo(x, h);
  }
  for (let y = (h / 2) % d; y <= h; y += d) {
    c.moveTo(0, y);
    c.lineTo(w, y);
  }
  c.strokeStyle = "#659cd82b";
  c.lineWidth = 0.6;
  c.stroke();
  c.beginPath();
  for (let x = (w / 2) % d; x <= w; x += d) {
    for (let y = (h / 2) % d; y <= h; y += d) {
      c.moveTo(x - 1, y);
      c.lineTo(x + 1, y);
    }
  }
  c.strokeStyle = "#8cccf744";
  c.lineWidth = 1;
  c.stroke();
}

// A family of streams projected onto the same plane. The longitudinal
// functions are shared by all curves so the pointer cost stays bounded.
function weave(c, w, h, state) {
  const { x: px, y: py, intensity } = state;
  const count = 150;
  const samples = [];
  const dy = (py - 0.5) * intensity;
  const dx = (px - 0.5) * intensity;
  for (let i = -1; i <= count + 1; i++) {
    const x = i / count;
    const influence = intensity * exp(-((x - px) ** 2) * 23);
    const angle = TAU * (x + 0.04 + 0.048 * dx + 0.065 * influence);
    const center = 0.48 + 0.082 * sin(7.6 * x - 1.2) + 0.08 * (x - 0.5);
    samples.push({
      x: w * x,
      center: h * (center + 0.5 * (py - center) * influence),
      tilt: h * (0.32 * cos(angle) + 0.06 * dy),
      bend: h * (0.11 + 0.16 * dy) * sin(angle + 0.3),
      ripple: h * 0.019 * sin(2.2 * angle),
    });
  }
  function yAt(t, a, b, d) {
    return t.center + a * t.tilt + b * t.bend + d * t.ripple;
  }
  function trace(a, color, width) {
    const b = sin(a * PI);
    const d = cos(a * TAU);
    c.beginPath();
    for (const t of samples) c.lineTo(t.x, yAt(t, a, b, d));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  c.globalCompositeOperation = "lighter";
  const n = 90;
  for (let i = -n; i <= n; i++) {
    const a = i / n;
    const alpha = 0.2 + 0.12 * (0.5 + 0.5 * cos(a * 14)) + 0.13 * abs(a);
    trace(a, "rgba(87,184,255," + alpha + ")", 0.58);
  }
  c.globalCompositeOperation = "source-over";
  for (const [a, x] of [
    [-0.52, 0.26],
    [0.36, 0.68],
  ]) {
    trace(a, "#e762253c", 3);
    trace(a, "#ff9e54", 0.95);
    const t = samples[round((x + 0.11 * dx) * count) + 1];
    pin(c, t.x, yAt(t, a, sin(a * PI), cos(a * TAU)), 4);
  }
}

// A repeatable seed keeps the individual paths stable between frames.
function randomSequence() {
  let seed = 93747;
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

const sparks = [
  [0.22, 0.14, 4.2],
  [0.36, 0.23, 2.3],
  [0.4, 0.045, 1.4],
  [0.8, 0.17, 2],
  [0.955, 0.26, 1.3],
  [0.845, 0.465, 3.4],
  [0.98, 0.44, 2.3],
  [0.84, 0.887, 1.7],
  [0.692, 0.828, 2.5],
  [0.546, 0.88, 1.4],
  [0.466, 0.64, 1.6],
  [0.288, 0.854, 5.9],
  [0.194, 0.81, 1.5],
  [0.094, 0.62, 1.7],
  [0.027, 0.72, 3.1],
];

function focusPair(c, w, h, state) {
  const r = randomSequence();
  const spread = () => r() + r() + r() - 1.5;
  const { x, y, intensity } = state;
  const dx = (x - 0.48) * intensity;
  const dy = (y - 0.5) * intensity;
  const left = w * (0.19 + 0.145 * dx);
  const right = w * (0.75 + 0.13 * dx);
  const low = h * (0.47 + dy * 0.34 + dx * 0.07);
  const high = h * (0.64 + dy * 0.26 - dx * 0.19);
  const length = right - left;
  c.fillStyle = "#011027";
  c.fillRect(0, 0, w, h);
  halo(c, 0.49 * w, 0.5 * h, w * 0.46, "#0e36664c");
  c.globalCompositeOperation = "lighter";
  // The fine filaments rise from the two foci in overlapping bundles.
  // Their colour is a function of distance along the drawing.
  const shades = [0.12, 0.195, 0.27, 0.42].map((alpha) => {
    const stops = c.createLinearGradient(left - 0.1 * w, 0, right + 0.1 * w, 0);
    for (const [t, col] of [
      [0, "43,141,245"],
      [0.09, "244,116,46"],
      [0.13, "254,80,4"],
      [0.19, "76,142,241"],
      [0.47, "49,157,255"],
      [0.77, "42,144,245"],
      [0.86, "244,91,23"],
      [0.9, "227,80,4"],
      [1, "52,143,244"],
    ]) {
      stops.addColorStop(t, "rgba(" + col + "," + alpha + ")");
    }
    return stops;
  });
  const points = 116;
  const stations = Array.from({ length: points + 1 }, (_, i) => {
    const t = i / points;
    const swell = sin(PI * t);
    const bend = sin(TAU * t);
    const lift = dy * 0.38 * swell * swell;
    return { t, swell, bend, lift };
  });
  for (let i = 0; i < 212; i++) {
    const sign = i % 2 === 0 ? 1 : -1;
    const drift = spread();
    const free = i % 5 === 0 || i % 7 === 0;
    const swing =
      sign * ((free ? 0.27 : 0.208) + drift * (free ? 0.33 : 0.122));
    const twist = 0.054 * spread() + 0.04 + dx * 0.091;
    const stagger = 0.091 * spread() + 0.01;
    const b = 0.081 * spread();
    const start = spread() * 1.8;
    const slope = spread() * 1.5;
    c.strokeStyle = shades[i % 9 === 0 ? 3 : free ? 0 : (i % 2) + 1];
    c.lineWidth = 0.3 + r() * 0.5;
    c.beginPath();
    for (const { t, swell, bend, lift } of stations) {
      const xx = t + stagger * swell + (free ? 0.135 : 0.04) * bend * drift;
      const yy =
        swell * (free ? 1 : swell) * swing +
        twist * bend +
        b * swell * bend +
        lift;
      c.lineTo(
        left + xx * length,
        low + t * (high - low) + h * yy + start * (1 - t) + slope * t,
      );
    }
    c.stroke();
  }
  // Open arms curl around the same anchor points as the filaments.
  for (const [xx, yy, sign] of [
    [left, low, -1],
    [right, high, 1],
  ]) {
    for (let i = 0; i < 176; i++) {
      const mode = i % 4;
      const tail = mode < 2 ? 1 : -1;
      const arc = spread();
      const bow = spread();
      const dist = mode === 3 ? 0.94 : 0.39;
      const phi =
        0.5 + 0.27 * dx + arc * 0.89 + tail * dist + (mode === 0 ? 0.4 : 0);
      const twist = 0.23 + bow * 0.75 + dy * 0.5;
      c.lineWidth = 0.3 + r() * 0.5;
      c.strokeStyle = shades[i % 11 === 0 ? 3 : i % 3];
      c.beginPath();
      c.moveTo(xx, yy);
      for (let j = 1; j <= 64; j++) {
        const t = j / 64;
        const a =
          phi +
          twist * (1 - exp(-3 * t)) -
          0.3 * cos(t * 4 + 0.1 * arc) +
          (i % 4 === 0 ? -1.1 : 0) * sin(t * 2.5 + 0.3) +
          0.72 * exp(-11 * t);
        const d = t * 0.72;
        c.lineTo(xx + sign * w * d * cos(a), yy + sign * h * d * 1.55 * sin(a));
      }
      c.stroke();
    }
  }
  c.globalCompositeOperation = "source-over";
  for (const [xx, yy] of [
    [left, low],
    [right, high],
  ]) {
    halo(c, xx, yy, 42, "#fa63126a");
    halo(c, xx, yy, 19, "#ff620086");
    halo(c, xx, yy, 7, "#ff9a17e7");
    halo(c, xx, yy, 4, "#fffbd1ee");
  }
  for (const [xx, yy, size] of sparks) {
    const strength = 0.03 + size * 0.009;
    const sx = w * (xx + dx * strength);
    const sy = h * (yy + dy * strength * 1.7);
    halo(c, sx, sy, 3 * size, "#ff66004a");
    dot(c, sx, sy, size, "#ff771b");
    halo(c, sx - size * 0.25, sy - size * 0.25, size, "#ffab58b0");
  }
}

// The path closes after one period. Staggering the phase opens up a
// stack of nearby 3:2 Lissajous figures while keeping the endpoints joined.
function orbit(c, w, h, state) {
  const { x, y, intensity } = state;
  const phase = (x - 0.5) * intensity * 1.4;
  const tilt = (y - 0.5) * intensity;
  const samples = 360;
  const span = min(w, h * 1.5);
  // Trigonometric addition lets the same longitudinal samples serve
  // every path. Only the phase offsets change from one path to the next.
  const aSin = new Float64Array(samples);
  const aCos = new Float64Array(samples);
  const bSin = new Float64Array(samples);
  const bCos = new Float64Array(samples);
  for (let i = 0; i < samples; i++) {
    const t = (i * TAU) / samples;
    aSin[i] = sin(2 * t + phase);
    aCos[i] = cos(2 * t + phase);
    bSin[i] = sin(3 * t);
    bCos[i] = cos(3 * t);
  }
  function trace(offset, color, width) {
    const ca = cos(0.5 * offset);
    const sa = sin(0.5 * offset);
    const cb = cos(-0.15 * offset);
    const sb = sin(-0.15 * offset);
    const k = 0.24 + offset * 0.15 + tilt * 0.4;
    c.beginPath();
    for (let i = 0; i < samples; i++) {
      const xx =
        aCos[i] * ca - aSin[i] * sa + 0.045 * (bCos[i] * cb - bSin[i] * sb);
      const yy =
        bSin[i] * cb + bCos[i] * sb + k * (aSin[i] * ca + aCos[i] * sa);
      c.lineTo(w * 0.5 + 0.4 * span * xx, h * 0.5 + 0.219 * span * yy);
    }
    c.closePath();
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  c.globalCompositeOperation = "lighter";
  for (let i = -48; i <= 48; i++) {
    trace(i / 48, "#5ebdff55", 0.58);
  }
  c.globalCompositeOperation = "source-over";
  trace(0.25, "#ff9e54", 1.2);
  for (const start of [0.7, 2.9, 4.95]) {
    const t = start + phase * 0.65 + tilt * 0.5;
    const a = 2 * t + phase + 0.5 * 0.25;
    const b = 3 * t - 0.25 * 0.15;
    pin(
      c,
      w * 0.5 + 0.4 * span * (cos(a) + 0.045 * cos(b)),
      h * 0.5 +
        0.219 * span * (sin(b) + (0.24 + 0.25 * 0.15 + tilt * 0.4) * sin(a)),
    );
  }
}

const rest = () => ({ x: 0.5, y: 0.5, intensity: 0 });
const reduced = "(prefers-reduced-motion: reduce)";

// Keep all lifecycle state local to a connected instance. A disconnected
// element can be reinserted without duplicating callbacks or canvases.
function mount(el, draw) {
  const root = el.shadowRoot || el.attachShadow({ mode: "open" });
  const css = document.createElement("style");
  css.textContent = `
    :host {
      display: block;
      position: relative;
      width: 100%;
      aspect-ratio: 3/2;
      overflow: hidden;
      background: #05152c;
    }
    :host([hidden]) { display: none }
    canvas {
      position: absolute;
      inset: 0;
      display: block;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }`;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  root.replaceChildren(css, canvas);
  const c = canvas.getContext("2d", { alpha: false });
  if (!c) return;

  const motion = window.matchMedia(reduced);
  const controller = new AbortController();
  const { signal } = controller;
  let request = 0;
  let visible = true;
  let previous = 0;
  let height = 0;
  let width = 0;
  let state = rest();
  let goal = rest();

  function dirty() {
    if (!signal.aborted && visible && !request)
      request = window.requestAnimationFrame(frame);
  }
  function frame(time) {
    request = 0;
    if (!visible || signal.aborted || !width || !height) return;
    const elapsed = previous ? time - previous : 32;
    // Bound pointer rendering to ~30 frames/s, including high-refresh displays.
    if (elapsed < 31) return dirty();
    previous = time;
    const alpha = 1 - exp(-min(elapsed, 50) / 110);
    let moving = false;
    for (const key of ["x", "y", "intensity"]) {
      const delta = goal[key] - state[key];
      if (abs(delta) < 0.001) state[key] = goal[key];
      else {
        state[key] += delta * alpha;
        moving = true;
      }
    }
    // Keep a uniform design scale as the container changes size.
    // Cap virtual height for extremely narrow containers.
    const h = min(1800, (600 * height) / width);
    c.save();
    c.setTransform(canvas.width / 600, 0, 0, canvas.height / h, 0, 0);
    if (draw === weave && el.hasAttribute("focus-pair")) {
      focusPair(c, 600, h, state);
    } else {
      grid(c, 600, h);
      draw(c, 600, h, state);
    }
    c.restore();
    if (moving) dirty();
  }
  function resize() {
    width = el.clientWidth;
    height = el.clientHeight;
    if (!width || !height) return;
    const ratio = min(
      window.devicePixelRatio || 1,
      2,
      1800 / width,
      1800 / height,
    );
    const pxWidth = max(1, round(width * ratio));
    const pxHeight = max(1, round(height * ratio));
    if (canvas.width !== pxWidth) canvas.width = pxWidth;
    if (canvas.height !== pxHeight) canvas.height = pxHeight;
    previous = 0;
    dirty();
  }
  function follow(event) {
    if (
      !visible ||
      motion.matches ||
      el.hasAttribute("still") ||
      !event.isPrimary
    )
      return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = clamp((event.clientX - rect.left) / rect.width);
    const y = clamp((event.clientY - rect.top) / rect.height);
    if (state.intensity === 0) {
      state.x = x;
      state.y = y;
    }
    goal = { x, y, intensity: 1 };
    dirty();
  }
  function settle() {
    goal = rest();
    dirty();
  }
  function reset() {
    state = rest();
    settle();
  }
  for (const event of ["pointerenter", "pointerdown", "pointermove"]) {
    el.addEventListener(event, follow, { signal, passive: true });
  }
  for (const event of ["pointerleave", "pointercancel"]) {
    el.addEventListener(event, settle, { signal, passive: true });
  }
  el.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerType !== "mouse") settle();
    },
    { signal, passive: true },
  );
  motion.addEventListener("change", reset, { signal });
  window.addEventListener("resize", resize, { signal, passive: true });

  const size = new ResizeObserver(resize);
  size.observe(el);
  const view = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (!visible) {
      window.cancelAnimationFrame(request);
      request = 0;
    }
    reset();
  });
  view.observe(el);
  resize();
  return {
    reset,
    disconnect() {
      controller.abort();
      size.disconnect();
      view.disconnect();
      window.cancelAnimationFrame(request);
    },
  };
}

if (typeof window !== "undefined" && window.customElements) {
  for (const [tag, draw] of [
    ["signal-weave", weave],
    ["phase-orbit", orbit],
  ]) {
    if (window.customElements.get(tag)) continue;
    window.customElements.define(
      tag,
      class extends HTMLElement {
        static observedAttributes = ["still", "focus-pair"];
        attributeChangedCallback() {
          this.instrument?.reset();
        }
        connectedCallback() {
          this.instrument?.disconnect();
          this.instrument = mount(this, draw);
        }
        disconnectedCallback() {
          this.instrument?.disconnect();
          this.instrument = undefined;
        }
      },
    );
  }
}
