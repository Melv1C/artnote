import { ROOM } from '@/features/exhibitions/lib/promenade/room-size';

/** Places a surface's four corners on the screen, nearer than the horizon at any distance. */
export const VERTEX_SHADER = `#version 300 es
in vec2 p; uniform vec3 corner, right, down, eye; uniform vec2 look, view; uniform float lens; out vec2 uv; out vec3 at;
void main() {
  uv = p;
  at = corner + right * p.x + down * p.y;
  vec3 w = at - eye;
  float d = w.x * look.x + w.z * look.y;
  float x = w.x * look.y - w.z * look.x;
  gl_Position = vec4(x * 2. * lens / view.x, (w.y * lens + 43. * d) * 2. / view.y, d - 20., d);
}`;

/** Paints a surface: `paint` is one of `PAINT`. */
export const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 uv; in vec3 at; out vec4 c; uniform vec3 colour; uniform vec2 size; uniform int paint; uniform sampler2D tex;
float line(float x, float every, float w) {
  float f = abs(fract(x / every + .5) - .5) * every, a = fwidth(x);
  return (1. - smoothstep(w, w + a, f)) * min(1., 2. * w / a);
}
void main() {
  vec2 q = uv * size;
  float edge = min(q.x, size.x - q.x);
  if (paint == 0) c = vec4(colour, 1);
  else if (paint == 1 || paint > 7) {
    if (paint == 8) edge = abs(${ROOM.half}. - abs(at.x));
    if (paint == 9) edge = 1e4;
    float light = 1.04 - .17 * exp(-edge / 70.) - .14 * exp(-(at.y + ${ROOM.eye}.) / 90.) - .1 * exp((at.y - ${ROOM.top}.) / 80.);
    c = vec4(colour * light, 1);
  } else if (paint == 2) {
    float row = floor(q.x / 33.), n = fract(sin(row * 91.7) * 437.5);
    float seam = max(line(q.x, 33., .5), line(q.y + n * 260., 260., .5));
    float plank = fract(sin(row * 12.9 + floor((q.y + n * 260.) / 260.) * 78.2) * 4375.);
    vec3 wood = mix(vec3(.69, .52, .35), vec3(.78, .62, .44), plank);
    c = vec4(wood * (1.02 - .22 * exp(-edge / 60.)) * (1. - .3 * seam), 1);
  } else if (paint == 3) {
    float inside = min(edge - 150., min(q.y - 130., size.y - q.y - 130.));
    c = vec4(mix(vec3(.88, .86, .82), vec3(1), smoothstep(-1., 1., inside)) * (1. - .1 * exp(-edge / 60.)), 1);
  } else if (paint == 4) c = vec4(texture(tex, uv).rgb, 1);
  else if (paint == 5) c = vec4(1, .96, .87, .42 * pow(max(0., 1. - length(uv * 2. - 1.)), 1.4));
  else if (paint == 6) {
    vec2 e = min(q, size - q) / 14.;
    c = vec4(0, 0, 0, .55 * smoothstep(0., 1., e.x) * smoothstep(0., 1., e.y));
  } else { c = texture(tex, uv); }
}`;
