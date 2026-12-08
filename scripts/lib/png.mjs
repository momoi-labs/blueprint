// Fast in-process PNG decoder using Node's native zlib.inflateSync.
// Decodes standard 8-bit RGB/RGBA PNG screenshots directly in Node without
// base64 round-trips through a browser canvas.
import { inflateSync } from 'node:zlib';

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

export function decodePng(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer, 'base64');
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idats = [];

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    if (type === 'IHDR') {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      bitDepth = buf[dataStart + 8];
      colorType = buf[dataStart + 9];
    } else if (type === 'IDAT') {
      idats.push(buf.subarray(dataStart, dataStart + length));
    } else if (type === 'IEND') {
      break;
    }
    offset = dataStart + length + 4;
  }

  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported PNG format: bitDepth=${bitDepth} colorType=${colorType}`);
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = inflateSync(idats.length === 1 ? idats[0] : Buffer.concat(idats));
  const recon = new Uint8Array(height * stride);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const dst = y * stride;
    if (filter === 0) {
      recon.set(raw.subarray(src, src + stride), dst);
    } else if (filter === 1) {
      for (let x = 0; x < stride; x++) {
        const left = x >= bpp ? recon[dst + x - bpp] : 0;
        recon[dst + x] = (raw[src + x] + left) & 255;
      }
    } else if (filter === 2) {
      for (let x = 0; x < stride; x++) {
        const up = y > 0 ? recon[dst - stride + x] : 0;
        recon[dst + x] = (raw[src + x] + up) & 255;
      }
    } else if (filter === 3) {
      for (let x = 0; x < stride; x++) {
        const left = x >= bpp ? recon[dst + x - bpp] : 0;
        const up = y > 0 ? recon[dst - stride + x] : 0;
        recon[dst + x] = (raw[src + x] + ((left + up) >> 1)) & 255;
      }
    } else if (filter === 4) {
      for (let x = 0; x < stride; x++) {
        const left = x >= bpp ? recon[dst + x - bpp] : 0;
        const up = y > 0 ? recon[dst - stride + x] : 0;
        const upLeft = y > 0 && x >= bpp ? recon[dst - stride + x - bpp] : 0;
        recon[dst + x] = (raw[src + x] + paeth(left, up, upLeft)) & 255;
      }
    } else {
      throw new Error(`Unsupported PNG filter: ${filter}`);
    }
  }

  if (bpp === 4) return { width, height, data: recon };
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < recon.length; i += 3, j += 4) {
    rgba[j] = recon[i];
    rgba[j + 1] = recon[i + 1];
    rgba[j + 2] = recon[i + 2];
    rgba[j + 3] = 255;
  }
  return { width, height, data: rgba };
}
