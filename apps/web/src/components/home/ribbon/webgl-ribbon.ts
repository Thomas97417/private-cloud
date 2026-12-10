import type { RibbonRenderer } from "./draw-ribbon";
import { ribbonColumns, vertexSize } from "./ribbon-mesh";
import { ribbonFragmentShader, ribbonVertexShader } from "./ribbon-shaders";

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;

  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;

  gl.deleteShader(shader);
  return null;
}

function createProgram(gl: WebGLRenderingContext) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, ribbonVertexShader);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, ribbonFragmentShader);
  const program = gl.createProgram();

  if (program && vertex && fragment) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  if (vertex) gl.deleteShader(vertex);
  if (fragment) gl.deleteShader(fragment);
  if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) return program;

  if (program) gl.deleteProgram(program);
  return null;
}

function triangleIndices(rows: number) {
  const data = new Uint16Array((rows - 1) * (ribbonColumns - 1) * 6);
  let index = 0;

  for (let row = 0; row < rows - 1; row += 1) {
    for (let column = 0; column < ribbonColumns - 1; column += 1) {
      const start = row * ribbonColumns + column;
      const next = start + ribbonColumns;
      data[index++] = start;
      data[index++] = next;
      data[index++] = start + 1;
      data[index++] = start + 1;
      data[index++] = next;
      data[index++] = next + 1;
    }
  }
  return data;
}

export function createWebGlRibbon(canvas: HTMLCanvasElement): RibbonRenderer | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, depth: false });
  if (!gl) return null;

  const program = createProgram(gl);
  if (!program) return null;

  const vertices = gl.createBuffer();
  const triangles = gl.createBuffer();
  if (!vertices || !triangles) {
    gl.deleteBuffer(vertices);
    gl.deleteBuffer(triangles);
    gl.deleteProgram(program);
    return null;
  }

  const viewport = gl.getUniformLocation(program, "uViewport");
  let allocatedRows = 0;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
  gl.clearColor(0, 0, 0, 0);

  const stride = vertexSize * Float32Array.BYTES_PER_ELEMENT;
  const attributes = [
    { name: "aPosition", size: 2, offset: 0 },
    { name: "aNormal", size: 3, offset: 2 },
    { name: "aAcross", size: 1, offset: 5 },
    { name: "aOpacity", size: 1, offset: 6 },
  ];
  for (const { name, size, offset } of attributes) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, stride, offset * Float32Array.BYTES_PER_ELEMENT);
  }

  return {
    draw(mesh, width, height) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const rows = mesh.length / (ribbonColumns * vertexSize);
      if (rows < 2) return;

      if (rows > allocatedRows) {
        allocatedRows = rows + 32;
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangleIndices(allocatedRows), gl.STATIC_DRAW);
      }
      gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW);
      gl.uniform2f(viewport, width, height);
      gl.drawElements(gl.TRIANGLES, (rows - 1) * (ribbonColumns - 1) * 6, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteBuffer(vertices);
      gl.deleteBuffer(triangles);
      gl.deleteProgram(program);
    },
  };
}
