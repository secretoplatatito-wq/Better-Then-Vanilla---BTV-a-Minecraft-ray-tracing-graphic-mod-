import type { CustomHomescreenMedia } from './homescreenMedia';

export interface BinaryAsset {
  path: string;
  data: Uint8Array;
}

// Precomputed CRC32 table for valid PNG chunks
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array, start = 0, end = bytes.length): number {
  let c = 0xffffffff;
  for (let i = start; i < end; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let s1 = 1;
  let s2 = 0;
  const MOD = 65521;
  for (let i = 0; i < bytes.length; i++) {
    s1 = (s1 + bytes[i]) % MOD;
    s2 = (s2 + s1) % MOD;
  }
  return ((s2 << 16) | s1) >>> 0;
}

function writeU32BE(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = (val >>> 24) & 0xff;
  buf[offset + 1] = (val >>> 16) & 0xff;
  buf[offset + 2] = (val >>> 8) & 0xff;
  buf[offset + 3] = val & 0xff;
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  writeU32BE(out, 0, data.length);
  out[4] = type.charCodeAt(0);
  out[5] = type.charCodeAt(1);
  out[6] = type.charCodeAt(2);
  out[7] = type.charCodeAt(3);
  out.set(data, 8);
  const crc = crc32(out, 4, 8 + data.length);
  writeU32BE(out, 8 + data.length, crc);
  return out;
}

/**
 * Pure TypeScript RGBA PNG encoder (works identically in Browser and Node.js).
 * Uses valid zlib stored DEFLATE blocks so every image decoder (Android, Bedrock, Chromium, PIL)
 * opens it natively with zero platform dependencies.
 */
export function encodeRgbaPng(width: number, height: number, rgba: Uint8Array): Uint8Array {
  const rowBytes = width * 4;
  const rawLen = height * (1 + rowBytes);
  const raw = new Uint8Array(rawLen);
  for (let y = 0; y < height; y++) {
    const rawRow = y * (1 + rowBytes);
    raw[rawRow] = 0; // Filter type 0 (None)
    raw.set(rgba.subarray(y * rowBytes, (y + 1) * rowBytes), rawRow + 1);
  }

  // Wrap raw scanlines in valid zlib stream using uncompressed DEFLATE blocks (max 65535 bytes each)
  const MAX_BLOCK = 65535;
  const numBlocks = Math.max(1, Math.ceil(rawLen / MAX_BLOCK));
  const zlibLen = 2 + rawLen + numBlocks * 5 + 4;
  const zlib = new Uint8Array(zlibLen);
  zlib[0] = 0x78;
  zlib[1] = 0x01;

  let zPos = 2;
  let rPos = 0;
  while (rPos < rawLen || numBlocks === 1) {
    const remaining = rawLen - rPos;
    const blockLen = Math.min(MAX_BLOCK, remaining);
    const isFinal = rPos + blockLen >= rawLen;
    zlib[zPos++] = isFinal ? 0x01 : 0x00;
    zlib[zPos++] = blockLen & 0xff;
    zlib[zPos++] = (blockLen >>> 8) & 0xff;
    const nlen = ~blockLen & 0xffff;
    zlib[zPos++] = nlen & 0xff;
    zlib[zPos++] = (nlen >>> 8) & 0xff;
    if (blockLen > 0) {
      zlib.set(raw.subarray(rPos, rPos + blockLen), zPos);
      zPos += blockLen;
      rPos += blockLen;
    }
    if (isFinal) break;
  }
  writeU32BE(zlib, zPos, adler32(raw));

  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrData = new Uint8Array(13);
  writeU32BE(ihdrData, 0, width);
  writeU32BE(ihdrData, 4, height);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  const ihdr = makeChunk('IHDR', ihdrData);
  const idat = makeChunk('IDAT', zlib);
  const iend = makeChunk('IEND', new Uint8Array(0));

  const out = new Uint8Array(sig.length + ihdr.length + idat.length + iend.length);
  let off = 0;
  out.set(sig, off);
  off += sig.length;
  out.set(ihdr, off);
  off += ihdr.length;
  out.set(idat, off);
  off += idat.length;
  out.set(iend, off);
  return out;
}

// Fast deterministic integer hash for procedural cloud/atmosphere/pixel grain
function hash2d(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise2d(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2d(xi, yi, seed);
  const b = hash2d(xi + 1, yi, seed);
  const c = hash2d(xi, yi + 1, seed);
  const d = hash2d(xi + 1, yi + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm2d(x: number, y: number, seed: number): number {
  return (
    valueNoise2d(x, y, seed) * 0.55 +
    valueNoise2d(x * 2.1, y * 2.1, seed + 17) * 0.3 +
    valueNoise2d(x * 4.3, y * 4.3, seed + 53) * 0.15
  );
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

/**
 * Generates an atmospheric 512x512 RTX-lit sky/water/cloud panorama face (0..5)
 * with realistic Rayleigh horizon scattering, volumetric cloud layers, water ripples,
 * and subtle sensor micro-dither so assets remain sharp and realistic.
 */
export function generatePanoramaFacePng(faceIndex: number, size = 512): Uint8Array {
  const rgba = new Uint8Array(size * size * 4);
  const seed = 400 + faceIndex * 73;

  for (let y = 0; y < size; y++) {
    const ny = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const nx = x / (size - 1);
      const idx = (y * size + x) * 4;
      const grain = (hash2d(x, y, seed) - 0.5) * 14;

      let r = 24;
      let g = 60;
      let b = 112;

      if (faceIndex === 4) {
        // Top sky zenith + high cirrus clouds
        const cloud = Math.max(0, fbm2d(nx * 5.5, ny * 5.5, seed) - 0.48) * 1.9;
        r = 34 + cloud * 175 + ny * 18;
        g = 82 + cloud * 150 + ny * 32;
        b = 158 + cloud * 92 + ny * 26;
      } else if (faceIndex === 5) {
        // Deep ocean water reflection floor with caustic highlights
        const wave = fbm2d(nx * 14, ny * 14, seed);
        const caustic = Math.max(0, 1 - Math.abs(wave - 0.52) * 9.5);
        r = 12 + caustic * 78;
        g = 52 + wave * 35 + caustic * 118;
        b = 82 + wave * 42 + caustic * 124;
      } else {
        // Side horizon faces 0..3: Sky dome -> sunset glow -> distant voxel ridge -> reflective ocean
        if (ny < 0.56) {
          const skyT = ny / 0.56;
          const cloud = Math.max(0, fbm2d(nx * 5 + faceIndex * 2.3, ny * 6.5, seed) - 0.5) * 2.1;
          const sunGlow =
            faceIndex === 0
              ? Math.exp(-((nx - 0.5) * (nx - 0.5) * 18 + (ny - 0.45) * (ny - 0.45) * 24))
              : faceIndex === 1 || faceIndex === 3
                ? Math.exp(-((ny - 0.5) * (ny - 0.5) * 20)) * 0.35
                : 0;

          r = 28 + skyT * 142 + sunGlow * 125 + cloud * (150 + skyT * 60);
          g = 76 + skyT * 112 + sunGlow * 76 + cloud * (135 + skyT * 45);
          b = 148 + skyT * 66 - sunGlow * 20 + cloud * 105;

          if (faceIndex === 0) {
            const dist = Math.hypot(nx - 0.5, ny - 0.44);
            if (dist < 0.055) {
              r = 255;
              g = 242;
              b = 204;
            }
          }
        } else if (ny < 0.63) {
          // Volumetric misty mountain silhouette at horizon
          const ridge = 0.56 + fbm2d(nx * 8 + faceIndex * 5.1, 1.5, seed) * 0.065;
          if (ny < ridge) {
            r = 158 + (faceIndex === 0 ? 55 : 0);
            g = 176 + (faceIndex === 0 ? 22 : 0);
            b = 202;
          } else {
            const mist = (ny - 0.56) / 0.07;
            r = 46 + mist * 30;
            g = 86 + mist * 24;
            b = 104 + mist * 18;
          }
        } else {
          // Reflective PBR water foreground with sun specular shimmer
          const waterT = (ny - 0.63) / 0.37;
          const ripple = fbm2d(nx * 18 + faceIndex, waterT * 24, seed + 91);
          const specular =
            faceIndex === 0
              ? Math.exp(-((nx - 0.5 + (ripple - 0.5) * 0.09) ** 2) * 58) * (1 - waterT * 0.45)
              : 0;
          r = 16 + ripple * 24 + specular * 210;
          g = 62 + ripple * 36 + specular * 175;
          b = 94 + ripple * 48 + specular * 105;
        }
      }

      rgba[idx] = clampByte(r + grain);
      rgba[idx + 1] = clampByte(g + grain);
      rgba[idx + 2] = clampByte(b + grain);
      rgba[idx + 3] = 255;
    }
  }
  return encodeRgbaPng(size, size, rgba);
}

/**
 * Generates a vertical 512x2560 (5-frame, 512x512 per frame) animated flipbook texture
 * used by btv-homescreen subpacks/animated (`anim_type: "flip_book"`).
 */
export function generateAnimatedBgFlipbookPng(frameWidth = 512, frameCount = 5): Uint8Array {
  const totalHeight = frameWidth * frameCount;
  const rgba = new Uint8Array(frameWidth * totalHeight * 4);

  for (let f = 0; f < frameCount; f++) {
    const phase = (f / frameCount) * Math.PI * 2;
    const cloudShift = f * 0.85;
    const seed = 900 + f * 31;

    for (let y = 0; y < frameWidth; y++) {
      const ny = y / (frameWidth - 1);
      const outY = f * frameWidth + y;
      for (let x = 0; x < frameWidth; x++) {
        const nx = x / (frameWidth - 1);
        const idx = (outY * frameWidth + x) * 4;
        const grain = (hash2d(x, outY, seed) - 0.5) * 14;
        const pulse = 0.5 + 0.5 * Math.sin(phase + nx * 3.0);

        let r: number;
        let g: number;
        let b: number;

        if (ny < 0.58) {
          const skyT = ny / 0.58;
          const cloud = Math.max(0, fbm2d(nx * 5.2 + cloudShift, ny * 6.0, 777) - 0.47) * 2.1;
          const sunGlow = Math.exp(-((nx - 0.5) ** 2 * 14 + (ny - 0.44) ** 2 * 22)) * (0.85 + 0.15 * pulse);
          r = 26 + skyT * 135 + sunGlow * 130 + cloud * 165;
          g = 72 + skyT * 108 + sunGlow * 85 + cloud * 145;
          b = 148 + skyT * 68 + cloud * 112;
        } else {
          const waterT = (ny - 0.58) / 0.42;
          const ripple = fbm2d(nx * 16 + Math.sin(phase) * 0.6, waterT * 22 + f * 0.4, 888);
          const specular = Math.exp(-((nx - 0.5 + (ripple - 0.5) * 0.1) ** 2) * 48) * (0.75 + 0.25 * pulse);
          r = 16 + ripple * 28 + specular * 215;
          g = 64 + ripple * 38 + specular * 170;
          b = 96 + ripple * 50 + specular * 110;
        }

        rgba[idx] = clampByte(r + grain);
        rgba[idx + 1] = clampByte(g + grain);
        rgba[idx + 2] = clampByte(b + grain);
        rgba[idx + 3] = 255;
      }
    }
  }
  return encodeRgbaPng(frameWidth, totalHeight, rgba);
}

/**
 * Generates a crisp 1024x576 widescreen static PNG menu background (`subpacks/png`).
 */
export function generateStaticBgPng(width = 1024, height = 576): Uint8Array {
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const ny = y / (height - 1);
    for (let x = 0; x < width; x++) {
      const nx = x / (width - 1);
      const idx = (y * width + x) * 4;
      const grain = (hash2d(x, y, 1201) - 0.5) * 14;

      let r: number;
      let g: number;
      let b: number;
      if (ny < 0.6) {
        const skyT = ny / 0.6;
        const cloud = Math.max(0, fbm2d(nx * 7.2, ny * 5.8, 1205) - 0.47) * 2.0;
        const sunGlow = Math.exp(-((nx - 0.68) ** 2 * 16 + (ny - 0.42) ** 2 * 26));
        r = 22 + skyT * 138 + sunGlow * 130 + cloud * 162;
        g = 68 + skyT * 106 + sunGlow * 82 + cloud * 145;
        b = 142 + skyT * 74 + cloud * 112;
      } else {
        const waterT = (ny - 0.6) / 0.4;
        const ripple = fbm2d(nx * 24, waterT * 26, 1210);
        const spec = Math.exp(-((nx - 0.68 + (ripple - 0.5) * 0.08) ** 2) * 65);
        r = 14 + ripple * 24 + spec * 215;
        g = 58 + ripple * 36 + spec * 172;
        b = 92 + ripple * 48 + spec * 105;
      }

      rgba[idx] = clampByte(r + grain);
      rgba[idx + 1] = clampByte(g + grain);
      rgba[idx + 2] = clampByte(b + grain);
      rgba[idx + 3] = 255;
    }
  }
  return encodeRgbaPng(width, height, rgba);
}

// 5x7 crisp bitmap font for "BETTER THAN VANILLA" PNG title generation
const FONT_5X7: Record<string, string[]> = {
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

/**
 * Generates crisp transparent-backed Minecraft-styled "BETTER THAN VANILLA" logo PNG (768x160).
 */
export function generateTitleBannerPng(): Uint8Array {
  const width = 768;
  const height = 160;
  const rgba = new Uint8Array(width * height * 4);
  const text = 'BETTER THAN VANILLA';
  const scale = 6;
  const charAdvance = 6 * scale;
  const totalTextWidth = text.length * charAdvance - scale;
  const startX = Math.floor((width - totalTextWidth) / 2);
  const startY = 36;

  // Draw grass-stone voxel plaque + 3D extruded emerald/white block letters
  for (let y = 18; y < height - 18; y++) {
    for (let x = 24; x < width - 24; x++) {
      const idx = (y * width + x) * 4;
      const border = y < 24 || y >= height - 24 || x < 30 || x >= width - 30;
      const grassBand = y >= 24 && y < 34;
      const n = (hash2d(x >> 2, y >> 2, 33) - 0.5) * 18;
      if (border) {
        rgba[idx] = 16;
        rgba[idx + 1] = 185;
        rgba[idx + 2] = 129;
        rgba[idx + 3] = 240;
      } else if (grassBand) {
        rgba[idx] = clampByte(66 + n);
        rgba[idx + 1] = clampByte(142 + n);
        rgba[idx + 2] = clampByte(62 + n);
        rgba[idx + 3] = 235;
      } else {
        rgba[idx] = clampByte(28 + n);
        rgba[idx + 1] = clampByte(34 + n);
        rgba[idx + 2] = clampByte(44 + n);
        rgba[idx + 3] = 230;
      }
    }
  }

  for (let ci = 0; ci < text.length; ci++) {
    const glyph = FONT_5X7[text[ci]] ?? FONT_5X7[' '];
    const gx = startX + ci * charAdvance;
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] !== '1') continue;
        // 3D shadow first, then bright foreground
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const shX = gx + col * scale + sx + 4;
            const shY = startY + row * scale + sy + 4;
            if (shX < width && shY < height) {
              const sIdx = (shY * width + shX) * 4;
              rgba[sIdx] = 6;
              rgba[sIdx + 1] = 52;
              rgba[sIdx + 2] = 38;
              rgba[sIdx + 3] = 255;
            }
          }
        }
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const px = gx + col * scale + sx;
            const py = startY + row * scale + sy;
            if (px < width && py < height) {
              const pIdx = (py * width + px) * 4;
              const topHighlight = row <= 2;
              rgba[pIdx] = topHighlight ? 248 : 206;
              rgba[pIdx + 1] = topHighlight ? 252 : 244;
              rgba[pIdx + 2] = topHighlight ? 255 : 228;
              rgba[pIdx + 3] = 255;
            }
          }
        }
      }
    }
  }

  return encodeRgbaPng(width, height, rgba);
}

/**
 * Generates the BTV pack icon (256x256 vanilla grass/stone block with glowing emerald BTV monogram).
 */
export function generatePackIconPng(size = 256): Uint8Array {
  const rgba = new Uint8Array(size * size * 4);
  const blockRes = 16;
  const cell = size / blockRes;
  for (let y = 0; y < size; y++) {
    const gy = Math.floor(y / cell);
    for (let x = 0; x < size; x++) {
      const gx = Math.floor(x / cell);
      const idx = (y * size + x) * 4;
      const texNoise = (hash2d(gx, gy, 505) - 0.5) * 26;
      const micro = (hash2d(x, y, 509) - 0.5) * 8;
      let r = 92;
      let g = 66;
      let b = 44;

      if (gy <= 3 || (gy === 4 && (gx + (hash2d(gx, 0, 12) > 0.45 ? 1 : 0)) % 2 === 0)) {
        r = 76;
        g = 146;
        b = 64;
      } else if (gy >= 11) {
        r = 104;
        g = 108;
        b = 114;
      }

      // Draw crisp glowing diamond/emerald RTX core frame in center
      const inCore = gx >= 4 && gx <= 11 && gy >= 4 && gy <= 11;
      const isBorder = inCore && (gx === 4 || gx === 11 || gy === 4 || gy === 11);
      if (isBorder) {
        r = 16;
        g = 210;
        b = 148;
      } else if (inCore) {
        r = 22;
        g = 168;
        b = 128;
      }
      if (gx >= 6 && gx <= 9 && gy >= 6 && gy <= 9) {
        r = 152;
        g = 255;
        b = 222;
      }

      rgba[idx] = clampByte(r + texNoise + micro);
      rgba[idx + 1] = clampByte(g + texNoise + micro);
      rgba[idx + 2] = clampByte(b + texNoise + micro);
      rgba[idx + 3] = 255;
    }
  }
  return encodeRgbaPng(size, size, rgba);
}

/**
 * Generates the 32x32 pixel-art item icon for btv:rtx_core (Torch + Dirt + Glass + Emerald Core).
 */
export function generateItemCoreIconPng(): Uint8Array {
  const size = 32;
  const rgba = new Uint8Array(size * size * 4);
  const paint = (x: number, y: number, w: number, h: number, r: number, g: number, b: number, a = 255) => {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
        const i = (yy * size + xx) * 4;
        rgba[i] = r;
        rgba[i + 1] = g;
        rgba[i + 2] = b;
        rgba[i + 3] = a;
      }
    }
  };
  paint(6, 20, 20, 8, 93, 64, 41); // Dirt base
  paint(6, 18, 20, 3, 76, 138, 61); // Grass top
  paint(8, 6, 16, 12, 168, 230, 255, 220); // Glass lens
  paint(10, 8, 4, 4, 236, 252, 255); // Specular glint
  paint(12, 10, 8, 8, 16, 185, 129); // Emerald core
  paint(14, 2, 4, 4, 245, 158, 11); // Torch flame tip
  return encodeRgbaPng(size, size, rgba);
}

export function generateBedrockBinaryAssets(
  target: 'bedrock_addon' | 'bedrock_homescreen' | 'bedrock',
  customHomescreen?: CustomHomescreenMedia,
): BinaryAsset[] {
  const assets: BinaryAsset[] = [];
  const prefixR = target === 'bedrock_addon' ? 'btv-r/' : '';
  const prefixH = target === 'bedrock_addon' ? 'btv-homescreen/' : '';
  const prefixB = target === 'bedrock_addon' ? 'btv-b/' : '';

  const packIcon = generatePackIconPng(256);

  if (target === 'bedrock_addon') {
    assets.push({ path: `${prefixB}pack_icon.png`, data: packIcon });
  }

  if (target === 'bedrock_addon' || target === 'bedrock_homescreen') {
    assets.push({ path: `${prefixH}pack_icon.png`, data: packIcon });
    const titlePng = customHomescreen?.titlePng ?? generateTitleBannerPng();
    assets.push({ path: `${prefixH}textures/ui/title.png`, data: titlePng });

    for (let i = 0; i < 6; i++) {
      const facePng = generatePanoramaFacePng(i, 512);
      assets.push({ path: `${prefixH}textures/ui/panorama_${i}.png`, data: facePng });
      assets.push({ path: `${prefixH}textures/ui/panorama/${i}.png`, data: facePng });
      assets.push({ path: `${prefixH}subpacks/panorama/textures/ui/panorama_${i}.png`, data: facePng });
      assets.push({ path: `${prefixH}subpacks/panorama/textures/ui/panorama/${i}.png`, data: facePng });
    }

    const animFlipbook = customHomescreen?.animatedSheetPng ?? generateAnimatedBgFlipbookPng(512, 5);
    assets.push({ path: `${prefixH}subpacks/animated/textures/ui/btv_animated_bg.png`, data: animFlipbook });

    const staticBg = customHomescreen?.staticBgPng ?? generateStaticBgPng(1024, 576);
    assets.push({ path: `${prefixH}subpacks/png/textures/ui/btv_static_bg.png`, data: staticBg });

    if (customHomescreen?.extraFiles && customHomescreen.extraFiles.length > 0) {
      const encoder = new TextEncoder();
      for (const extra of customHomescreen.extraFiles) {
        const normalized = extra.path.replace(/^\/+/, '');
        const bytes = typeof extra.data === 'string' ? encoder.encode(extra.data) : extra.data;
        assets.push({ path: `${prefixH}${normalized}`, data: bytes });
      }
    }
  }

  if (target === 'bedrock_addon' || target === 'bedrock') {
    assets.push({ path: `${prefixR}pack_icon.png`, data: packIcon });
    assets.push({ path: `${prefixR}textures/items/btv_rtx_core.png`, data: generateItemCoreIconPng() });
  }

  return assets;
}

