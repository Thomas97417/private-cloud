/*! Lightfall by David Haz (React Bits), Copyright (c) 2026 David Haz.
 * Adapted for Fugace under MIT + Commons Clause.
 * Source: https://github.com/DavidHDev/react-bits/blob/main/src/ts-tailwind/Backgrounds/Lightfall/Lightfall.tsx
 * License: /licenses/react-bits-lightfall.txt
 */
export const lightfallFragmentShader = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uView;
uniform float uZoom;
uniform float uPhase;
uniform float uTwinkleClock;
uniform float uRings;
uniform vec3 uColors[8];
uniform int uColorCount;
uniform float uWidth;
uniform float uTail;
uniform float uTwinkle;
uniform float uHead;
uniform float uDepth;
uniform vec3 uTopColor;
out vec4 outColor;

const vec3 CAMERA = vec3(0.0, -0.8888889, -0.2222222);
const float TAU = 6.28318530718;
const float SPACING = 0.005;

uint scramble(uint x) {
  x ^= x >> 16;
  x *= 0x7feb352du;
  x ^= x >> 15;
  x *= 0x846ca68bu;
  x ^= x >> 16;
  return x;
}

float unit(uint x) {
  return float(x & 0xffffu) / 65535.0;
}

float stroke(float d, float w) {
  float s = max(0.75 * w, 0.55);
  return 0.75 * w / s * exp(-0.5 * d * d / (s * s));
}

float orb(float d, float r) {
  float s = max(0.6 * r, 0.7);
  float e = 0.6 * r / s;
  return e * e * exp(-0.5 * d * d / (s * s));
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  // Crop a 3:2 scene on narrow screens so the trails keep their size and curvature.
  float sceneWidth = max(uView.x, 1.5 * uView.y);
  vec2 p = (2.0 * frag - uView) / sceneWidth;

  vec3 dir = vec3(p, uZoom);
  vec3 exits = (1.0 - CAMERA * sign(dir)) / max(abs(dir), vec3(1e-6));
  float u = min(exits.x, min(exits.y, exits.z));
  for (int i = 0; i < 5; i++) {
    vec3 h = CAMERA + u * dir;
    vec3 h2 = h * h;
    u -= (dot(h2, h2) - 1.0) / (4.0 * dot(dir, h2 * h));
  }
  vec3 hit = CAMERA + u * dir;
  vec3 normal = hit * hit * hit;
  float facing = dot(normal, dir);
  vec3 stepX = u * (vec3(1.0, 0.0, 0.0) - dir * (normal.x / facing));
  vec3 stepY = u * (vec3(0.0, 1.0, 0.0) - dir * (normal.y / facing));
  float ring = hit.y * hit.y + hit.z * hit.z;
  float theta = atan(hit.z, hit.y);
  mat2 jacobian = mat2(
    stepX.x,
    (hit.y * stepX.z - hit.z * stepX.y) / ring,
    stepY.x,
    (hit.y * stepY.z - hit.z * stepY.y) / ring
  ) * (2.0 / sceneWidth);

  vec2 gradX = vec2(jacobian[0][0], jacobian[1][0]);
  vec2 gradTheta = vec2(jacobian[0][1], jacobian[1][1]);
  float scale = max(length(gradX), 1e-8);
  float det = max(abs(gradX.x * gradTheta.y - gradX.y * gradTheta.x), 1e-12);
  float along = scale / det;
  float skew = dot(gradX, gradTheta) / det;
  float spacing = SPACING / scale;
  float detail = smoothstep(1.6, 3.2, spacing);
  float halfWidth = min(uWidth / scale, 0.2 * spacing);
  float headRadius = min(1.52 * uWidth / scale, 0.35 * spacing);
  float headReach = 4.0 * max(0.6 * headRadius, 0.7);
  float period = TAU / uRings;

  float column = floor(hit.x / SPACING + 0.5);
  float across = (hit.x - column * SPACING) / scale;
  uint seed = scramble(uint(int(column) + 65536));
  uint next = scramble(seed);
  float delta = theta - uPhase * (1.0 + floor(unit(seed) * 16.0) / 16.0) - unit(next) * period;
  delta -= period * floor(delta / period + 0.5);
  float ahead = delta * along - across * skew;
  vec3 total = vec3(0.0);
  if (abs(ahead) <= headReach || (delta <= 0.0 && -delta * uTail <= 3.2)) {
    float behind = max(-delta, 0.0);
    float fall = exp(-uTail * behind) * (1.0 - smoothstep(0.5, 0.95, behind / (0.5 * period)));
    fall *= 1.0 - smoothstep(1.2, 3.2, uTail * behind);
    float reach = length(vec2(across, ahead));
    float trail = stroke(ahead > 0.0 ? reach : abs(across), halfWidth * mix(0.4, 1.0, fall)) * fall;
    float glint = orb(reach, headRadius) * 2.0;
    float hue = unit(seed >> 16);
    float weight = mix(1.5, 1.0 + sin(uTwinkleClock + 7.0 * hue + 4.0), uTwinkle);
    weight *= 1.0 - smoothstep(0.36, 0.5, abs(across) / spacing);
    vec3 color = uColors[min(int(hue * float(uColorCount)), uColorCount - 1)];
    vec3 hot = mix(color, vec3(1.0), uHead);
    float halo = orb(reach, 2.5 * headRadius) * 0.05;
    float fog = exp(-max(u * length(dir) - 0.6, 0.0) * 1.6 * uDepth);
    total = (trail * color + glint * hot + halo * color) * weight * fog * detail;
  }

  vec2 uv = frag / uView;
  vec2 top = vec2(2.0 * uv.x - 1.0, 1.03 - uv.y);
  float halo = exp(-5.0 * top.x * top.x - 15.0 * top.y * top.y);
  vec3 light = max(total + uTopColor * halo * 0.22, 0.0);
  vec3 color = sqrt(1.0 - exp(-1.3 * light * light / (light + 0.025)));
  float mask = smoothstep(0.0, 0.13, uv.x) * (1.0 - smoothstep(0.80, 1.0, uv.x));
  mask *= smoothstep(0.0, 0.17, uv.y);
  color *= mask;
  outColor = vec4(color, max(color.r, max(color.g, color.b)));
}`;
