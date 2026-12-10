export const ribbonVertexShader = `
attribute vec2 aPosition;
attribute vec3 aNormal;
attribute float aAcross;
attribute float aOpacity;
uniform vec2 uViewport;
varying vec3 vNormal;
varying float vAcross;
varying float vOpacity;

void main() {
  vec2 screen = aPosition / uViewport;
  gl_Position = vec4(screen.x * 2.0 - 1.0, 1.0 - screen.y * 2.0, 0.0, 1.0);
  vNormal = aNormal;
  vAcross = aAcross;
  vOpacity = aOpacity;
}
`;

export const ribbonFragmentShader = `
precision mediump float;
varying vec3 vNormal;
varying float vAcross;
varying float vOpacity;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 light = normalize(vec3(-0.49, 0.62, 0.70));
  vec3 halfLight = normalize(light + vec3(0.0, 0.0, 1.0));
  float diffuse = max(dot(normal, light), 0.0);
  float reflection = max(dot(normal, halfLight), 0.0);
  float sheen = pow(reflection, 10.0);
  float highlight = pow(reflection, 32.0);
  float fill = pow(max(dot(normal, normalize(vec3(0.65, -0.38, 0.83))), 0.0), 9.0);
  float edge = smoothstep(0.87, 1.0, abs(vAcross));

  vec3 violet = mix(vec3(0.35, 0.13, 0.59), vec3(0.55, 0.32, 0.82), diffuse);
  vec3 color = violet + vec3(0.18, 0.15, 0.17) * sheen;
  color += vec3(0.18, 0.18, 0.15) * highlight;
  color += vec3(0.15, 0.105, 0.16) * fill;
  color += vec3(0.06, 0.05, 0.07) * edge;
  gl_FragColor = vec4(color * vOpacity, vOpacity);
}
`;
