# Field Instruments

Two custom elements for drawing interactive artwork with Canvas 2D. Move a pointer or touch the drawing to bend the lines. Leave the drawing or lift your finger to let it settle. Both elements are decorative mathematical illustrations.

[Try Focus pair on the live homepage](https://cecilautomations.com/) · [View the demo source](index.html) · [Get the module](field-instruments.js)

![Signal weave, Phase orbit and Focus pair drawn by the components in their resting states](docs/gallery.webp)

- **Signal weave** folds 181 blue traces into a ribbon. Two orange paths highlight how the ribbon bends around the pointer.
- **Focus pair** is a variation of signal weave. Two points anchor hundreds of filaments. The same seed generates each frame so you can follow individual lines as they move.
- **Phase orbit** draws a family of closed Lissajous curves. Horizontal movement adjusts the phase and vertical movement changes the tilt.

## Use it

Copy `field-instruments.js` into the page directory. One module script registers both custom elements. Include only the elements you need.

```html
<script type="module" src="./field-instruments.js"></script>
<style>
  signal-weave,
  phase-orbit {
    display: block;
    width: 100%;
    aspect-ratio: 3 / 2;
    background: #05152c;
  }
  signal-weave[focus-pair] {
    aspect-ratio: 16 / 9;
  }
</style>

<signal-weave aria-hidden="true"></signal-weave>
<signal-weave focus-pair aria-hidden="true"></signal-weave>
<phase-orbit aria-hidden="true"></phase-orbit>
```

The styles reserve space while the module loads. The components default to a 3∶2 aspect ratio. Set the size on the host element and keep the surrounding text and controls outside it.

In a bundled project, use `import "./field-instruments.js"` in your client script. Importing the module on the server does nothing. The module has no runtime dependencies and makes no network requests.

## Motion and accessibility

Add the boolean `still` attribute to either element to show its resting pose. Remove the attribute to restore interaction. You can also toggle `focus-pair` on a mounted `signal-weave`.

```js
const drawing = document.querySelector("signal-weave");
drawing.toggleAttribute("focus-pair");
drawing.toggleAttribute("still", true);
```

The drawings respect the system's reduced motion setting, including changes while the page is open. Pointer listeners allow regular touch scrolling. Frames stop when the drawing settles or leaves the viewport. The renderer limits pixel density to 2× and the longest edge to 1,800 pixels.

Use a modern browser with Web Components, Canvas 2D, Pointer Events, ResizeObserver and IntersectionObserver. The canvas is hidden from assistive technology. Include an adjacent description if the artwork contributes meaning.

## Local demo and tests

Open `index.html` directly in a browser, or from this directory run `python3 -m http.server 8080 --bind 127.0.0.1` and open [the demo](http://127.0.0.1:8080/). Try all three illustrations and the motion toggle.

Run `npm test` with Node.js 22 or later. The suite uses built-in Node modules and a simulated DOM and canvas to check server imports, registration, geometry, pointer handling, reduced motion, resizing and cleanup. No installation step is needed.

## License

[MIT](LICENSE) © 2026 Cecil Teran.
