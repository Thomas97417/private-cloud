import { AVATAR_SIDE, MAX_AVATAR_INPUT_BYTES } from "@private-cloud/backend/shared/avatar";

// Send a fixed-size raster. Original file contents and metadata never reach storage.
export async function avatarPixels(file: File) {
  if (!file.type.startsWith("image/") || !file.size || file.size > MAX_AVATAR_INPUT_BYTES) {
    throw new Error("Invalid avatar");
  }
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = AVATAR_SIDE;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Canvas unavailable");
    const side = Math.min(image.width, image.height);
    context.fillStyle = "#fff";
    context.fillRect(0, 0, AVATAR_SIDE, AVATAR_SIDE);
    context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2,
      side, side, 0, 0, AVATAR_SIDE, AVATAR_SIDE);
    return context.getImageData(0, 0, AVATAR_SIDE, AVATAR_SIDE).data.buffer;
  } finally {
    image.close();
  }
}
