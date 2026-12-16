export const ribbonShader = `#version 300 es
precision highp float;
uniform vec2 uView;
uniform vec4 uPose;
uniform float uSweep;
uniform vec2 uRipple;
out vec4 outColor;

float hash(float n) {
  n = fract(n * 0.1031);
  n *= n + 33.33;
  return fract(n * (n + n));
}

float noise(float x) {
  float i = floor(x);
  return mix(hash(i), hash(i + 1.0), smoothstep(0.0, 1.0, fract(x)));
}

float glow(float distance, float width) {
  float d = distance / width;
  return 1.0 / (1.0 + d * d);
}

// A twist foreshortens each sheet of silk. The threads converge and
// reflect more light as the sheet turns edge-on.
vec3 silk(vec2 p, float center, float angle, float radius, vec3 tint) {
  float width = radius * length(vec2(cos(angle), 0.225));
  float v = (p.y - center) / width;
  float edge = abs(v) - 1.0;
  float aa = fwidth(v);
  float mask = 1.0 - smoothstep(-aa, aa, edge);
  float fold = v + 0.25 * sin(angle + v * 1.8);
  float thread = fold * 64.0;
  float detail = 1.0 - smoothstep(0.35, 1.6, fwidth(thread));
  float fiber = mix(0.5, noise(thread), detail);
  float sheen = 0.1 + 0.57 * noise(fold * 5.0 + 8.0) + 0.33 * noise(fold * 24.0);
  float specular = glow(fold - 0.32, 0.11) + 0.6 * glow(fold + 0.68, 0.05);
  float surface = (0.28 + 1.65 * specular) * sheen * (0.12 + 1.86 * fiber);
  float rim = glow(edge, 0.1) * 0.18 + glow(edge, max(aa, 0.006)) * 0.58;
  float light = 0.46 + 2.7 * pow(abs(sin(angle)), 4.0);
  float flash = glow(p.x + 0.07 * sin(angle) - mix(-0.75, 0.85, uSweep), 0.12);
  flash *= sin(3.14159 * uSweep);
  vec3 highlight = mix(vec3(0.55, 0.78, 1.0), vec3(1.0, 0.5, 0.26), uPose.w);
  vec3 threadColor = mix(tint, highlight, 0.47 + 0.47 * sin(angle + v * 2.0));
  return threadColor * (light + 1.5 * flash) * (mask * surface + rim + 0.13 * glow(edge, 0.6));
}

void main() {
  vec2 p = gl_FragCoord.xy / uView - 0.5;
  float x = p.x;
  float bend = 5.2 * x + uPose.y;
  float angle = 3.2 * x + 0.23 * sin(bend) + uPose.z;
  float center = 0.035 + uPose.x * x + (0.117 - 0.14 * max(uPose.x, 0.0)) * sin(bend);

  // Standing waves keep the centerline pinned at the middle and both ends.
  center += 0.0045 * sin(6.283185 * x) * uRipple.x;
  angle += 0.018 * cos(3.141593 * x) * uRipple.y;

  vec3 tint = mix(vec3(0.19, 0.24, 1.0), vec3(1.0, 0.12, 0.44), uPose.w);
  vec3 color = vec3(0.077, 0.039, 0.108) + 0.13 * tint * glow(p.y - center, 0.28);
  color += 0.42 * silk(p, center - 0.088 * sin(angle), angle + 1.2, 0.18, tint);
  color += silk(p, center, angle, 0.155, tint);
  color += 0.17 * silk(p, center + 0.078 * cos(bend), angle - 0.85, 0.22, tint);

  float grain = hash(dot(gl_FragCoord.xy, vec2(1.0, 139.37)));
  outColor = vec4(1.0 - exp(-1.3 * color) + (grain - 0.5) * 0.028, 1.0);
}`;
