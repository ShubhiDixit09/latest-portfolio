// A few thousand points drawn with WebGL. Positions are CSS pixels.
const VERT = `attribute vec2 p; attribute vec4 c; attribute float s; uniform vec2 res; uniform float dpr; varying vec4 v;
void main(){ vec2 n = p / res * 2.0 - 1.0; gl_Position = vec4(n.x, -n.y, 0.0, 1.0); gl_PointSize = s * dpr * 1.3; v = vec4(c.rgb, min(1.0, c.a * 1.25)); }`;
const FRAG = `precision mediump float; varying vec4 v;
void main(){ float d = length(gl_PointCoord - 0.5); float a = v.a * smoothstep(0.5, 0.22, d); if (a < 0.01) discard; gl_FragColor = vec4(v.rgb * a, a); }`;

// Few cores and little memory: draw every second point.
const weak = navigator.hardwareConcurrency <= 4 && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
const EVERY = weak ? 2 : 1;

export class Field {
  data: Float32Array; // x, y, r, g, b, a, size
  private gl: WebGLRenderingContext | null;
  private flat: CanvasRenderingContext2D | null = null;
  private res!: WebGLUniformLocation;
  private dpr!: WebGLUniformLocation;
  private canvas: HTMLCanvasElement;
  readonly count: number;

  constructor(canvas: HTMLCanvasElement, count: number, additive: boolean) {
    this.canvas = canvas; this.count = count;
    const note = document.getElementById('points');
    if (weak && note) note.textContent = `${(count / 2).toLocaleString('en')} points, one for every second mapped lamp`;
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true });
    this.gl = gl;
    this.data = new Float32Array(count * 7);
    if (!gl) {
      // No WebGL: draw the same points as small squares on a 2D canvas.
      this.flat = canvas.getContext('2d');
      if (!this.flat) throw new Error('no canvas');
      return;
    }
    const program = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(program, sh);
    }
    gl.linkProgram(program); gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (const [name, size, off] of [['p', 2, 0], ['c', 4, 2], ['s', 1, 6]] as const) {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 28 * EVERY, off * 4);
    }
    this.res = gl.getUniformLocation(program, 'res')!;
    this.dpr = gl.getUniformLocation(program, 'dpr')!;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
  }

  resize(w: number, h: number) {
    const dpr = Math.min(devicePixelRatio, 2);
    this.canvas.width = w * dpr; this.canvas.height = h * dpr;
    if (!this.gl) { this.flat!.setTransform(dpr, 0, 0, dpr, 0, 0); return; }
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.gl.uniform2f(this.res, w, h);
    this.gl.uniform1f(this.dpr, dpr);
  }

  draw() {
    if (!this.gl) {
      const ctx = this.flat!, d = this.data;
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      for (let o = 0; o < d.length; o += 7 * EVERY) {
        if (d[o + 5] < 0.05) continue;
        ctx.fillStyle = `rgba(${d[o + 2] * 255 | 0},${d[o + 3] * 255 | 0},${d[o + 4] * 255 | 0},${d[o + 5]})`;
        const s = d[o + 6];
        ctx.fillRect(d[o] - s / 2, d[o + 1] - s / 2, s, s);
      }
      return;
    }
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, this.data, this.gl.DYNAMIC_DRAW);
    this.gl.drawArrays(this.gl.POINTS, 0, Math.floor(this.count / EVERY));
  }
}

// Points sampled from the letters of the real heading, so text and points line up.
export function textTargets(lines: HTMLElement[], count: number): Float32Array {
  const c = document.createElement('canvas');
  c.width = innerWidth; c.height = innerHeight;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  for (const el of lines) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    x.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    x.textBaseline = 'middle';
    const text = el.textContent!.trim();
    x.save();
    x.translate(r.left, r.top + r.height * 0.54);
    x.scale(r.width / x.measureText(text).width, 1);
    x.fillText(text, 0, 0);
    x.restore();
  }
  const px = x.getImageData(0, 0, c.width, c.height).data;
  let inside = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] > 128) inside++;
  const step = Math.max(1, Math.sqrt(inside / count));
  const found: [number, number][] = [];
  for (let j = 0; j < c.height; j += step)
    for (let i = (Math.round(j / step) % 2) * step / 2; i < c.width; i += step)
      if (px[(Math.floor(j) * c.width + Math.floor(i)) * 4 + 3] > 128) found.push([i, j]);
  const out = new Float32Array(count * 2);
  if (!found.length) return out;
  found.sort((a, b) => a[0] - b[0]);
  for (let k = 0; k < count; k++) {
    const p = found[Math.floor(k * found.length / count)];
    out[2 * k] = p[0] + (Math.random() - 0.5) * step * 0.35;
    out[2 * k + 1] = p[1] + (Math.random() - 0.5) * step * 0.35;
  }
  return out;
}
