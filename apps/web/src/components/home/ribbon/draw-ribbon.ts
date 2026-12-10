import { ribbonColumns, vertexSize } from "./ribbon-mesh";

export type RibbonRenderer = {
  draw: (vertices: Float32Array, width: number, height: number) => void;
  dispose?: () => void;
};

export function createCanvasRibbon(canvas: HTMLCanvasElement): RibbonRenderer | null {
  const context = canvas.getContext("2d");
  if (!context) return null;

  return {
    draw(vertices, width, height) {
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      context.clearRect(0, 0, width, height);
      const rowSize = ribbonColumns * vertexSize;
      const rows = vertices.length / rowSize;
      if (rows < 2) return;

      context.beginPath();
      context.moveTo(vertices[0], vertices[1]);
      for (let row = 1; row < rows; row += 1) {
        const index = row * rowSize;
        context.lineTo(vertices[index], vertices[index + 1]);
      }
      for (let row = rows - 1; row >= 0; row -= 1) {
        const index = row * rowSize + (ribbonColumns - 1) * vertexSize;
        context.lineTo(vertices[index], vertices[index + 1]);
      }
      context.closePath();

      const violet = context.createLinearGradient(0, 0, width, 0);
      violet.addColorStop(0, "#673bad");
      violet.addColorStop(0.35, "#9764d4");
      violet.addColorStop(0.66, "#b985e8");
      violet.addColorStop(0.93, "#61349d");
      violet.addColorStop(1, "#854ac2");
      context.fillStyle = violet;
      context.fill();
    },
  };
}
