import { createFullscreenShader } from "@/lib/fullscreen-shader";
import { lightfallFragmentShader } from "./lightfall-shaders";

function linearColor(hex: string) {
  return [0, 2, 4].map((index) => {
    const channel = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
}

const palette = ["f4f3fc", "e4e6f4", "a98ae2", "b9a2ff", "eee9f5"];

export function createLightfallRenderer(canvas: HTMLCanvasElement) {
  const shader = createFullscreenShader(canvas, lightfallFragmentShader);
  if (!shader) return null;

  const { gl, uniform } = shader;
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
      const clock = 9 + seconds * 0.056;
      gl.uniform1f(phase, clock % (8 * Math.PI));
      gl.uniform1f(twinkle, clock % (2 * Math.PI));
      shader.draw();
    },
    dispose: shader.dispose,
  };
}
