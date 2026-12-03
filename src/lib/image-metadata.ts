/**
 * Removes location metadata from uploaded photos without a new dependency.
 * JPEG APP1 (EXIF and XMP), IPTC, comments, and other non-essential APP segments are dropped.
 * PNG text/EXIF chunks and WebP EXIF/XMP chunks are dropped.
 * A camera orientation other than "normal" is written back as a tiny EXIF block that contains
 * only that tag, so portraits are not turned sideways and GPS cannot hide in the file.
 */

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function u16(buf: Buffer, offset: number, le: boolean): number | null {
  if (offset < 0 || offset + 2 > buf.length) return null;
  return le ? buf.readUInt16LE(offset) : buf.readUInt16BE(offset);
}

function u32(buf: Buffer, offset: number, le: boolean): number | null {
  if (offset < 0 || offset + 4 > buf.length) return null;
  return le ? buf.readUInt32LE(offset) : buf.readUInt32BE(offset);
}

/** Orientation 1–8 from a TIFF header, or null when the file has none or cannot be read. */
export function readOrientation(tiff: Buffer): number | null {
  if (tiff.length < 16) return null;
  const order = tiff.toString("ascii", 0, 2);
  const le = order === "II";
  if (!le && order !== "MM") return null;
  if (u16(tiff, 2, le) !== 42) return null;
  const ifd = u32(tiff, 4, le);
  if (ifd === null) return null;
  const count = u16(tiff, ifd, le);
  if (count === null || count > 256 || ifd + 2 + count * 12 > tiff.length) return null;
  for (let i = 0; i < count; i++) {
    const entry = ifd + 2 + i * 12;
    if (u16(tiff, entry, le) !== 0x0112) continue;
    const type = u16(tiff, entry + 2, le);
    const n = u32(tiff, entry + 4, le);
    if (n === null || n < 1) return null;
    const value = type === 3 ? u16(tiff, entry + 8, le) : type === 4 ? u32(tiff, entry + 8, le) : null;
    return value !== null && value >= 1 && value <= 8 ? value : null;
  }
  return null;
}

/** Little-endian TIFF whose only tag is Orientation. */
function minimalTiff(orientation: number): Buffer {
  const out = Buffer.alloc(26);
  out.write("II", 0, "ascii");
  out.writeUInt16LE(42, 2);
  out.writeUInt32LE(8, 4);
  out.writeUInt16LE(1, 8);
  out.writeUInt16LE(0x0112, 10);
  out.writeUInt16LE(3, 12);
  out.writeUInt32LE(1, 14);
  out.writeUInt16LE(orientation, 18);
  return out;
}

function jpegApp1(content: Buffer): Buffer {
  const out = Buffer.alloc(4 + content.length);
  out[0] = 0xff;
  out[1] = 0xe1;
  out.writeUInt16BE(content.length + 2, 2);
  content.copy(out, 4);
  return out;
}

function xmpOrientation(content: Buffer): number | null {
  const match = content.toString("latin1").match(/tiff:Orientation(?:>|=["'])(\d)/);
  if (!match) return null;
  const n = Number(match[1]);
  return n >= 1 && n <= 8 ? n : null;
}

function withOrientation(parts: Buffer[], orientation: number | null): Buffer {
  if (orientation && orientation > 1 && orientation <= 8) {
    const exif = Buffer.concat([Buffer.from("Exif\0\0", "ascii"), minimalTiff(orientation)]);
    parts.splice(1, 0, jpegApp1(exif));
  }
  return Buffer.concat(parts);
}

/**
 * Keep JFIF (APP0), ICC profiles, and Adobe APP14. Drop EXIF, XMP, IPTC, comments,
 * and every other APP segment — those are where phone GPS lives.
 */
function jpegDecision(marker: number, content: Buffer): { keep: boolean; orientation?: number } {
  if (marker === 0xe1) {
    let orientation: number | undefined;
    if (content.subarray(0, 6).toString("ascii") === "Exif\0\0") {
      orientation = readOrientation(content.subarray(6)) ?? undefined;
    } else {
      orientation = xmpOrientation(content) ?? undefined;
    }
    return { keep: false, orientation };
  }
  if (marker === 0xed || marker === 0xfe) return { keep: false };
  if (marker >= 0xe2 && marker <= 0xef && marker !== 0xee) {
    if (marker === 0xe2 && content.subarray(0, 11).toString("ascii") === "ICC_PROFILE") return { keep: true };
    return { keep: false };
  }
  return { keep: true };
}

function stripJpeg(buf: Buffer): Buffer | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  const parts: Buffer[] = [Buffer.from([0xff, 0xd8])];
  let orientation: number | null = null;
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) return null;
    while (i < buf.length && buf[i] === 0xff) i++;
    if (i >= buf.length) return null;
    const marker = buf[i++];
    if (marker === 0x00) return null;
    if (marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(Buffer.from([0xff, marker]));
      if (marker === 0xd9) return withOrientation(parts, orientation);
      continue;
    }
    if (i + 2 > buf.length) return null;
    const len = buf.readUInt16BE(i);
    if (len < 2 || i + len > buf.length) return null;
    const content = buf.subarray(i + 2, i + len);
    if (marker === 0xda) {
      parts.push(buf.subarray(i - 2, buf.length));
      return withOrientation(parts, orientation);
    }
    const decision = jpegDecision(marker, content);
    if (decision.orientation) orientation = orientation ?? decision.orientation;
    if (decision.keep) {
      parts.push(Buffer.from([0xff, marker]));
      parts.push(buf.subarray(i, i + len));
    }
    i += len;
  }
  return withOrientation(parts, orientation);
}

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c ^= data[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

const PNG_DROP = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME"]);

function stripPng(buf: Buffer): Buffer | null {
  if (!buf.subarray(0, 8).equals(PNG_SIG)) return null;
  const parts: Buffer[] = [PNG_SIG];
  let orientation: number | null = null;
  let sawEnd = false;
  let i = 8;
  while (i + 12 <= buf.length) {
    const len = buf.readUInt32BE(i);
    if (len > buf.length || i + 12 + len > buf.length) return null;
    const type = buf.toString("ascii", i + 4, i + 8);
    const data = buf.subarray(i + 8, i + 8 + len);
    if (type === "eXIf") {
      const tiff = data.subarray(0, 6).toString("ascii") === "Exif\0\0" ? data.subarray(6) : data;
      orientation = orientation ?? readOrientation(tiff);
    }
    if (!PNG_DROP.has(type)) parts.push(buf.subarray(i, i + 12 + len));
    i += 12 + len;
    if (type === "IEND") {
      sawEnd = true;
      break;
    }
  }
  if (!sawEnd) return null;
  if (orientation && orientation > 1) {
    const end = parts.pop();
    if (!end) return null;
    parts.push(pngChunk("eXIf", minimalTiff(orientation)), end);
  }
  return Buffer.concat(parts);
}

function stripWebp(buf: Buffer): Buffer | null {
  if (buf.length < 12 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  const chunks: { id: string; data: Buffer }[] = [];
  let i = 12;
  while (i + 8 <= buf.length) {
    const id = buf.toString("ascii", i, i + 4);
    const size = buf.readUInt32LE(i + 4);
    const start = i + 8;
    if (size > buf.length || start + size > buf.length) return null;
    chunks.push({ id, data: Buffer.from(buf.subarray(start, start + size)) });
    i = start + size + (size & 1);
  }
  let orientation: number | null = null;
  const kept: { id: string; data: Buffer }[] = [];
  for (const chunk of chunks) {
    if (chunk.id === "EXIF") {
      const tiff = chunk.data.subarray(0, 6).toString("ascii") === "Exif\0\0" ? chunk.data.subarray(6) : chunk.data;
      orientation = orientation ?? readOrientation(tiff);
      continue;
    }
    if (chunk.id === "XMP ") continue;
    kept.push(chunk);
  }
  const keepOrientation = orientation !== null && orientation > 1;
  if (keepOrientation) kept.push({ id: "EXIF", data: minimalTiff(orientation!) });
  const vp8x = kept.find((chunk) => chunk.id === "VP8X");
  if (vp8x && vp8x.data.length >= 1) {
    const flags = Buffer.from(vp8x.data);
    if (keepOrientation) flags[0] |= 0b00000100;
    else flags[0] &= ~0b00000100;
    flags[0] &= ~0b00001000;
    vp8x.data = flags;
  }
  const body: Buffer[] = [];
  for (const chunk of kept) {
    const header = Buffer.alloc(8);
    header.write(chunk.id, 0, 4, "ascii");
    header.writeUInt32LE(chunk.data.length, 4);
    body.push(header, chunk.data);
    if (chunk.data.length & 1) body.push(Buffer.from([0]));
  }
  const payload = Buffer.concat(body);
  const out = Buffer.alloc(12 + payload.length);
  out.write("RIFF", 0, "ascii");
  out.writeUInt32LE(4 + payload.length, 4);
  out.write("WEBP", 8, "ascii");
  payload.copy(out, 12);
  return out;
}

/** Returns a copy with location metadata removed, or null when the file is not a safe image. */
export function stripImageMetadata(buf: Buffer): Buffer | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return stripJpeg(buf);
  if (buf.length >= 8 && buf.subarray(0, 8).equals(PNG_SIG)) return stripPng(buf);
  if (buf.length >= 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return stripWebp(buf);
  return null;
}
