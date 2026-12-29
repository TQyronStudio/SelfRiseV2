/**
 * The light on a trophy that is being tilted (TiltMedal.tsx): what has to be added over the
 * medal, as it is drawn anyway, so that its facets catch the light one after another.
 *
 * A small studio of five lamps stands around the medal. For every facet the shader compares
 * what it mirrors now with what it mirrors at rest, and paints only the difference: untilted,
 * the medal is to the last pixel the one from the wall.
 *
 * Two shaders with the same lamps: GEM for the cut ring of an epic or legendary trophy (which
 * way each facet looks is in the picture ring-*-cuts.png, scripts/render-crystal.py), METAL for
 * the smooth ring of the others. In both, the emblem lies under glass.
 */

/** The most it leans, in radians (24 degrees): more, and the emblem gets too narrow to read. */
export const MOST_TILT = 0.42;

const COMMON = `
uniform float2 tilt;   // radians: right edge away, upper edge away
uniform float side;    // of the picture, in points
uniform float2 middle; // of the medal, in the picture (0 to 1)
uniform float glass;   // radius of the glass (0 to 1)
uniform float glare;   // how strong its reflection is
uniform float shade;   // and how much it darkens: on white, white alone is not seen
uniform float white;   // the whitest a facet may flash: on white, a white one is a hole
uniform float3 light;
uniform float3 deep;

float lamp(float3 ray, float3 at, float k) { return pow(max(dot(ray, at), 0.0), k); }

// What a facet looking towards n mirrors of the lamps; the higher k, the smaller they are.
float lamps(float3 n, float k) {
  float3 ray = 2.0 * n.z * n - float3(0.0, 0.0, 1.0);
  return lamp(ray, float3(-0.419, -0.499, 0.758), k)
    + 0.85 * lamp(ray, float3(0.550, -0.300, 0.780), k)
    + 0.80 * lamp(ray, float3(0.100, 0.619, 0.779), k)
    + 0.70 * lamp(ray, float3(-0.621, 0.281, 0.732), k)
    + 0.70 * lamp(ray, float3(0.301, -0.723, 0.622), k);
}

float3 turned(float3 n) {
  float2 c = cos(tilt);
  float2 s = sin(tilt);
  float3 a = float3(n.x * c.x + n.z * s.x, n.y, n.z * c.x - n.x * s.x);
  return float3(a.x, a.y * c.y - a.z * s.y, a.y * s.y + a.z * c.y);
}

float4 over(float4 below, float3 color, float a) {
  return float4(color * a + below.rgb * (1.0 - a), a + below.a * (1.0 - a));
}

// Darker where the light has left, lighter where it came, white where a lamp is seen in the facet.
float4 lit(float3 n, float sharp, float flash) {
  float3 m = turned(n);
  float soft = lamps(m, 5.0) - lamps(n, 5.0);
  float hard = lamps(m, sharp) - lamps(n, sharp);
  float4 o = over(float4(0.0), deep, clamp(-0.36 * soft, 0.0, 0.42));
  o = over(o, light, clamp(0.55 * soft, 0.0, 0.6));
  return over(o, float3(1.0), clamp(flash * hard, 0.0, white));
}

// The emblem lies under glass: a slanting reflection crosses it as the medal leans, a wide band
// with one sharp edge and a narrow one behind it. At rest both are outside.
float4 underGlass(float2 q) {
  float r = length(q) / glass;
  if (r > 1.0) return float4(0.0);
  float lean = dot(tilt, float2(0.94, -0.34)) / ${MOST_TILT};
  float way = lean < 0.0 ? -1.0 : 1.0;
  float u = way * dot(q / glass, float2(0.94, 0.34)) + 1.65 - 2.6 * min(abs(lean), 1.0);
  float a = smoothstep(-0.62, 0.1, u) * (1.0 - smoothstep(0.1, 0.13, u))
    + 0.55 * smoothstep(0.2, 0.23, u) * (1.0 - smoothstep(0.29, 0.32, u));
  a *= 1.0 - smoothstep(0.94, 1.0, r);
  return over(over(float4(0.0), deep, shade * a), float3(1.0), glare * a);
}
`;

/** The glass and the brightest flash: on a white sheet pure white reads as nothing there. */
export const ON = {
  light: { glare: 0.38, shade: 0.09, white: 0.45 },
  dark: { glare: 0.2, shade: 0, white: 1 },
} as const;

export const GEM_SKSL = `
uniform shader cuts;
// The brightest facets: where (0 to 1), and how bright. Not a list: on a phone the library
// takes a list for one item of it and throws.
uniform float3 sparkA;
uniform float3 sparkB;
uniform float3 sparkC;
${COMMON}
// A small star of light, as on the logo.
float spark(float2 q, float bright) {
  float r = 0.06 + 0.1 * bright;
  if (bright < 0.02 || dot(q, q) > r * r) return 0.0;
  float2 u = abs(float2(q.x * 0.878 + q.y * 0.479, q.y * 0.878 - q.x * 0.479));
  float2 arm = exp(-u.yx / (r * 0.03)) * pow(clamp(1.0 - u / r, 0.0, 1.0), float2(2.0));
  return bright * clamp(max(arm.x, 0.8 * arm.y) + exp(-dot(q, q) / (r * r * 0.004)), 0.0, 1.0);
}

half4 main(float2 p) {
  float4 cut = float4(cuts.eval(p));
  float2 at = p / side;
  float4 o = cut.a < 0.5 ? underGlass(at - middle) : lit(normalize(cut.rgb * 2.0 - 1.0), 46.0, 1.0);
  o = over(o, float3(1.0), spark(at - sparkA.xy, sparkA.z));
  o = over(o, float3(1.0), spark(at - sparkB.xy, sparkB.z));
  o = over(o, float3(1.0), spark(at - sparkC.xy, sparkC.z));
  return half4(o);
}`;

export const METAL_SKSL = `
uniform float2 rim;    // inner and outer radius of the ring (0 to 1)
${COMMON}
half4 main(float2 p) {
  float2 q = p / side - middle;
  float r = length(q);
  float across = (r - 0.5 * (rim.x + rim.y)) / (0.5 * (rim.y - rim.x));
  if (abs(across) > 1.0) return half4(underGlass(q));
  float edge = clamp((1.0 - abs(across)) * (rim.y - rim.x) * side, 0.0, 1.0);
  return half4(lit(normalize(float3(q / r * across * 1.1, 1.0)), 14.0, 1.0) * edge);
}`;

/** The lamps of the shader once more, for the sparks: the direction of each and how strong it is. */
const LAMPS = [
  -0.419, -0.499, 0.758, 1, 0.55, -0.3, 0.78, 0.85, 0.1, 0.619, 0.779, 0.8,
  -0.621, 0.281, 0.732, 0.7, 0.301, -0.723, 0.622, 0.7,
];

function lamps(x: number, y: number, z: number): number {
  'worklet';
  let sum = 0;
  for (let i = 0; i < 20; i += 4) {
    const lz = LAMPS[i + 2]!;
    const seen = 2 * z * (x * LAMPS[i]! + y * LAMPS[i + 1]! + z * lz) - lz;
    if (seen > 0) sum += LAMPS[i + 3]! * Math.pow(seen, 46);
  }
  return sum;
}

/** Of each facet: where it is (2), which way it looks (3), what it mirrors at rest. */
const PER_FACET = 6;

/** The facets as sparksOf wants them: one flat row, with everything that never changes in it. */
export function facetsAtRest(facets: readonly (readonly number[])[]): number[] {
  return facets.flatMap(([px = 0, py = 0, x = 0, y = 0, z = 1]) => [
    px,
    py,
    x,
    y,
    z,
    lamps(x, y, z),
  ]);
}

/**
 * The three facets that flash the most: x, y, brightness of each. How bright is counted from the
 * fourth one: so a spark is dark at the moment it moves over to another facet, and never jumps.
 * Runs on the UI thread in every frame of the movement, hence the plain loops.
 */
export function sparksOf(
  facets: readonly number[],
  tiltX: number,
  tiltY: number
): number[] {
  'worklet';
  const cx = Math.cos(tiltX);
  const sx = Math.sin(tiltX);
  const cy = Math.cos(tiltY);
  const sy = Math.sin(tiltY);
  const best = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  let fourth = 0;
  for (let f = 0; f < facets.length; f += PER_FACET) {
    const x = facets[f + 2]!;
    const y = facets[f + 3]!;
    const z = facets[f + 4]!;
    const depth = z * cx - x * sx;
    const flash =
      lamps(x * cx + z * sx, y * cy - depth * sy, y * sy + depth * cy) -
      facets[f + 5]!;
    if (flash <= fourth) continue;
    let at = 0;
    while (at < 9 && flash <= best[at + 2]!) at += 3;
    if (at >= 9) {
      fourth = flash;
      continue;
    }
    fourth = Math.max(fourth, best[8]!);
    for (let i = 8; i >= at + 3; i--) best[i] = best[i - 3]!;
    best[at] = facets[f]!;
    best[at + 1] = facets[f + 1]!;
    best[at + 2] = flash;
  }
  for (let i = 2; i < 9; i += 3)
    best[i] = Math.min(1, Math.max(0, best[i]! - fourth) * 2.6);
  return best;
}
