import type { CustomLayerInterface, Map as StreetMap } from 'maplibre-gl';
import type { LngLat } from './geo';
import { TURN } from './look';

/* Draws houses and trees with ink outlines. The map's own 3D houses have no outlines or windows, so these are drawn
   straight onto the map's canvas. Everything is in metres east, north and up from `origin`. */

/** Numbers for each corner. The last one is 1 for what has just been coloured in, which rises from the ground. */
export type Mesh = {
  origin: LngLat;
  /** Position, colour, new. */
  walls: number[];
  windows: number[];
  /** This end, the other end, which side, colour, new. */
  lines: number[];
  /** Middle, corner, radius, fill, shade, edge, new. */
  crowns: number[];
};

const RISE_MS = 500;
/** Windows are specks when seen from further away. */
const WINDOW_ZOOM = 15.4;
const AROUND_EARTH = 40_075_016.7;

const HEAD = `#version 300 es
precision highp float;
uniform mat4 u_matrix; uniform vec2 u_screen; uniform vec3 u_toward; uniform vec3 u_right; uniform vec3 u_up;
uniform float u_ink; uniform float u_all; uniform float u_new;
float rise(float fresh) { return min(u_all, mix(1.0, u_new, fresh)); }
// Drawn as if it were a little closer, so that what is on a wall is not hidden by it.
vec4 pulled(vec4 at, vec3 p, float metres) {
  vec4 near = u_matrix * vec4(p + u_toward * metres, 1.0);
  return vec4(at.xy, near.z / near.w * at.w, at.w);
}
`;

const WALL = `${HEAD}
in vec3 a_at; in vec3 a_colour; in float a_new; uniform float u_pull; out vec3 v_colour;
void main() {
  float r = rise(a_new);
  vec3 p = vec3(a_at.xy, a_at.z * r);
  gl_Position = pulled(u_matrix * vec4(p, 1.0), p, u_pull);
  v_colour = mix(vec3(1.0), a_colour, r);
}`;

const EDGE = `${HEAD}
in vec3 a_at; in vec3 a_other; in float a_side; in vec3 a_colour; in float a_new; out vec3 v_colour;
void main() {
  float r = rise(a_new);
  vec3 p = vec3(a_at.xy, a_at.z * r);
  vec4 here = u_matrix * vec4(p, 1.0);
  vec4 there = u_matrix * vec4(a_other.xy, a_other.z * r, 1.0);
  vec2 way = (there.xy / there.w - here.xy / here.w) * u_screen;
  way = length(way) < 1e-4 ? vec2(1.0, 0.0) : normalize(way);
  vec2 off = (vec2(-way.y, way.x) * a_side - way) * u_ink * 0.5;
  here.xy += off / u_screen * 2.0 * here.w;
  gl_Position = pulled(here, p, 0.4);
  v_colour = a_colour;
}`;

const FLAT = `#version 300 es
precision mediump float;
in vec3 v_colour; out vec4 colour;
void main() { colour = vec4(v_colour, 1.0); }`;

const CROWN = `${HEAD}
in vec3 a_at; in vec2 a_corner; in float a_radius; in vec3 a_fill; in vec3 a_shade; in vec3 a_edge; in float a_new;
out vec2 v_corner; out vec3 v_fill; out vec3 v_shade; out vec3 v_edge;
void main() {
  float r = rise(a_new);
  vec3 p = vec3(a_at.xy, a_at.z * r) + (u_right * a_corner.x + u_up * a_corner.y) * a_radius * r;
  gl_Position = pulled(u_matrix * vec4(p, 1.0), p, 0.6);
  v_corner = a_corner; v_fill = a_fill; v_shade = a_shade; v_edge = a_edge;
}`;

const DISC = `#version 300 es
precision highp float;
uniform float u_ink; in vec2 v_corner; in vec3 v_fill; in vec3 v_shade; in vec3 v_edge; out vec4 colour;
void main() {
  float d = length(v_corner);
  float px = fwidth(d);
  float inside = clamp((0.94 - d) / px + 0.5, 0.0, 1.0);
  if (inside < 0.02) discard;
  float shade = smoothstep(-px, px, length(v_corner - vec2(-0.26, 0.26)) - 0.78);
  float edge = clamp((d - 0.94) / px + u_ink + 0.5, 0.0, 1.0);
  colour = vec4(mix(mix(v_fill, v_shade, shade), v_edge, edge), 1.0) * inside;
}`;

type Part = { program: WebGLProgram; vao: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number; at: Record<string, WebGLUniformLocation | null> };

function part(gl: WebGL2RenderingContext, vertex: string, fragment: string, inputs: [string, number][]): Part {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) console.error('The houses cannot be drawn', gl.getProgramInfoLog(program));
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const stride = inputs.reduce((sum, [, size]) => sum + size, 0) * 4;
  let offset = 0;
  for (const [name, size] of inputs) {
    const place = gl.getAttribLocation(program, name);
    if (place >= 0) {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride, offset);
    }
    offset += size * 4;
  }
  gl.bindVertexArray(null);
  const at = Object.fromEntries(['matrix', 'screen', 'toward', 'right', 'up', 'ink', 'all', 'new', 'pull'].map((n) => [n, gl.getUniformLocation(program, `u_${n}`)]));
  return { program, vao, buffer, count: 0, at };
}

const WALL_IN: [string, number][] = [['a_at', 3], ['a_colour', 3], ['a_new', 1]];
const KINDS = {
  walls: { vertex: WALL, fragment: FLAT, inputs: WALL_IN },
  windows: { vertex: WALL, fragment: FLAT, inputs: WALL_IN },
  lines: { vertex: EDGE, fragment: FLAT, inputs: [['a_at', 3], ['a_other', 3], ['a_side', 1], ['a_colour', 3], ['a_new', 1]] as [string, number][] },
  crowns: { vertex: CROWN, fragment: DISC, inputs: [['a_at', 3], ['a_corner', 2], ['a_radius', 1], ['a_fill', 3], ['a_shade', 3], ['a_edge', 3], ['a_new', 1]] as [string, number][] },
};
/** In the order they are drawn. */
const ORDER = ['walls', 'windows', 'lines', 'crowns'] as const;

/** The map's matrix, moved to `origin` and scaled to metres. In full precision, as the numbers are tiny. */
function inMetres(m: ArrayLike<number>, [lng, lat]: LngLat) {
  const x = (lng + 180) / 360;
  const y = 0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI);
  const metre = 1 / (AROUND_EARTH * Math.cos((lat * Math.PI) / 180));
  const out = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    out[i] = m[i] * metre;
    out[4 + i] = -m[4 + i] * metre;
    out[8 + i] = m[8 + i] * metre;
    out[12 + i] = m[i] * x + m[4 + i] * y + m[12 + i];
  }
  return out;
}

export class HouseLayer implements CustomLayerInterface {
  id = 'near-houses';
  type = 'custom' as const;
  renderingMode = '3d' as const;
  private map: StreetMap | null = null;
  private parts: Record<(typeof ORDER)[number], Part> | null = null;
  private mesh: Mesh | null = null;
  private stale = false;
  private since = 0;
  private leaving = 0;

  show(mesh: Mesh) {
    this.mesh = mesh;
    this.stale = true;
    this.since = performance.now();
    this.leaving = 0;
    this.map?.triggerRepaint();
  }

  hide() {
    if (!this.mesh || this.leaving) return;
    this.leaving = performance.now();
    this.map?.triggerRepaint();
  }

  onAdd(map: StreetMap, gl: WebGL2RenderingContext) {
    this.map = map;
    this.parts = Object.fromEntries(ORDER.map((kind) => {
      const { vertex, fragment, inputs } = KINDS[kind];
      return [kind, part(gl, vertex, fragment, inputs)];
    })) as Record<(typeof ORDER)[number], Part>;
    this.stale = true;
  }

  onRemove(_: StreetMap, gl: WebGL2RenderingContext) {
    for (const { program, vao, buffer } of Object.values(this.parts ?? {})) {
      gl.deleteProgram(program);
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(buffer);
    }
    this.parts = null;
    this.map = null;
  }

  render(gl: WebGL2RenderingContext, { defaultProjectionData }: Parameters<CustomLayerInterface['render']>[1]) {
    const { map, parts, mesh } = this;
    if (!map || !parts || !mesh) return;
    if (this.stale) {
      this.stale = false;
      for (const kind of ORDER) {
        gl.bindBuffer(gl.ARRAY_BUFFER, parts[kind].buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh[kind]), gl.STATIC_DRAW);
        parts[kind].count = mesh[kind].length / KINDS[kind].inputs.reduce((sum, [, size]) => sum + size, 0);
      }
    }

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const now = performance.now();
    const eased = (from: number, ms: number) => {
      const t = still ? 1 : Math.min(1, Math.max(0, (now - from) / ms));
      return 1 - (1 - t) ** 3;
    };
    const fresh = eased(this.since, RISE_MS);
    const all = this.leaving ? 1 - eased(this.leaving, RISE_MS / 3) : 1;
    if (all <= 0) {
      this.mesh = null;
      this.leaving = 0;
      return;
    }

    const zoom = map.getZoom();
    const ratio = gl.drawingBufferWidth / map.getCanvas().clientWidth;
    const [turn, tilt] = [map.getBearing(), map.getPitch()].map((d) => (d * Math.PI) / 180);
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const matrix = inMetres(defaultProjectionData.mainMatrix as ArrayLike<number>, mesh.origin);
    gl.disable(gl.CULL_FACE);
    for (const kind of ORDER) {
      const { program, vao, count, at } = parts[kind];
      if (!count || (kind === 'windows' && zoom < WINDOW_ZOOM)) continue;
      gl.useProgram(program);
      gl.uniformMatrix4fv(at.matrix, false, matrix);
      gl.uniform2f(at.screen, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform3f(at.toward, -sin * Math.sin(tilt), -cos * Math.sin(tilt), Math.cos(tilt));
      gl.uniform3f(at.right, cos, -sin, 0);
      gl.uniform3f(at.up, sin * Math.cos(tilt), cos * Math.cos(tilt), Math.sin(tilt));
      gl.uniform1f(at.ink, Math.min(1.6, Math.max(0.6, 1.15 + (zoom - 16.5) * 0.45)) * ratio);
      gl.uniform1f(at.all, all);
      gl.uniform1f(at.new, fresh);
      gl.uniform1f(at.pull, kind === 'windows' ? 0.2 : 0);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
    gl.bindVertexArray(null);
    if (fresh < 1 || this.leaving) map.triggerRepaint();
  }
}

/** Which way a place or a wall is on the screen, once the streets are turned: to the right, and away. */
const turned = (TURN * Math.PI) / 180;
export const toRight = (x: number, y: number) => x * Math.cos(turned) - y * Math.sin(turned);
export const away = (x: number, y: number) => x * Math.sin(turned) + y * Math.cos(turned);
