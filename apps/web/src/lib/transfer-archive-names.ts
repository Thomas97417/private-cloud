import type { TransferFile } from "@private-cloud/backend/shared/transfers";

const encoder = new TextEncoder();

export function archiveManifest(files: TransferFile[]): TransferFile[] {
  const used = new Set<string>();

  return files.map(({ name, size }) => {
    let safeName =
      name.replace(/[\\/:*?"<>|\x00-\x1f\x7f]/g, "_").trim().replace(/[. ]+$/, "") ||
      "fichier";
    if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(safeName)) {
      safeName = `_${safeName}`;
    }

    const dot = safeName.lastIndexOf(".");
    const suffix = dot > 0 ? safeName.slice(dot) : "";
    const extension = encoder.encode(suffix).length <= 32 ? suffix : "";
    const stem = extension ? safeName.slice(0, dot) : safeName;

    let nameInZip = fitName(stem, extension);
    for (let copy = 2; used.has(nameKey(nameInZip)); copy += 1) {
      nameInZip = fitName(stem, ` (${copy})${extension}`);
    }
    used.add(nameKey(nameInZip));
    return { name: nameInZip, size };
  });
}

function nameKey(name: string) {
  return name.normalize("NFC").toLowerCase();
}

function fitName(stem: string, suffix: string) {
  let bytesLeft = 255 - encoder.encode(suffix).length;
  let prefix = "";
  for (const character of stem) {
    bytesLeft -= encoder.encode(character).length;
    if (bytesLeft < 0) break;
    prefix += character;
  }
  return `${prefix.replace(/[. ]+$/, "") || "fichier"}${suffix}`;
}
