import { resolvePublicAssetUrl } from '../lib/assetUrl';

export interface CustomHomescreenExtraFile {
  path: string;
  data: Uint8Array | string;
}

export interface CustomHomescreenMedia {
  titlePng?: Uint8Array;
  staticBgPng?: Uint8Array;
  animatedSheetPng?: Uint8Array;
  animatedMetaJson?: string;
  frameWidth?: number;
  frameHeight?: number;
  frameCount?: number;
  cols?: number;
  rows?: number;
  frameDurationMs?: number;
  fps?: number;
  atlasCount?: number;
  warnings?: string[];
  mode?: 'animated' | 'static' | 'panorama';
  extraFiles?: CustomHomescreenExtraFile[];
  uiButtonExtras?: CustomHomescreenExtraFile[];
  customSplashText?: string;
  studioConfigJson?: string;
  liquidGlassUiConfig?: {
    interfaceMode: 'liquid_glass' | 'completely_transparent';
    materialId: string;
    navLayout: 'vertical' | 'horizontal';
    includeLegacyPlayScreen: boolean;
    transparentFontScale?: number;
  };
  sourceAnimatedName?: string;
  sourceStaticName?: string;
  sourceTitleName?: string;
}

export const DEFAULT_ANIMATED_GRID = {
  frameWidth: 512,
  frameHeight: 350,
  cols: 8,
  rows: 10,
  frameCount: 80,
  frameDurationMs: 140,
};

export function buildAsepriteFlipbookJson(opts?: {
  frameWidth?: number;
  frameHeight?: number;
  cols?: number;
  frameCount?: number;
  frameDurationMs?: number;
  sheetWidth?: number;
  sheetHeight?: number;
  imageName?: string;
}): string {
  const frameWidth = opts?.frameWidth ?? DEFAULT_ANIMATED_GRID.frameWidth;
  const frameHeight = opts?.frameHeight ?? DEFAULT_ANIMATED_GRID.frameHeight;
  const cols = opts?.cols ?? DEFAULT_ANIMATED_GRID.cols;
  const frameCount = opts?.frameCount ?? DEFAULT_ANIMATED_GRID.frameCount;
  const frameDurationMs = opts?.frameDurationMs ?? DEFAULT_ANIMATED_GRID.frameDurationMs;
  const rows = Math.max(1, Math.ceil(frameCount / cols));
  const sheetWidth = opts?.sheetWidth ?? cols * frameWidth;
  const sheetHeight = opts?.sheetHeight ?? rows * frameHeight;
  const imageName = opts?.imageName ?? 'btv_animated_bg.png';

  const frames = [];
  for (let i = 0; i < frameCount; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const frameRect = {
      x: col * frameWidth,
      y: row * frameHeight,
      w: frameWidth,
      h: frameHeight,
    };
    frames.push({
      filename: `btv_frame_${String(i).padStart(3, '0')}.png`,
      frame: frameRect,
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: frameWidth, h: frameHeight },
      sourceSize: { w: frameWidth, h: frameHeight },
      duration: frameDurationMs,
    });
  }

  return JSON.stringify(
    {
      frames,
      meta: {
        app: 'Better Than Vanilla MP4-to-Bedrock Converter',
        version: '2.3',
        image: imageName,
        format: 'RGBA8888',
        size: { w: sheetWidth, h: sheetHeight },
        scale: '1',
      },
    },
    null,
    2,
  );
}

export async function readBuiltinBinary(relPublicPath: string): Promise<Uint8Array | undefined> {
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    const resolved = resolvePublicAssetUrl(relPublicPath);
    const candidates = [resolved, `./${relPublicPath}`, `/${relPublicPath}`, `/src/${relPublicPath}`];
    for (const url of candidates) {
      try {
        const resp = await fetch(url);
        const contentType = resp.headers.get('content-type') ?? '';
        if (resp.ok && !contentType.toLowerCase().includes('text/html')) {
          return new Uint8Array(await resp.arrayBuffer());
        }
      } catch {
        // Try next candidate or fallback handled by caller
      }
    }
    return undefined;
  }

  try {
    const proc = (globalThis as { process?: { cwd: () => string; getBuiltinModule?: (id: string) => unknown } }).process;
    const fs = proc?.getBuiltinModule?.('node:fs') as
      | { existsSync: (p: string) => boolean; readFileSync: (p: string) => Uint8Array }
      | undefined;
    const pathMod = proc?.getBuiltinModule?.('node:path') as
      | { join: (...parts: string[]) => string }
      | undefined;
    if (fs && pathMod && proc) {
      const fullPath = pathMod.join(proc.cwd(), 'public', relPublicPath);
      if (fs.existsSync(fullPath)) {
        return new Uint8Array(fs.readFileSync(fullPath));
      }
    }
  } catch {
    // Fallback handled by caller
  }
  return undefined;
}

export async function loadCuratedPackArchives(): Promise<{
  cubeirGlowPbrZip?: Uint8Array;
  repoCombinedAddonsZip?: Uint8Array;
}> {
  const [cubeirGlowPbrZip, repoCombinedAddonsZip] = await Promise.all([
    readBuiltinBinary('assets/btv_packs/cubeir_glow_pbr.zip'),
    readBuiltinBinary('assets/btv_packs/repo_combined_addons.zip'),
  ]);
  return { cubeirGlowPbrZip, repoCombinedAddonsZip };
}

export async function loadDefaultHomescreenMedia(): Promise<CustomHomescreenMedia> {
  const [titlePng, staticBgPng, animatedSheetPng] = await Promise.all([
    readBuiltinBinary('assets/btv_homescreen/title.png'),
    readBuiltinBinary('assets/btv_homescreen/btv_static_bg.png'),
    readBuiltinBinary('assets/btv_homescreen/btv_animated_bg.png'),
  ]);

  return {
    titlePng,
    staticBgPng,
    animatedSheetPng,
    animatedMetaJson: buildAsepriteFlipbookJson(),
    frameWidth: DEFAULT_ANIMATED_GRID.frameWidth,
    frameHeight: DEFAULT_ANIMATED_GRID.frameHeight,
  };
}

/**
 * Browser-native MP4 / WebM / MOV -> Bedrock 2D Grid Sprite Sheet + Aseprite JSON converter.
 * Keeps total texture width & height strictly <= 4096px for Android GPU safety while
 * capturing up to 64 smooth widescreen frames directly on the client (zero upload required).
 */
export async function convertVideoFileToBedrockAnimatedGrid(
  file: File,
  onProgress?: (percent: number, label: string) => void,
): Promise<{
  animatedSheetPng: Uint8Array;
  animatedMetaJson: string;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
}> {
  if (typeof document === 'undefined') {
    throw new Error('Video conversion is only available in the browser.');
  }

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      const onMeta = () => {
        cleanup();
        resolve();
      };
      const onErr = () => {
        cleanup();
        reject(new Error(`Could not decode video "${file.name}". Try H.264/HEVC MP4 or WebM.`));
      };
      const cleanup = () => {
        video.removeEventListener('loadeddata', onMeta);
        video.removeEventListener('error', onErr);
      };
      video.addEventListener('loadeddata', onMeta);
      video.addEventListener('error', onErr);
    });

    const srcW = Math.max(16, video.videoWidth || 1280);
    const srcH = Math.max(16, video.videoHeight || 720);
    const duration = Number.isFinite(video.duration) && video.duration > 0.2 ? video.duration : 6.0;

    const cols = 8;
    const rows = 8;
    const frameCount = cols * rows; // 64 frames in GPU-safe <= 4096x4096 atlas
    const frameWidth = 512;
    const frameHeight = Math.max(144, Math.min(512, Math.round((frameWidth * srcH) / srcW / 2) * 2));

    const canvas = document.createElement('canvas');
    canvas.width = cols * frameWidth;
    canvas.height = rows * frameHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas for video frame extraction.');
    }

    // Cover up to 12 seconds of the video smoothly so playback looks fluid (~5.3-10 FPS)
    const sampleWindowSec = Math.min(duration, 12.0);
    const frameDurationMs = Math.max(55, Math.min(200, Math.round((sampleWindowSec * 1000) / frameCount)));

    for (let i = 0; i < frameCount; i++) {
      const targetTime = Math.min(duration - 0.02, (i / frameCount) * sampleWindowSec);
      await new Promise<void>((resolve) => {
        const onSeeked = () => {
          video.removeEventListener('seeked', onSeeked);
          resolve();
        };
        video.addEventListener('seeked', onSeeked);
        video.currentTime = targetTime;
      });

      const col = i % cols;
      const row = Math.floor(i / cols);
      ctx.drawImage(video, col * frameWidth, row * frameHeight, frameWidth, frameHeight);
      if (onProgress) {
        onProgress(Math.round(((i + 1) / frameCount) * 90), `Extracting frame ${i + 1}/${frameCount}...`);
      }
    }

    if (onProgress) {
      onProgress(95, 'Encoding GPU-safe PNG sprite atlas...');
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((out) => {
        if (out) resolve(out);
        else reject(new Error('Failed to encode animated sprite atlas PNG.'));
      }, 'image/png');
    });

    const animatedSheetPng = new Uint8Array(await blob.arrayBuffer());
    const animatedMetaJson = buildAsepriteFlipbookJson({
      frameWidth,
      frameHeight,
      cols,
      frameCount,
      frameDurationMs,
      sheetWidth: canvas.width,
      sheetHeight: canvas.height,
    });

    if (onProgress) {
      onProgress(100, `Converted ${frameCount} frames (${canvas.width}x${canvas.height})`);
    }

    return {
      animatedSheetPng,
      animatedMetaJson,
      frameWidth,
      frameHeight,
      frameCount,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Browser-native Image (.jpg / .jpeg / .webp / .png) -> genuine RGBA PNG converter.
 * Fixes renamed JPEGs so Minecraft Bedrock loads them cleanly without black/corrupt screens.
 */
export async function convertImageFileToPng(
  file: File,
  targetWidth?: number,
  targetHeight?: number,
): Promise<Uint8Array> {
  if (typeof document === 'undefined') {
    throw new Error('Image conversion is only available in the browser.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not decode image "${file.name}".`));
      el.src = objectUrl;
    });

    const width = targetWidth ?? (img.naturalWidth || 1280);
    const height = targetHeight ?? (img.naturalHeight || 720);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas for PNG conversion.');
    }

    if (targetWidth && targetHeight) {
      // Aspect-preserving cover-fit when target dimensions are provided (e.g. 1280x720 wallpaper)
      const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      ctx.drawImage(img, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
    } else {
      ctx.drawImage(img, 0, 0, width, height);
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((out) => {
        if (out) resolve(out);
        else reject(new Error('Failed to encode PNG.'));
      }, 'image/png');
    });
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
