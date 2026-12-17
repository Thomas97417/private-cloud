const numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

export function formatFileSize(bytes: number) {
  if (bytes < 1_000) return `${bytes} o`;
  if (bytes < 1_000_000) return `${numberFormat.format(bytes / 1_000)} Ko`;
  if (bytes < 1_000_000_000) return `${numberFormat.format(bytes / 1_000_000)} Mo`;
  return `${numberFormat.format(bytes / 1_000_000_000)} Go`;
}
