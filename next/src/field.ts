// A few thousand points drawn with WebGL. Positions are CSS pixels.
const VERT = `attribute vec2 p; attribute vec4 c; attribute float s; uniform vec2 res; uniform float dpr; varying vec4 v;
void main(){ vec2 n = p / res * 2.0 - 1.0; gl_Position = vec4(n.x, -n.y, 0.0, 1.0); gl_PointSize = s * dpr; v = c; }`;
const FRAG = `precision mediump float; varying vec4 v;
void main(){ float d = length(gl_PointCoord - 0.5); float a = v.a * smoothstep(0.5, 0.22, d); if (a < 0.01) discard; gl_FragColor = vec4(v.rgb * a, a); }`;

export class Field {
  data: Float32Array; // x, y, r, g, b, a, size
  private gl: WebGLRenderingContext;
  private res: WebGLUniformLocation;
  private dpr: WebGLUniformLocation;
  private canvas: HTMLCanvasElement;
  readonly count: number;

  constructor(canvas: HTMLCanvasElement, count: number, additive: boolean) {
    this.canvas = canvas; this.count = count;
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true });
    if (!gl) throw new Error('no webgl');
    this.gl = gl;
    const program = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(program, sh);
    }
    gl.linkProgram(program); gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    this.data = new Float32Array(count * 7);
    for (const [name, size, off] of [['p', 2, 0], ['c', 4, 2], ['s', 1, 6]] as const) {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 28, off * 4);
    }
    this.res = gl.getUniformLocation(program, 'res')!;
    this.dpr = gl.getUniformLocation(program, 'dpr')!;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
  }

  resize(w: number, h: number) {
    const dpr = Math.min(devicePixelRatio, 2);
    this.canvas.width = w * dpr; this.canvas.height = h * dpr;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.gl.uniform2f(this.res, w, h);
    this.gl.uniform1f(this.dpr, dpr);
  }

  draw() {
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, this.data, this.gl.DYNAMIC_DRAW);
    this.gl.drawArrays(this.gl.POINTS, 0, this.count);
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
