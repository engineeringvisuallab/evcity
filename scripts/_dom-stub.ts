// Tiny fake `document` so model code that draws on a canvas can be built in Node (tests only).
const ctx: unknown = new Proxy({}, { get: (_t, k) => (k === 'canvas' ? {} : k === 'measureText' ? () => ({ width: 0 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' || k === 'createImageData' ? (a: number, b: number, w = a, h = b) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(4, w * h * 4)) }) : () => undefined), set: () => true });
const el = () => ({ width: 0, height: 0, style: {}, getContext: () => ctx, addEventListener() {}, appendChild() {}, setAttribute() {} });
(globalThis as unknown as { document: unknown }).document ??= { createElement: el, createElementNS: el, body: el(), documentElement: el() };
