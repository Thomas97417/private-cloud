import type { TransferFile } from "@private-cloud/backend/shared/transfers";

const MAX_IMAGE_PREVIEW_BYTES = 15_000_000;
const imageType = /^image\/(avif|gif|jpeg|png|webp)$/;
const imageName = /\.(avif|gif|jpe?g|png|webp)$/i;

export function canPreviewTransferImage({
  name,
  size,
  type,
}: TransferFile & { type?: string }) {
  return (
    size > 0 && size <= MAX_IMAGE_PREVIEW_BYTES &&
    (type === undefined ? imageName.test(name) : imageType.test(type))
  );
}
