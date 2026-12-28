/**
 * Recognises a picture by its first bytes, because a file's name and type can be faked. SVG is
 * left out on purpose: it can contain scripts.
 */
export function detectImage(data: Uint8Array): "image/png" | "image/jpeg" | "image/webp" | null {
  const text = Buffer.from(data.subarray(0, 12)).toString("latin1");
  if (text.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  if (text.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (text.startsWith("RIFF") && text.slice(8) === "WEBP") return "image/webp";
  return null;
}
