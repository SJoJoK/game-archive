import { createHash } from "node:crypto";

const namespace = "bce15ac1-9e8f-4cc7-b4bf-6554fa3d2d22";

export const platformNames = new Set([
  "PC", "MAC", "LIN", "PS5", "PS4", "PS3", "PS2", "PS1", "VITA", "PSP",
  "XSX", "XONE", "X360", "XBOX", "NS", "NS 2", "WIIU", "Wii", "3DS", "DS",
  "GBA", "IPHN", "IPAD", "ANDR", "SD", "Stadia", "ARC",
]);

export function uuidV5(name) {
  const namespaceBytes = Buffer.from(namespace.replaceAll("-", ""), "hex");
  const bytes = createHash("sha1").update(namespaceBytes).update(name).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function splitTitle(rawTitle) {
  if ((rawTitle.codePointAt(0) ?? 0) <= 0x7f) return { title: rawTitle, originalTitle: null };
  const match = rawTitle.match(/\s(?=[A-Z0-9][A-Za-z0-9À-ž'’:.!&-])/);
  if (!match || match.index === undefined) return { title: rawTitle, originalTitle: null };
  return {
    title: rawTitle.slice(0, match.index).trim(),
    originalTitle: rawTitle.slice(match.index + 1).trim() || null,
  };
}

export function parseDescriptor(descriptor) {
  const tokens = descriptor.split("/").map((token) => token.trim()).filter(Boolean);
  const dates = tokens.filter((token) => /^\d{4}-\d{2}-\d{2}$/.test(token));
  const platforms = tokens.filter((token) => platformNames.has(token));
  const genres = tokens.filter((token) => !platformNames.has(token) && !/^\d{4}-\d{2}-\d{2}$/.test(token));
  return { platforms, genres, releaseDates: [...new Set(dates)] };
}

export function assertUnique(values, label) {
  const seen = new Set();
  for (const value of values) {
    if (!value || seen.has(value)) throw new Error(`${label} is missing or duplicated: ${value}`);
    seen.add(value);
  }
}
