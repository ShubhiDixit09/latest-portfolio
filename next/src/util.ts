export const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const N = 7120; // one point per mapped lamp in the CHIRAAG pilot
export const STRIDE = 7; // x, y, r, g, b, a, size

export type Rgb = [number, number, number];

export function put(out: Float32Array, i: number, x: number, y: number, c: Rgb, a: number, size: number) {
  const o = i * STRIDE;
  out[o] = x; out[o + 1] = y; out[o + 2] = c[0] / 255; out[o + 3] = c[1] / 255; out[o + 4] = c[2] / 255;
  out[o + 5] = a; out[o + 6] = size;
}

// A station on the line. It writes where every point belongs, and may draw behind the points.
export interface World {
  layout(): void;
  enter(): void;
  frame(now: number, dt: number, out: Float32Array): void;
  dirty: boolean;
  draw(ctx: CanvasRenderingContext2D, now: number): void;
}
