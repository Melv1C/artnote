/**
 * PROTOTYPE, throwaway: the 3D engine of the promenades (f and k), in plain WebGL. CSS 3D lost walls
 * in Chrome and all depth in Safari. Units: 1.5 px is 1 cm; x to the right, y up from the eye, z ahead.
 */
export const CM = 1.5;
export const EYE = 160 * CM;
export const TOP = 290 * CM;
export const DOOR = { half: 80 * CM, top: 250 * CM - EYE };
export const JAMB = 40;
export const LENS = 520;
export const STONE = '#e4e0d6';
export const TRIM = '#efebe2';

export type V3 = [number, number, number];

export const KIND = { flat: 0, wall: 1, floor: 2, ceiling: 3, image: 4, glow: 5, shadow: 6, text: 7, face: 8, front: 9 };

interface Quad {
  kind: number;
  /** Top left corner, then the vectors to the right and down */
  o: V3;
  u: V3;
  v: V3;
  colour: V3;
  texture?: WebGLTexture;
}

const VERTEX = `#version 300 es
in vec2 p; uniform vec3 o, u, v, eye; uniform vec2 look, view; uniform float lens; out vec2 uv; out vec3 at;
void main() {
  uv = p;
  at = o + u * p.x + v * p.y;
  vec3 w = at - eye;
  float d = w.x * look.x + w.z * look.y;
  float x = w.x * look.y - w.z * look.x;
  gl_Position = vec4(x * 2. * lens / view.x, w.y * 2. * lens / view.y + .08 * d, d * 1.0017 - 10.01, d);
}`;

const fragment = (half: number) => `#version 300 es
precision highp float;
in vec2 uv; in vec3 at; out vec4 c; uniform vec3 colour; uniform vec2 size; uniform int kind; uniform sampler2D tex;
float line(float x, float every, float w) {
  float f = abs(fract(x / every + .5) - .5) * every, a = fwidth(x);
  return (1. - smoothstep(w, w + a, f)) * min(1., 2. * w / a);
}
void main() {
  vec2 q = uv * size;
  float edge = min(q.x, size.x - q.x);
  if (kind == 0) c = vec4(colour, 1);
  else if (kind == 1 || kind > 7) {
    if (kind == 8) edge = abs(${half}. - abs(at.x));
    if (kind == 9) edge = 1e4;
    float light = 1.04 - .17 * exp(-edge / 70.) - .14 * exp(-(at.y + ${EYE}.) / 90.) - .1 * exp((at.y - ${TOP}.) / 80.);
    c = vec4(colour * light, 1);
  } else if (kind == 2) {
    float row = floor(q.x / 33.), n = fract(sin(row * 91.7) * 437.5);
    float seam = max(line(q.x, 33., .5), line(q.y + n * 260., 260., .5));
    float plank = fract(sin(row * 12.9 + floor((q.y + n * 260.) / 260.) * 78.2) * 4375.);
    vec3 wood = mix(vec3(.69, .52, .35), vec3(.78, .62, .44), plank);
    c = vec4(wood * (1.02 - .22 * exp(-edge / 60.)) * (1. - .3 * seam), 1);
  } else if (kind == 3) {
    float inside = min(edge - 150., min(q.y - 130., size.y - q.y - 130.));
    c = vec4(mix(vec3(.88, .86, .82), vec3(1), smoothstep(-1., 1., inside)) * (1. - .1 * exp(-edge / 60.)), 1);
  } else if (kind == 4) c = vec4(texture(tex, uv).rgb, 1);
  else if (kind == 5) c = vec4(1, .96, .87, .42 * pow(max(0., 1. - length(uv * 2. - 1.)), 1.4));
  else if (kind == 6) {
    vec2 e = min(q, size - q) / 14.;
    c = vec4(0, 0, 0, .55 * smoothstep(0., 1., e.x) * smoothstep(0., 1., e.y));
  } else { c = texture(tex, uv); }
}`;

const rgb = (hex: string): V3 => [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255) as V3;

/** Images of the production bucket, through the dev server: WebGL refuses another origin's. */
const sameOrigin = (url: string) =>
  url.replace('https://files.artnote.melvyn.be/', '/prototype-images/');

/** `half`: half the rooms' width. Null where the browser has no WebGL. */
export function createScene(canvas: HTMLCanvasElement, half: number, redraw: () => void) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;

  const program = gl.createProgram();

  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment(half)],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }

  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, 'p'));
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(
    ['o', 'u', 'v', 'eye', 'look', 'view', 'lens', 'colour', 'size', 'kind'].map(name => [
      name,
      gl.getUniformLocation(program, name),
    ]),
  );

  let gone = false;

  const fill = (texture: WebGLTexture, source: TexImageSource) => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  };

  const picture = (url: string | undefined, ratio: number) => {
    const texture = gl.createTexture();
    fill(texture, new ImageData(new Uint8ClampedArray([40, 32, 26, 255]), 1, 1));
    const img = new Image();
    img.addEventListener('load', () => {
      if (gone) return;
      // Through a 2D canvas: it applies the photo's rotation, and 1200 px are enough here
      const small = document.createElement('canvas');
      const long = Math.min(1200, Math.max(img.naturalWidth, img.naturalHeight));
      small.width = ratio > 1 ? long : long * ratio;
      small.height = ratio > 1 ? long / ratio : long;
      small.getContext('2d')?.drawImage(img, 0, 0, small.width, small.height);
      fill(texture, small);
      redraw();
    });
    if (url) img.src = sameOrigin(url);

    return texture;
  };

  /** A 2D canvas as a texture; fill it again after painting it again. */
  const board = (source: HTMLCanvasElement) => {
    const texture = gl.createTexture();
    fill(texture, source);

    return texture;
  };

  const refill = (texture: WebGLTexture, source: HTMLCanvasElement) => {
    if (gone) return;
    fill(texture, source);
    redraw();
  };

  const solid: Quad[] = [];
  const soft: Quad[] = [];
  const add = (kind: number, o: V3, u: V3, v: V3, colour = '#ffffff', texture?: WebGLTexture) =>
    (kind > KIND.image && kind < KIND.face ? soft : solid).push({ kind, o, u, v, colour: rgb(colour), texture });

  /** One face of the wall between two rooms, open in the middle */
  const doorFace = (z: number, colour: string, reach: number) => {
    const kind = reach === half ? KIND.face : KIND.front;

    for (const x of [-reach, DOOR.half]) {
      add(kind, [x, TOP, z], [reach - DOOR.half, 0, 0], [0, -TOP - EYE, 0], colour);
    }
    add(kind, [-DOOR.half, TOP, z], [DOOR.half * 2, 0, 0], [0, DOOR.top - TOP, 0], colour);
  };

  const doorway = (z: number, front: string, back: string, reach = half) => {
    doorFace(z, front, reach);
    doorFace(z + JAMB, back, half);
    for (const x of [-DOOR.half, DOOR.half]) {
      add(KIND.flat, [x, DOOR.top, z], [0, 0, JAMB], [0, -DOOR.top - EYE, 0], TRIM);
    }
    add(KIND.flat, [-DOOR.half, DOOR.top, z], [DOOR.half * 2, 0, 0], [0, 0, JAMB], '#cfcabd');
  };

  /** Floor, ceiling, side walls and skirting */
  const box = (from: number, to: number, colour: string) => {
    const length = to - from;
    add(KIND.floor, [-half, -EYE, from - JAMB], [half * 2, 0, 0], [0, 0, length + JAMB]);
    add(KIND.ceiling, [-half, TOP, from], [half * 2, 0, 0], [0, 0, length]);

    for (const side of [-1, 1]) {
      const x = side * half;
      add(KIND.wall, [x, TOP, from], [0, 0, length], [0, -TOP - EYE, 0], colour);
      add(KIND.flat, [x - side * 2, 16 - EYE, from], [0, 0, length], [0, -16, 0], TRIM);
    }
  };

  /** Hangs a painting or a panel: `side` -1 or 1 on a side wall, 0 on a wall we face. `at` is its middle. */
  const hang = (
    side: -1 | 0 | 1,
    at: { x?: number; y: number; z: number },
    { w, h, thick = 5, edge = '#3a3029', glow = true }: { w: number; h: number; thick?: number; edge?: string; glow?: boolean },
    texture: WebGLTexture,
  ) => {
    const wall = side === 0 ? (at.x ?? 0) : side * half;
    // From the middle: along the wall to the reader's right, up, and out of the wall
    const point = (along: number, up: number, out: number): V3 =>
      side === 0
        ? [wall + along, at.y + up, at.z - out]
        : [wall - side * out, at.y + up, at.z - side * along];
    const across = (by: number): V3 => (side === 0 ? [by, 0, 0] : [0, 0, -side * by]);
    const outward: V3 = side === 0 ? [0, 0, -thick] : [-side * thick, 0, 0];

    if (glow) {
      add(KIND.glow, point(-w * 1.2 - 60, h * 1.2 + 60, 1), across(w * 2.4 + 120), [0, -h * 2.4 - 120, 0]);
    }
    add(KIND.shadow, point(-w / 2 - 9, h / 2 - 3, 1.5), across(w + 18), [0, -h - 12, 0]);
    add(KIND.image, point(-w / 2, h / 2, thick), across(w), [0, -h, 0], '#ffffff', texture);
    for (const x of [-w / 2, w / 2]) add(KIND.flat, point(x, h / 2, 0), outward, [0, -h, 0], edge);
    for (const y of [h / 2, -h / 2]) add(KIND.flat, point(-w / 2, y, 0), outward, across(w), edge);
  };

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  gl.clearColor(...rgb(STONE), 1);

  return {
    add,
    board,
    box,
    doorway,
    hang,
    picture,
    refill,
    draw: ({ x, z, turn }: { x: number; z: number; turn: number }) => {
      if (gone) return;
      const { clientWidth, clientHeight } = canvas;
      const sharpness = Math.min(2, globalThis.devicePixelRatio);
      const width = Math.round(clientWidth * sharpness);
      const height = Math.round(clientHeight * sharpness);

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      gl.viewport(0, 0, width, height);
      gl.uniform2f(at.view, clientWidth, clientHeight);
      // The room shrinks on a short phone, so the painting stays clear of its label
      gl.uniform1f(at.lens, LENS * Math.min(1, clientHeight / 780));
      gl.uniform3f(at.eye, x, 0, z);
      gl.uniform2f(at.look, Math.sin(turn), Math.cos(turn));
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      for (const quads of [solid, soft]) {
        if (quads === soft) gl.enable(gl.BLEND);
        else gl.disable(gl.BLEND);
        gl.depthMask(quads === solid);

        for (const { kind, o, u, v, colour, texture } of quads) {
          gl.uniform3fv(at.o, o);
          gl.uniform3fv(at.u, u);
          gl.uniform3fv(at.v, v);
          gl.uniform3fv(at.colour, colour);
          gl.uniform2f(at.size, Math.hypot(...u), Math.hypot(...v));
          gl.uniform1i(at.kind, kind);
          if (texture) gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
    },
    destroy: () => {
      gone = true;
      for (const { texture } of [...solid, ...soft]) if (texture) gl.deleteTexture(texture);
    },
  };
}
