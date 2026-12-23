import {
  PAINT,
  ROOM_COLOURS,
  type Surface,
} from '@/features/exhibitions/lib/promenade/room-surfaces';
import type { Camera } from '@/features/exhibitions/lib/promenade/walk';

import { FRAGMENT_SHADER, VERTEX_SHADER } from './room-shaders';

const SEE_THROUGH = new Set<Surface['paint']>([PAINT.glow, PAINT.shadow, PAINT.text]);

const rgb = (hex: string) =>
  [1, 3, 5].map(start => Number.parseInt(hex.slice(start, start + 2), 16) / 255);

function linkProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();

  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type);

    if (!shader) {
      return null;
    }

    gl.shaderSource(shader, source);

    gl.compileShader(shader);

    gl.attachShader(program, shader);
  }

  gl.linkProgram(program);

  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
    console.error('The promenade’s shaders failed:', gl.getProgramInfoLog(program));

    return null;
  }

  return program;
}

function prepare(gl: WebGL2RenderingContext, program: WebGLProgram) {
  const point = gl.getAttribLocation(program, 'p');

  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());

  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);

  gl.enableVertexAttribArray(point);

  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);

  gl.enable(gl.DEPTH_TEST);

  gl.depthFunc(gl.LEQUAL);

  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);

  const [red, green, blue] = rgb(ROOM_COLOURS.outside);

  gl.clearColor(red, green, blue, 1);
}

function fillTexture(gl: WebGL2RenderingContext, source: HTMLCanvasElement) {
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');

  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

  gl.generateMipmap(gl.TEXTURE_2D);

  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);

  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  if (anisotropy) {
    gl.texParameteri(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
}

function fitCanvas(canvas: HTMLCanvasElement) {
  const density = Math.min(2, globalThis.devicePixelRatio);
  const width = Math.round(canvas.clientWidth * density);
  const height = Math.round(canvas.clientHeight * density);

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;

    canvas.height = height;
  }

  return { width, height };
}

function createPainter(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  textures: ReadonlyMap<string, WebGLTexture>,
) {
  const [corner, right, down, colour, size, paint] = [
    'corner',
    'right',
    'down',
    'colour',
    'size',
    'paint',
  ].map(name => gl.getUniformLocation(program, name));

  return (surface: Surface) => {
    const texture = textures.get(surface.texture ?? '');
    const isMissing = surface.texture !== undefined && !texture;

    if (isMissing && surface.paint === PAINT.text) {
      return;
    }

    gl.uniform3fv(corner, surface.corner);

    gl.uniform3fv(right, surface.right);

    gl.uniform3fv(down, surface.down);

    gl.uniform3fv(colour, rgb(surface.colour));

    gl.uniform2f(size, Math.hypot(...surface.right), Math.hypot(...surface.down));

    gl.uniform1i(paint, isMissing ? PAINT.flat : surface.paint);

    if (texture) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
    }

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

function createCamera(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  canvas: HTMLCanvasElement,
) {
  const [eye, look, view, lens] = ['eye', 'look', 'view', 'lens'].map(name =>
    gl.getUniformLocation(program, name),
  );

  return (camera: Camera) => {
    const { width, height } = fitCanvas(canvas);
    const turn = (camera.turn * Math.PI) / 180;

    gl.viewport(0, 0, width, height);

    gl.uniform2f(view, canvas.clientWidth, canvas.clientHeight);

    gl.uniform1f(lens, camera.lens);

    gl.uniform3f(eye, camera.x, 0, camera.z);

    gl.uniform2f(look, Math.sin(turn), Math.cos(turn));
  };
}

/** Draws the promenade's room with WebGL. Null where the browser has none. */
export function createRoomRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  const program = gl && linkProgram(gl);

  if (!gl || !program) {
    return null;
  }

  prepare(gl, program);

  const textures = new Map<string, WebGLTexture>();
  const paintSurface = createPainter(gl, program, textures);
  const pointCamera = createCamera(gl, program, canvas);

  const dropTexture = (key: string) => {
    gl.deleteTexture(textures.get(key) ?? null);

    textures.delete(key);
  };

  return {
    setTexture: (key: string, source: HTMLCanvasElement) => {
      const texture = textures.get(key) ?? gl.createTexture();

      textures.set(key, texture);

      gl.bindTexture(gl.TEXTURE_2D, texture);

      fillTexture(gl, source);
    },
    dropTexture,
    draw: (surfaces: readonly Surface[], camera: Camera) => {
      pointCamera(camera);

      gl.depthMask(true);

      gl.disable(gl.BLEND);

      gl.clear(gl.COLOR_BUFFER_BIT + gl.DEPTH_BUFFER_BIT);

      for (const surface of surfaces.filter(({ paint }) => !SEE_THROUGH.has(paint))) {
        paintSurface(surface);
      }

      gl.depthMask(false);

      gl.enable(gl.BLEND);

      for (const surface of surfaces.filter(({ paint }) => SEE_THROUGH.has(paint))) {
        paintSurface(surface);
      }
    },
    destroy: () => {
      for (const key of textures.keys()) {
        dropTexture(key);
      }

      gl.deleteProgram(program);
    },
  };
}
