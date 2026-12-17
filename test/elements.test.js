import assert from "node:assert/strict";
import { test } from "node:test";

// A controlled, dependency-free drawing surface. We record geometry rather
// than assert on a particular OS's antialiasing of subpixel paths.
function harness(t) {
  const components = new Map();
  const frames = new Map();
  const media = Object.assign(new EventTarget(), { matches: false });
  const observers = {};
  let token = 0,
    time = 10;
  function tick() {
    const batch = [...frames.values()];
    frames.clear();
    time += 34;
    for (const cb of batch) cb(time);
  }
  function drain() {
    for (let i = 0; i < 70 && frames.size; i++) tick();
    assert.equal(frames.size, 0, "animation should settle");
  }
  const makeObserver = (key) =>
    class {
      constructor(cb) {
        this.cb = cb;
      }
      observe(el) {
        observers[key] = { el, notify: this.cb };
      }
      disconnect() {
        delete observers[key];
      }
    };
  class Element extends EventTarget {
    clientWidth = 600;
    clientHeight = 400;
    still = false;
    attachShadow() {
      return (this.shadowRoot = {
        replaceChildren(...nodes) {
          this.nodes = nodes;
        },
      });
    }
    hasAttribute(n) {
      return (n === "still" && this.still) || (n === "focus-pair" && this.pair);
    }
    getBoundingClientRect() {
      return {
        left: 10,
        top: 20,
        width: this.clientWidth,
        height: this.clientHeight,
      };
    }
  }
  class Surface {
    marks = [];
    fills = [];
    setAttribute(key, value) {
      this[key] = value;
    }
    getContext() {
      const self = this;
      return {
        createLinearGradient() {
          return { addColorStop() {} };
        },
        createRadialGradient() {
          return { addColorStop() {} };
        },
        save() {
          self.marks = [];
        },
        restore() {
          self.fills.push(self.marks.slice());
        },
        arc(x, y, r) {
          self.marks.push(x, y, r);
        },
        lineTo(x, y) {
          if (!Number.isFinite(x + y)) throw Error("non-finite point");
        },
        setTransform(...v) {
          assert.ok(v.every(Number.isFinite));
        },
        moveTo() {},
        beginPath() {},
        closePath() {},
        fill() {},
        stroke() {},
        fillRect() {},
      };
    }
  }
  const win = Object.assign(new EventTarget(), {
    devicePixelRatio: 3,
    customElements: {
      get: (n) => components.get(n),
      define(n, cls) {
        assert.ok(!components.has(n));
        components.set(n, cls);
      },
    },
    matchMedia(q) {
      assert.match(q, /reduced-motion/);
      return media;
    },
    requestAnimationFrame(fn) {
      frames.set(++token, fn);
      return token;
    },
    cancelAnimationFrame(id) {
      frames.delete(id);
    },
  });
  const globals = {
    window: win,
    HTMLElement: Element,
    ResizeObserver: makeObserver("size"),
    IntersectionObserver: makeObserver("view"),
    document: {
      createElement(key) {
        return key === "canvas" ? new Surface() : {};
      },
    },
  };
  Object.assign(globalThis, globals);
  t.after(() => {
    for (const key in globals) delete globalThis[key];
  });
  function pointer(el, type, kind = "mouse") {
    const e = Object.assign(new Event(type), {
      clientX: 157,
      clientY: 214,
      pointerType: kind,
      isPrimary: true,
    });
    el.dispatchEvent(e);
  }
  return { components, frames, observers, pointer, media, tick, drain };
}

test("server import works without DOM globals", async () => {
  await import("../field-instruments.js?server");
});

for (const tag of ["signal-weave", "phase-orbit"]) {
  test(
    tag + " responds to a pointer, respects motion settings and cleans up",
    async (t) => {
      const { components, observers, frames, pointer, media, drain, tick } =
        harness(t);
      await import("../field-instruments.js?test=" + tag);
      await import("../field-instruments.js?again=" + tag);
      assert.equal(components.size, 2);
      const el = new (components.get(tag))();
      el.connectedCallback();
      drain();
      const canvas = el.shadowRoot.nodes[1];
      const markers = () => canvas.fills.at(-1);
      assert.equal(canvas.width, 1200);
      assert.equal(canvas.height, 800);
      assert.equal(canvas["aria-hidden"], "true");
      const first = markers();
      assert.ok(first.length > 0);
      if (tag === "signal-weave") {
        el.pair = true;
        el.attributeChangedCallback();
        drain();
        const pair = markers();
        assert.notDeepEqual(pair, first);
        pointer(el, "pointermove");
        drain();
        assert.notDeepEqual(markers(), pair);
        pointer(el, "pointerleave");
        drain();
        assert.deepEqual(markers(), pair);
        el.pair = false;
        el.attributeChangedCallback();
        drain();
        assert.deepEqual(markers(), first);
      }
      for (let i = 0; i < 50; i++) pointer(el, "pointermove");
      assert.equal(frames.size, 1, "coalesced pointer burst");
      drain();
      assert.notDeepEqual(markers(), first);
      pointer(el, "pointerleave");
      drain();
      assert.deepEqual(markers(), first);
      pointer(el, "pointerdown", "touch");
      tick();
      assert.notDeepEqual(markers(), first);
      pointer(el, "pointerup", "touch");
      drain();
      assert.deepEqual(markers(), first);
      pointer(el, "pointermove");
      tick();
      media.matches = true;
      media.dispatchEvent(new Event("change"));
      drain();
      assert.deepEqual(markers(), first);
      pointer(el, "pointermove");
      assert.equal(frames.size, 0);
      media.matches = false;
      el.still = true;
      el.attributeChangedCallback();
      drain();
      pointer(el, "pointermove");
      assert.equal(frames.size, 0);
      el.still = false;
      pointer(el, "pointermove");
      observers.view.notify([{ isIntersecting: false }]);
      assert.equal(frames.size, 0);
      pointer(el, "pointermove");
      assert.equal(frames.size, 0);
      observers.view.notify([{ isIntersecting: true }]);
      drain();
      assert.deepEqual(markers(), first);
      el.clientWidth = 0;
      observers.size.notify();
      drain();
      el.clientWidth = 2600;
      observers.size.notify();
      drain();
      assert.equal(canvas.width, 1800);
      pointer(el, "pointermove");
      el.disconnectedCallback();
      assert.equal(frames.size, 0);
      assert.deepEqual(observers, {});
      pointer(el, "pointermove");
      assert.equal(frames.size, 0);
      el.connectedCallback();
      drain();
      assert.equal(el.shadowRoot.nodes.length, 2);
      el.disconnectedCallback();
    },
  );
}
