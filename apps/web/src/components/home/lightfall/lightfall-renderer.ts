import { lightfallFragmentShader, lightfallVertexShader } from "./lightfall-shaders";

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function createProgram(gl: WebGL2RenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, lightfallVertexShader);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, lightfallFragmentShader);
  const program = gl.createProgram();

  if (vertex && fragment && program) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, "aPosition");
    gl.linkProgram(program);
  }

  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

function linearColor(hex: string) {
  return [0, 2, 4].map((index) => {
    const channel = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
}

const palette = ["f4f3fc", "e4e6f4", "a98ae2", "b9a2ff", "eee9f5"];

export function createLightfallRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false });
  if (!gl) return null;

  const program = createProgram(gl);
  if (!program) return null;

  const triangle = gl.createBuffer();
  if (!triangle) {
    gl.deleteProgram(program);
    return null;
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const view = uniform("uView");
  const phase = uniform("uPhase");
  const twinkle = uniform("uTwinkleClock");

  gl.uniform3fv(uniform("uColors[0]"), palette.flatMap(linearColor));
  gl.uniform1i(uniform("uColorCount"), palette.length);
  gl.uniform3fv(uniform("uTopColor"), linearColor("67518d"));
  gl.uniform1f(uniform("uZoom"), 3);
  gl.uniform1f(uniform("uRings"), 4);
  gl.uniform1f(uniform("uWidth"), 0.00044);
  gl.uniform1f(uniform("uTail"), 19);
  gl.uniform1f(uniform("uTwinkle"), 0.3);
  gl.uniform1f(uniform("uHead"), 0.65);
  gl.uniform1f(uniform("uDepth"), 0.5);

  return {
    draw(seconds: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(view, canvas.width, canvas.height);
      const clock = 9 + seconds * 0.056;
      gl.uniform1f(phase, clock % (8 * Math.PI));
      gl.uniform1f(twinkle, clock % (2 * Math.PI));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(triangle);
      gl.deleteProgram(program);
    },
  };
}
