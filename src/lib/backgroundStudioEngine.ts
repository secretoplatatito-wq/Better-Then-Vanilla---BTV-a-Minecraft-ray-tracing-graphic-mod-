import JSZip from 'jszip';
import { buildAsepriteFlipbookJson } from '../generators/homescreenMedia';

export type ResolutionPresetId = 'bedrock_512' | 'hd_1080' | 'qhd_1440' | 'uhd_4k';
export type TargetFpsOption = 30 | 60 | 90 | 120;
export type AspectRatioOption = 'original' | '16:9' | '21:9' | '16:10' | '9:16';
export type FrameOrderOption = 'forward' | 'reverse' | 'pingpong';
export type FitModeOption = 'cover' | 'contain';
export type PositionAlignOption = 'center' | 'top' | 'bottom';
export type MaxAtlasDimOption = 4096 | 8192;
export type QualityPresetId = 'performance' | 'balanced' | 'high_quality' | 'custom';
export type FrameSamplingOption = 'uniform' | 'keyframe_dense';

export interface ResolutionPresetSpec {
  id: ResolutionPresetId;
  label: string;
  shortLabel: string;
  targetWidth: number;
  targetHeight: number;
  description: string;
}

export const RESOLUTION_PRESETS: Record<ResolutionPresetId, ResolutionPresetSpec> = {
  bedrock_512: {
    id: 'bedrock_512',
    label: 'Bedrock Mobile 512p (512 × 288)',
    shortLabel: '512p Bedrock',
    targetWidth: 512,
    targetHeight: 288,
    description: 'Fits 80+ frames inside a single 4096×4096 Android Bedrock atlas.',
  },
  hd_1080: {
    id: 'hd_1080',
    label: 'Full HD 1080p (1920 × 1080)',
    shortLabel: '1080p FHD',
    targetWidth: 1920,
    targetHeight: 1080,
    description: 'Crisp Full HD frames split cleanly across GPU-safe multi-atlas sheets.',
  },
  qhd_1440: {
    id: 'qhd_1440',
    label: 'QHD 1440p (2560 × 1440)',
    shortLabel: '1440p QHD',
    targetWidth: 2560,
    targetHeight: 1440,
    description: 'High-clarity desktop/tablet resolution with automatic multi-atlas splitting.',
  },
  uhd_4k: {
    id: 'uhd_4k',
    label: '4K UHD (3840 × 2160)',
    shortLabel: '4K UHD',
    targetWidth: 3840,
    targetHeight: 2160,
    description: 'Full 4K UHD frame extraction & frame sequence with automatic multi-atlas export.',
  },
};

export interface BackgroundStudioConfig {
  qualityPreset?: QualityPresetId;
  resolutionPreset: ResolutionPresetId;
  fps: TargetFpsOption;
  aspectRatio: AspectRatioOption;
  trimStartSec: number;
  trimEndSec: number;
  frameCount: number;
  playbackSpeed: number;
  frameOrder: FrameOrderOption;
  frameSampling?: FrameSamplingOption;
  compressionQuality?: number;
  loop: boolean;
  fitMode: FitModeOption;
  position: PositionAlignOption;
  maxAtlasDim: MaxAtlasDimOption;
  oledBlackPreview: boolean;
  includeFrameSequence: boolean;
}

export const DEFAULT_BACKGROUND_STUDIO_CONFIG: BackgroundStudioConfig = {
  qualityPreset: 'balanced',
  resolutionPreset: 'bedrock_512',
  fps: 60,
  aspectRatio: '16:9',
  trimStartSec: 0,
  trimEndSec: 4,
  frameCount: 48,
  playbackSpeed: 1.0,
  frameOrder: 'forward',
  frameSampling: 'uniform',
  compressionQuality: 90,
  loop: true,
  fitMode: 'cover',
  position: 'center',
  maxAtlasDim: 4096,
  oledBlackPreview: true,
  includeFrameSequence: true,
};

export interface QualityPresetSpec {
  id: Exclude<QualityPresetId, 'custom'>;
  label: string;
  description: string;
  patch: Partial<BackgroundStudioConfig>;
}

export const VIDEO_QUALITY_PRESETS: QualityPresetSpec[] = [
  {
    id: 'performance',
    label: 'Performance',
    description: 'Lightweight 512p, 30 FPS, 32 frames for 3–4 GB Android phones.',
    patch: {
      qualityPreset: 'performance',
      resolutionPreset: 'bedrock_512',
      fps: 30,
      frameCount: 32,
      compressionQuality: 78,
      frameSampling: 'uniform',
      maxAtlasDim: 4096,
      includeFrameSequence: false,
    },
  },
  {
    id: 'balanced',
    label: 'Balanced',
    description: '512p, 60 FPS, 48 frames inside one GPU-safe 4096px atlas.',
    patch: {
      qualityPreset: 'balanced',
      resolutionPreset: 'bedrock_512',
      fps: 60,
      frameCount: 48,
      compressionQuality: 90,
      frameSampling: 'uniform',
      maxAtlasDim: 4096,
      includeFrameSequence: true,
    },
  },
  {
    id: 'high_quality',
    label: 'High Quality',
    description: '1080p FHD, 60 FPS, 64 frames split across multi-atlas sheets.',
    patch: {
      qualityPreset: 'high_quality',
      resolutionPreset: 'hd_1080',
      fps: 60,
      frameCount: 64,
      compressionQuality: 96,
      frameSampling: 'keyframe_dense',
      maxAtlasDim: 4096,
      includeFrameSequence: true,
    },
  },
];

export interface AtlasPartitionPlan {
  atlasIndex: number;
  fileName: string;
  cols: number;
  rows: number;
  width: number;
  height: number;
  frameCount: number;
  startFrameIndex: number;
}

export interface StudioExportPlan {
  frameWidth: number;
  frameHeight: number;
  outputFrameCount: number;
  effectiveFps: number;
  frameDurationMs: number;
  totalDurationSec: number;
  colsPerAtlas: number;
  rowsPerAtlas: number;
  framesPerAtlas: number;
  atlases: AtlasPartitionPlan[];
  vramMb: number;
  estimatedZipMb: number;
  exceedsSingleAtlasLimit: boolean;
  bedrockWarnings: string[];
}

function makeEven(n: number): number {
  return Math.max(16, Math.round(n / 2) * 2);
}

export function getAspectNumericValue(
  aspect: AspectRatioOption,
  srcWidth = 1280,
  srcHeight = 720,
): number {
  switch (aspect) {
    case '16:9':
      return 16 / 9;
    case '21:9':
      return 21 / 9;
    case '16:10':
      return 16 / 10;
    case '9:16':
      return 9 / 16;
    case 'original':
    default:
      return Math.max(0.25, Math.min(4, srcWidth / Math.max(1, srcHeight)));
  }
}

export function computeTargetFrameSize(
  srcWidth: number,
  srcHeight: number,
  resolutionPreset: ResolutionPresetId,
  aspectRatio: AspectRatioOption,
): { frameWidth: number; frameHeight: number } {
  const spec = RESOLUTION_PRESETS[resolutionPreset] ?? RESOLUTION_PRESETS.bedrock_512;
  const ratio = getAspectNumericValue(aspectRatio, srcWidth, srcHeight);
  const maxLongEdge = spec.targetWidth;

  if (ratio >= 1) {
    const w = makeEven(maxLongEdge);
    const h = makeEven(w / ratio);
    return { frameWidth: w, frameHeight: Math.min(maxLongEdge, h) };
  }

  // Portrait (e.g. 9:16) keeps long edge bounded cleanly inside preset budget
  const h = makeEven(maxLongEdge);
  const w = makeEven(h * ratio);
  return { frameWidth: w, frameHeight: h };
}

export function buildFrameIndexOrder(baseCount: number, order: FrameOrderOption): number[] {
  const count = Math.max(1, Math.min(360, Math.round(baseCount)));
  const indices: number[] = [];
  for (let i = 0; i < count; i++) {
    indices.push(i);
  }
  if (order === 'forward' || count === 1) {
    return indices;
  }
  if (order === 'reverse') {
    return indices.reverse();
  }
  // pingpong: 0..N-1 followed by N-2..1 so loop transitions cleanly without double turnaround frames
  const ping = [...indices];
  for (let i = count - 2; i >= 1; i--) {
    ping.push(i);
  }
  return ping;
}

export function buildFrameTimestamps(
  trimStartSec: number,
  trimEndSec: number,
  baseFrameCount: number,
  videoDurationSec: number,
): number[] {
  const safeDuration = Math.max(0.2, videoDurationSec);
  const start = Math.max(0, Math.min(safeDuration - 0.1, trimStartSec));
  const end = Math.max(start + 0.1, Math.min(safeDuration, trimEndSec > start ? trimEndSec : safeDuration));
  const span = Math.max(0.05, end - start);
  const count = Math.max(1, Math.round(baseFrameCount));
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? start : start + (i / (count - 1)) * (span - 0.015);
    out.push(Math.min(safeDuration - 0.015, Math.max(0, t)));
  }
  return out;
}

export function computeAtlasPlan(
  config: BackgroundStudioConfig,
  srcWidth = 1280,
  srcHeight = 720,
): StudioExportPlan {
  const { frameWidth, frameHeight } = computeTargetFrameSize(
    srcWidth,
    srcHeight,
    config.resolutionPreset,
    config.aspectRatio,
  );
  const orderIndices = buildFrameIndexOrder(config.frameCount, config.frameOrder);
  const outputFrameCount = orderIndices.length;

  const effectiveFps = Math.max(1, Math.round(config.fps * Math.max(0.25, Math.min(3, config.playbackSpeed))));
  const frameDurationMs = Math.max(8, Math.round(1000 / effectiveFps));
  const totalDurationSec = Number(((outputFrameCount * frameDurationMs) / 1000).toFixed(2));

  const maxDim = Math.max(frameWidth, frameHeight, config.maxAtlasDim);
  const colsPerAtlas = Math.max(1, Math.floor(maxDim / frameWidth));
  const rowsPerAtlas = Math.max(1, Math.floor(maxDim / frameHeight));
  const framesPerAtlas = Math.max(1, colsPerAtlas * rowsPerAtlas);

  const atlasCount = Math.ceil(outputFrameCount / framesPerAtlas);
  const atlases: AtlasPartitionPlan[] = [];
  let cursor = 0;

  for (let a = 0; a < atlasCount; a++) {
    const countHere = Math.min(framesPerAtlas, outputFrameCount - cursor);
    const cols = Math.min(colsPerAtlas, countHere);
    const rows = Math.max(1, Math.ceil(countHere / cols));
    atlases.push({
      atlasIndex: a,
      fileName: a === 0 ? 'btv_animated_bg.png' : `btv_animated_bg_part_${String(a + 1).padStart(2, '0')}.png`,
      cols,
      rows,
      width: cols * frameWidth,
      height: rows * frameHeight,
      frameCount: countHere,
      startFrameIndex: cursor,
    });
    cursor += countHere;
  }

  let totalPixels = 0;
  for (const a of atlases) {
    totalPixels += a.width * a.height;
  }
  const vramMb = Number(((totalPixels * 4) / (1024 * 1024)).toFixed(1));
  const estimatedZipMb = Number((vramMb * (config.includeFrameSequence ? 0.58 : 0.34)).toFixed(1));
  const exceedsSingleAtlasLimit = atlasCount > 1;

  const bedrockWarnings: string[] = [];
  if (config.fps > 60) {
    bedrockWarnings.push(
      `Bedrock UI flipbooks tick at 20–60 Hz in-game: ${config.fps} FPS timing metadata & PNG frames are exported cleanly, but Bedrock caps live UI animation near screen refresh / UI tick.`,
    );
  }
  if (exceedsSingleAtlasLimit) {
    bedrockWarnings.push(
      `Split across ${atlasCount} atlases to stay within ${maxDim}×${maxDim} px GPU texture bounds (~${vramMb} MB uncompressed RGBA). Download btv-homescreen.mcpack includes a mobile-safe companion sheet or Part 1 binding.`,
    );
  }
  if (frameWidth >= 1920 && !exceedsSingleAtlasLimit) {
    bedrockWarnings.push(
      `High-resolution ${frameWidth}×${frameHeight} atlas (~${vramMb} MB RGBA VRAM). For older 4 GB Android phones, keep Bedrock Mobile 512p for the .mcpack slot.`,
    );
  }

  return {
    frameWidth,
    frameHeight,
    outputFrameCount,
    effectiveFps,
    frameDurationMs,
    totalDurationSec,
    colsPerAtlas,
    rowsPerAtlas,
    framesPerAtlas,
    atlases,
    vramMb,
    estimatedZipMb,
    exceedsSingleAtlasLimit,
    bedrockWarnings,
  };
}

export function buildStudioAsepriteMetadata(
  atlas: AtlasPartitionPlan,
  frameWidth: number,
  frameHeight: number,
  frameDurationMs: number,
  fps: number,
): string {
  const baseJson = JSON.parse(
    buildAsepriteFlipbookJson({
      frameWidth,
      frameHeight,
      cols: atlas.cols,
      frameCount: atlas.frameCount,
      frameDurationMs,
      sheetWidth: atlas.width,
      sheetHeight: atlas.height,
      imageName: atlas.fileName,
    }),
  ) as {
    frames: unknown[];
    meta: Record<string, unknown>;
  };

  baseJson.meta.app = 'Better Than Vanilla Animated Background Studio';
  baseJson.meta.version = '3.0';
  baseJson.meta.targetFps = fps;
  baseJson.meta.atlasPart = atlas.atlasIndex + 1;

  return JSON.stringify(baseJson, null, 2);
}

export async function createStandaloneBackgroundZip(opts: {
  atlases: { fileName: string; metaFileName: string; metaJson: string; pngBytes: Uint8Array }[];
  frameSequence?: { fileName: string; pngBytes: Uint8Array }[];
  frameWidth: number;
  frameHeight: number;
  fps: number;
  configSummary: string;
}): Promise<Blob> {
  const zip = new JSZip();

  for (const atlas of opts.atlases) {
    zip.file(`atlases/${atlas.fileName}`, atlas.pngBytes);
    zip.file(`atlases/${atlas.metaFileName}`, atlas.metaJson);
  }

  if (opts.frameSequence && opts.frameSequence.length > 0) {
    for (const f of opts.frameSequence) {
      zip.file(`frames/${f.fileName}`, f.pngBytes);
    }
  }

  zip.file(
    'README_STUDIO_EXPORT.md',
    `# Better Than Vanilla — Animated Background Studio Export

- Frame Dimensions: ${opts.frameWidth}x${opts.frameHeight}
- Target FPS: ${opts.fps}
- Atlas Sheets Included: ${opts.atlases.length}
- Individual Frame PNGs Included: ${opts.frameSequence?.length ?? 0}
- Studio Config: ${opts.configSummary}

## Usage Notes
- Multi-atlas PNGs stay bounded within the selected GPU texture dimension ceiling (4096px Android safe / 8192px desktop).
- Companion Aseprite JSON files (\`btv_animated_bg*.json\`) match each sheet's exact pixel coordinates and millisecond frame delays.
`,
  );

  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

/**
 * Reads exact pixel dimensions from a binary PNG header without requiring a browser DOM.
 */
export function parsePngDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24) return null;
  if (bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunkType = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
  if (chunkType !== 'IHDR') return null;
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (width <= 0 || height <= 0) return null;
  return { width, height };
}

export interface SpriteGridCandidate {
  cols: number;
  rows: number;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  frameDurationMs: number;
  source: 'companion_json' | 'inferred_grid';
}

export interface InspectedBackgroundAsset {
  width: number;
  height: number;
  isLikelyStaticSingleImage: boolean;
  detectedMode: 'static' | 'animated';
  companionGrid: SpriteGridCandidate | null;
  gridCandidates: SpriteGridCandidate[];
  warnings: string[];
}

export function inferSpriteGridCandidates(
  imgWidth: number,
  imgHeight: number,
  companionJsonText?: string,
): InspectedBackgroundAsset {
  const warnings: string[] = [];

  if (companionJsonText && companionJsonText.trim().length > 0) {
    try {
      const parsed = JSON.parse(companionJsonText) as {
        frames?: { frame?: { w?: number; h?: number }; duration?: number }[] | Record<string, { frame?: { w?: number; h?: number }; duration?: number }>;
      };
      const frameList = Array.isArray(parsed.frames)
        ? parsed.frames
        : parsed.frames && typeof parsed.frames === 'object'
          ? Object.values(parsed.frames)
          : [];
      const first = frameList[0];
      const fw = Math.round(first?.frame?.w ?? 0);
      const fh = Math.round(first?.frame?.h ?? 0);
      if (frameList.length >= 2 && fw > 0 && fh > 0 && imgWidth % fw === 0 && imgHeight % fh === 0) {
        const cols = Math.max(1, Math.round(imgWidth / fw));
        const rows = Math.max(1, Math.round(imgHeight / fh));
        const candidate: SpriteGridCandidate = {
          cols,
          rows,
          frameWidth: fw,
          frameHeight: fh,
          frameCount: frameList.length,
          frameDurationMs: Math.round(first?.duration ?? 120),
          source: 'companion_json',
        };
        return {
          width: imgWidth,
          height: imgHeight,
          isLikelyStaticSingleImage: false,
          detectedMode: 'animated',
          companionGrid: candidate,
          gridCandidates: [candidate],
          warnings,
        };
      }
      warnings.push('Companion JSON dimensions do not evenly divide this image; check manual grid layout if animated.');
    } catch {
      warnings.push('Companion JSON could not be parsed cleanly; inspecting image dimensions instead.');
    }
  }

  const candidates: SpriteGridCandidate[] = [];
  const commonGrids: [number, number][] = [
    [8, 10],
    [8, 8],
    [10, 8],
    [6, 8],
    [8, 6],
    [6, 6],
    [4, 8],
    [4, 6],
    [4, 4],
    [5, 5],
  ];

  for (const [cols, rows] of commonGrids) {
    if (imgWidth % cols === 0 && imgHeight % rows === 0) {
      const fw = imgWidth / cols;
      const fh = imgHeight / rows;
      const cellAspect = fw / fh;
      // Realistic widescreen/square tile aspect bounds prevent falsely chopping a 1920x1080 static wallpaper
      if (fw >= 256 && fh >= 144 && cellAspect >= 0.75 && cellAspect <= 2.4) {
        candidates.push({
          cols,
          rows,
          frameWidth: fw,
          frameHeight: fh,
          frameCount: cols * rows,
          frameDurationMs: 120,
          source: 'inferred_grid',
        });
      }
    }
  }

  // Known BTV default 4096x3500 (8x10) or large sheets >= 2048px wide with clean multi-row cells can suggest animated
  const looksMultiTileSheet =
    candidates.length > 0 && (imgWidth >= 2560 || imgHeight >= 2160) && !(imgWidth === 3840 && imgHeight === 2160);

  if (imgWidth > 4096 || imgHeight > 4096) {
    warnings.push(
      `Image dimensions (${imgWidth}×${imgHeight}) exceed Android Bedrock's safe 4096px GPU texture ceiling.`,
    );
  }

  return {
    width: imgWidth,
    height: imgHeight,
    isLikelyStaticSingleImage: !looksMultiTileSheet,
    detectedMode: looksMultiTileSheet ? 'animated' : 'static',
    companionGrid: null,
    gridCandidates: candidates,
    warnings,
  };
}

export interface PersistedCustomHomescreenState {
  version: 1;
  mode: 'static' | 'animated';
  sourceName: string;
  width: number;
  height: number;
  cols: number;
  rows: number;
  frameCount: number;
  frameDurationMs: number;
  imageBase64?: string;
  companionMetaJson?: string;
}

const STORAGE_KEY = 'btv_custom_homescreen_v1';
const MAX_PERSIST_BYTES = 2_400_000;

export function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToUint8(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function savePersistedHomescreenState(
  state: Omit<PersistedCustomHomescreenState, 'version' | 'imageBase64'> & { imageBytes?: Uint8Array },
): { savedBinary: boolean } {
  if (typeof localStorage === 'undefined') return { savedBinary: false };
  try {
    const canSaveBinary = Boolean(state.imageBytes && state.imageBytes.byteLength <= MAX_PERSIST_BYTES);
    const payload: PersistedCustomHomescreenState = {
      version: 1,
      mode: state.mode,
      sourceName: state.sourceName,
      width: state.width,
      height: state.height,
      cols: state.cols,
      rows: state.rows,
      frameCount: state.frameCount,
      frameDurationMs: state.frameDurationMs,
      companionMetaJson: state.companionMetaJson,
      ...(canSaveBinary && state.imageBytes ? { imageBase64: uint8ToBase64(state.imageBytes) } : {}),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { savedBinary: canSaveBinary };
  } catch {
    return { savedBinary: false };
  }
}

export function loadPersistedHomescreenState(): (PersistedCustomHomescreenState & { imageBytes?: Uint8Array }) | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedCustomHomescreenState;
    if (!parsed || parsed.version !== 1 || !parsed.sourceName) return null;
    return {
      ...parsed,
      imageBytes: parsed.imageBase64 ? base64ToUint8(parsed.imageBase64) : undefined,
    };
  } catch {
    return null;
  }
}

export function clearPersistedHomescreenState(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage restriction
  }
}
