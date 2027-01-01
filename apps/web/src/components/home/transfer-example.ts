import { formatShareCode, SHARE_CODE_GROUP_SIZE } from "@private-cloud/backend/shared/share-code";
import { env } from "@private-cloud/env/web";

const code = formatShareCode("k7m2ft49b6hn8x3d");
const shortCode = `${code.slice(0, SHARE_CODE_GROUP_SIZE)}…${code.slice(-SHARE_CODE_GROUP_SIZE)}`;

export const transferExample = {
  name: "Carnet de voyage.pdf",
  size: "12,8 Mo",
  code,
  link: `${new URL(env.VITE_SITE_URL).host}/t#${shortCode}`,
  // Scanning this example opens the demo.
  qrUrl: `${env.VITE_SITE_URL}/#fonctionnement`,
};
