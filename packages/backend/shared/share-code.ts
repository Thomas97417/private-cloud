export const SHARE_CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
export const SHARE_CODE_GROUPS = 4;
export const SHARE_CODE_GROUP_SIZE = 4;
export const SHARE_CODE_LENGTH = SHARE_CODE_GROUPS * SHARE_CODE_GROUP_SIZE;

const group = `[${SHARE_CODE_ALPHABET}]{${SHARE_CODE_GROUP_SIZE}}`;
const pattern = new RegExp(`^${group}(?:[- ]?${group}){${SHARE_CODE_GROUPS - 1}}$`, "i");

export function formatShareCode(code: string) {
  return Array.from({ length: SHARE_CODE_GROUPS }, (_, index) => {
    const start = index * SHARE_CODE_GROUP_SIZE;
    return code.slice(start, start + SHARE_CODE_GROUP_SIZE);
  }).join("-");
}

export function normalizeShareCode(value: string) {
  if (!pattern.test(value)) return null;
  return formatShareCode(value.toLowerCase().replace(/[- ]/g, ""));
}
