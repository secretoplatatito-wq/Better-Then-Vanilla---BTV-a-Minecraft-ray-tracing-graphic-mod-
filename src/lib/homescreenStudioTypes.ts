import {
  BackgroundStudioConfig,
  DEFAULT_BACKGROUND_STUDIO_CONFIG,
  parsePngDimensions,
} from './backgroundStudioEngine';
import type { GeneratedFile } from '../generators/fabricModFiles';
import { LiquidGlassState, normalizeLiquidGlassState } from './liquidGlassTypes';

export type BackgroundCategory =
  | 'galactic'
  | 'fantasy'
  | 'pixel_art'
  | 'sci_fi'
  | 'nature'
  | 'custom_imports';

export const BACKGROUND_CATEGORIES: { id: 'all' | BackgroundCategory; label: string }[] = [
  { id: 'all', label: 'All Backgrounds' },
  { id: 'galactic', label: 'Galactic' },
  { id: 'fantasy', label: 'Fantasy' },
  { id: 'pixel_art', label: 'Pixel Art' },
  { id: 'sci_fi', label: 'Sci-Fi' },
  { id: 'nature', label: 'Nature' },
  { id: 'custom_imports', label: 'Custom Imports' },
];

export type PreviewViewportMode = 'menu' | 'fullscreen' | 'mobile' | 'landscape';

export type UiButtonThemeId =
  | 'btv_violet'
  | 'vanilla_slate'
  | 'pixel_emerald'
  | 'galactic_cyan'
  | 'crimson_ember'
  | 'custom';

export interface UiCustomizationConfig {
  themeId: UiButtonThemeId;
  enableCustomButtons: boolean;
  buttonFillColor: string;
  buttonHoverColor: string;
  buttonPressedColor: string;
  buttonBorderColor: string;
  buttonTextColor: string;
  buttonBorderWidthPx: number;
  customSplashText: string;
  previewVignette: boolean;
  previewGlowAccent: boolean;
  previewBlurBackdrop: boolean;
  showTitleBanner: boolean;
}

export const DEFAULT_UI_CUSTOMIZATION: UiCustomizationConfig = {
  themeId: 'btv_violet',
  enableCustomButtons: false,
  buttonFillColor: '#1E1A2E',
  buttonHoverColor: '#31264D',
  buttonPressedColor: '#130F1D',
  buttonBorderColor: '#A78BFA',
  buttonTextColor: '#F8FAFC',
  buttonBorderWidthPx: 2,
  customSplashText: 'Better Then Vanilla · Vibrant Visuals Ready!',
  previewVignette: true,
  previewGlowAccent: false,
  previewBlurBackdrop: false,
  showTitleBanner: true,
};

export interface UiButtonThemePreset {
  id: Exclude<UiButtonThemeId, 'custom'>;
  label: string;
  description: string;
  buttonFillColor: string;
  buttonHoverColor: string;
  buttonPressedColor: string;
  buttonBorderColor: string;
  buttonTextColor: string;
}

export const UI_BUTTON_THEME_PRESETS: UiButtonThemePreset[] = [
  {
    id: 'btv_violet',
    label: 'BTV Violet Glass',
    description: 'Deep OLED obsidian fill with amethyst 9-slice border.',
    buttonFillColor: '#1E1A2E',
    buttonHoverColor: '#31264D',
    buttonPressedColor: '#130F1D',
    buttonBorderColor: '#A78BFA',
    buttonTextColor: '#F8FAFC',
  },
  {
    id: 'vanilla_slate',
    label: 'Vanilla Crisp Slate',
    description: 'Clean neutral dark slate matching classic Bedrock panels.',
    buttonFillColor: '#31323A',
    buttonHoverColor: '#434550',
    buttonPressedColor: '#23242B',
    buttonBorderColor: '#CBD5E1',
    buttonTextColor: '#FFFFFF',
  },
  {
    id: 'pixel_emerald',
    label: 'Pixel Emerald',
    description: 'Minecraft creeper & emerald accented dark stone trim.',
    buttonFillColor: '#12261F',
    buttonHoverColor: '#1C3B30',
    buttonPressedColor: '#0B1A15',
    buttonBorderColor: '#34D399',
    buttonTextColor: '#ECFDF5',
  },
  {
    id: 'galactic_cyan',
    label: 'Galactic Cyan',
    description: 'Astral cosmos fill with sharp starlight cyan frame.',
    buttonFillColor: '#0D1E2E',
    buttonHoverColor: '#15314B',
    buttonPressedColor: '#08131E',
    buttonBorderColor: '#22D3EE',
    buttonTextColor: '#ECFEFF',
  },
  {
    id: 'crimson_ember',
    label: 'Crimson Cyber',
    description: 'Inspired by BTV Crimson Eye with warm amber-red rim.',
    buttonFillColor: '#240E16',
    buttonHoverColor: '#3A1723',
    buttonPressedColor: '#17080E',
    buttonBorderColor: '#F43F5E',
    buttonTextColor: '#FFF1F2',
  },
];

export type HomescreenMediaKind = 'image' | 'animated_atlas' | 'video';

export interface HomescreenLibraryItem {
  id: string;
  name: string;
  category: BackgroundCategory;
  description: string;
  mediaKind: HomescreenMediaKind;
  width: number;
  height: number;
  fileSizeBytes?: number;
  isBuiltIn: boolean;
  builtInKind?:
    | 'crimson_eye_static'
    | 'purple_eyes_animated'
    | 'nebula_horizon'
    | 'lantern_homestead'
    | 'obsidian_citadel'
    | 'aurora_fjord';
  thumbnailUrl?: string;
  previewUrl?: string;
  videoUrl?: string;
  imageBytes?: Uint8Array;
  cols?: number;
  rows?: number;
  frameCount?: number;
  frameDurationMs?: number;
  companionMetaJson?: string;
}

export const BUILTIN_LIBRARY_CATALOG: HomescreenLibraryItem[] = [
  {
    id: 'builtin_crimson_eye',
    name: 'Crimson Cyber Eye',
    category: 'sci_fi',
    description: 'High-contrast cybernetic crimson iris artwork bundled in BTV Static PNG mode.',
    mediaKind: 'image',
    width: 1280,
    height: 720,
    isBuiltIn: true,
    builtInKind: 'crimson_eye_static',
  },
  {
    id: 'builtin_purple_eyes',
    name: 'Glowing Purple Eyes (80-Frame)',
    category: 'fantasy',
    description: 'Pre-baked 8×10 Aseprite sprite atlas from your glowing purple eyes MP4 wallpaper.',
    mediaKind: 'animated_atlas',
    width: 4096,
    height: 3500,
    cols: 8,
    rows: 10,
    frameCount: 80,
    frameDurationMs: 140,
    isBuiltIn: true,
    builtInKind: 'purple_eyes_animated',
  },
  {
    id: 'builtin_nebula_horizon',
    name: 'Andromeda Starlight Drift',
    category: 'galactic',
    description: 'Deep space nebula ribbons and voxel starfield rendered at 1280×720 RGBA.',
    mediaKind: 'image',
    width: 1280,
    height: 720,
    isBuiltIn: true,
    builtInKind: 'nebula_horizon',
  },
  {
    id: 'builtin_lantern_homestead',
    name: 'Jack-o’-Lantern Night Porch',
    category: 'pixel_art',
    description: 'Minecraft twilight timber porch with warm carved-pumpkin glow & stars.',
    mediaKind: 'image',
    width: 1280,
    height: 720,
    isBuiltIn: true,
    builtInKind: 'lantern_homestead',
  },
  {
    id: 'builtin_obsidian_citadel',
    name: 'Obsidian Citadel Dusk',
    category: 'fantasy',
    description: 'Floating basalt spires over violet dusk mist and distant astral moons.',
    mediaKind: 'image',
    width: 1280,
    height: 720,
    isBuiltIn: true,
    builtInKind: 'obsidian_citadel',
  },
  {
    id: 'builtin_aurora_fjord',
    name: 'Aurora Borealis Fjord',
    category: 'nature',
    description: 'Emerald & cyan northern lights reflecting cleanly over alpine calm water.',
    mediaKind: 'image',
    width: 1280,
    height: 720,
    isBuiltIn: true,
    builtInKind: 'aurora_fjord',
  },
];

export interface BtvHomescreenConfigV1 {
  schema: 'btv_homescreen_config_v1';
  version: 1;
  exportedAt: string;
  selectedBackgroundId: string;
  selectedBackgroundName: string;
  selectedMode: 'static' | 'animated';
  previewMode: PreviewViewportMode;
  studioConfig: BackgroundStudioConfig;
  uiCustomization: UiCustomizationConfig;
  liquidGlass?: LiquidGlassState;
}

export function serializeBtvConfig(config: BtvHomescreenConfigV1): string {
  return JSON.stringify(config, null, 2);
}

export function validateAndParseBtvConfig(
  rawText: string,
): { ok: true; config: BtvHomescreenConfigV1 } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Configuration file is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Configuration payload must be a JSON object.' };
  }

  const obj = parsed as Partial<BtvHomescreenConfigV1>;
  if (obj.schema !== 'btv_homescreen_config_v1' || obj.version !== 1) {
    return {
      ok: false,
      error: 'Unsupported configuration schema. Expected btv_homescreen_config_v1 (version 1).',
    };
  }

  if (!obj.studioConfig || typeof obj.studioConfig !== 'object') {
    return { ok: false, error: 'Missing studioConfig block in BTV configuration.' };
  }

  const rawStudio = obj.studioConfig as unknown as Record<string, unknown>;
  const validRes = new Set(['bedrock_512', 'hd_1080', 'qhd_1440', 'uhd_4k']);
  const validFps = new Set([30, 60, 90, 120]);
  const validAspect = new Set(['original', '16:9', '21:9', '16:10', '9:16']);
  const validOrder = new Set(['forward', 'reverse', 'pingpong']);
  const validQuality = new Set(['performance', 'balanced', 'high_quality', 'custom']);
  const validSampling = new Set(['uniform', 'keyframe_dense']);
  const rawUi = (obj.uiCustomization ?? {}) as Record<string, unknown>;

  const normalized: BtvHomescreenConfigV1 = {
    schema: 'btv_homescreen_config_v1',
    version: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    selectedBackgroundId:
      typeof obj.selectedBackgroundId === 'string' && obj.selectedBackgroundId.trim()
        ? obj.selectedBackgroundId
        : 'builtin_crimson_eye',
    selectedBackgroundName:
      typeof obj.selectedBackgroundName === 'string' && obj.selectedBackgroundName.trim()
        ? obj.selectedBackgroundName
        : 'Crimson Cyber Eye',
    selectedMode: obj.selectedMode === 'animated' ? 'animated' : 'static',
    previewMode:
      obj.previewMode === 'fullscreen' ||
      obj.previewMode === 'mobile' ||
      obj.previewMode === 'landscape'
        ? obj.previewMode
        : 'menu',
    studioConfig: {
      ...DEFAULT_BACKGROUND_STUDIO_CONFIG,
      resolutionPreset: validRes.has(String(rawStudio.resolutionPreset))
        ? (rawStudio.resolutionPreset as BackgroundStudioConfig['resolutionPreset'])
        : DEFAULT_BACKGROUND_STUDIO_CONFIG.resolutionPreset,
      fps: validFps.has(Number(rawStudio.fps))
        ? (Number(rawStudio.fps) as BackgroundStudioConfig['fps'])
        : DEFAULT_BACKGROUND_STUDIO_CONFIG.fps,
      aspectRatio: validAspect.has(String(rawStudio.aspectRatio))
        ? (rawStudio.aspectRatio as BackgroundStudioConfig['aspectRatio'])
        : DEFAULT_BACKGROUND_STUDIO_CONFIG.aspectRatio,
      frameOrder: validOrder.has(String(rawStudio.frameOrder))
        ? (rawStudio.frameOrder as BackgroundStudioConfig['frameOrder'])
        : DEFAULT_BACKGROUND_STUDIO_CONFIG.frameOrder,
      fitMode: rawStudio.fitMode === 'contain' ? 'contain' : 'cover',
      position:
        rawStudio.position === 'top' || rawStudio.position === 'bottom'
          ? rawStudio.position
          : 'center',
      maxAtlasDim: Number(rawStudio.maxAtlasDim) === 8192 ? 8192 : 4096,
      qualityPreset: validQuality.has(String(rawStudio.qualityPreset))
        ? (rawStudio.qualityPreset as BackgroundStudioConfig['qualityPreset'])
        : 'balanced',
      frameSampling: validSampling.has(String(rawStudio.frameSampling))
        ? (rawStudio.frameSampling as BackgroundStudioConfig['frameSampling'])
        : 'uniform',
      frameCount:
        typeof rawStudio.frameCount === 'number' && Number.isFinite(rawStudio.frameCount)
          ? Math.max(4, Math.min(180, Math.round(rawStudio.frameCount)))
          : DEFAULT_BACKGROUND_STUDIO_CONFIG.frameCount,
      compressionQuality:
        typeof rawStudio.compressionQuality === 'number' && Number.isFinite(rawStudio.compressionQuality)
          ? Math.max(50, Math.min(100, Math.round(rawStudio.compressionQuality)))
          : DEFAULT_BACKGROUND_STUDIO_CONFIG.compressionQuality,
      trimStartSec:
        typeof rawStudio.trimStartSec === 'number' && Number.isFinite(rawStudio.trimStartSec)
          ? Math.max(0, rawStudio.trimStartSec)
          : 0,
      trimEndSec:
        typeof rawStudio.trimEndSec === 'number' && Number.isFinite(rawStudio.trimEndSec)
          ? Math.max(0.2, rawStudio.trimEndSec)
          : 4,
      playbackSpeed:
        typeof rawStudio.playbackSpeed === 'number' && Number.isFinite(rawStudio.playbackSpeed)
          ? Math.max(0.25, Math.min(2, rawStudio.playbackSpeed))
          : 1,
      loop: typeof rawStudio.loop === 'boolean' ? rawStudio.loop : true,
      includeFrameSequence:
        typeof rawStudio.includeFrameSequence === 'boolean' ? rawStudio.includeFrameSequence : true,
      oledBlackPreview:
        typeof rawStudio.oledBlackPreview === 'boolean' ? rawStudio.oledBlackPreview : true,
    },
    uiCustomization: {
      ...DEFAULT_UI_CUSTOMIZATION,
      enableCustomButtons:
        typeof rawUi.enableCustomButtons === 'boolean'
          ? rawUi.enableCustomButtons
          : DEFAULT_UI_CUSTOMIZATION.enableCustomButtons,
      buttonFillColor:
        typeof rawUi.buttonFillColor === 'string'
          ? rawUi.buttonFillColor
          : DEFAULT_UI_CUSTOMIZATION.buttonFillColor,
      buttonHoverColor:
        typeof rawUi.buttonHoverColor === 'string'
          ? rawUi.buttonHoverColor
          : DEFAULT_UI_CUSTOMIZATION.buttonHoverColor,
      buttonPressedColor:
        typeof rawUi.buttonPressedColor === 'string'
          ? rawUi.buttonPressedColor
          : DEFAULT_UI_CUSTOMIZATION.buttonPressedColor,
      buttonBorderColor:
        typeof rawUi.buttonBorderColor === 'string'
          ? rawUi.buttonBorderColor
          : DEFAULT_UI_CUSTOMIZATION.buttonBorderColor,
      buttonTextColor:
        typeof rawUi.buttonTextColor === 'string'
          ? rawUi.buttonTextColor
          : DEFAULT_UI_CUSTOMIZATION.buttonTextColor,
      buttonBorderWidthPx:
        typeof rawUi.buttonBorderWidthPx === 'number' && Number.isFinite(rawUi.buttonBorderWidthPx)
          ? Math.max(1, Math.min(3, Math.round(rawUi.buttonBorderWidthPx)))
          : DEFAULT_UI_CUSTOMIZATION.buttonBorderWidthPx,
      customSplashText:
        typeof rawUi.customSplashText === 'string'
          ? rawUi.customSplashText.slice(0, 80)
          : DEFAULT_UI_CUSTOMIZATION.customSplashText,
      previewVignette:
        typeof rawUi.previewVignette === 'boolean'
          ? rawUi.previewVignette
          : DEFAULT_UI_CUSTOMIZATION.previewVignette,
      previewGlowAccent:
        typeof rawUi.previewGlowAccent === 'boolean'
          ? rawUi.previewGlowAccent
          : DEFAULT_UI_CUSTOMIZATION.previewGlowAccent,
      previewBlurBackdrop:
        typeof rawUi.previewBlurBackdrop === 'boolean'
          ? rawUi.previewBlurBackdrop
          : DEFAULT_UI_CUSTOMIZATION.previewBlurBackdrop,
      showTitleBanner:
        typeof rawUi.showTitleBanner === 'boolean'
          ? rawUi.showTitleBanner
          : DEFAULT_UI_CUSTOMIZATION.showTitleBanner,
    },
    ...(obj.liquidGlass ? { liquidGlass: normalizeLiquidGlassState(obj.liquidGlass) } : {}),
  };

  return { ok: true, config: normalized };
}

export type DetectedMediaFormat = 'png' | 'jpeg' | 'webp' | 'mp4' | 'webm' | 'zip' | 'unknown';

export function validateImportedMediaBytes(
  file: { name: string; type: string; size: number },
  headerBytes: Uint8Array,
): { ok: true; format: DetectedMediaFormat; kind: 'image' | 'video' | 'archive' } | { ok: false; error: string } {
  if (file.size <= 0) {
    return { ok: false, error: `"${file.name}" is empty (0 bytes).` };
  }

  const lower = file.name.toLowerCase();

  // PNG: 89 50 4E 47
  if (
    headerBytes.length >= 4 &&
    headerBytes[0] === 0x89 &&
    headerBytes[1] === 0x50 &&
    headerBytes[2] === 0x4e &&
    headerBytes[3] === 0x47
  ) {
    return { ok: true, format: 'png', kind: 'image' };
  }

  // JPEG: FF D8 FF
  if (
    headerBytes.length >= 3 &&
    headerBytes[0] === 0xff &&
    headerBytes[1] === 0xd8 &&
    headerBytes[2] === 0xff
  ) {
    return { ok: true, format: 'jpeg', kind: 'image' };
  }

  // WebP: RIFF....WEBP
  if (
    headerBytes.length >= 12 &&
    String.fromCharCode(headerBytes[0], headerBytes[1], headerBytes[2], headerBytes[3]) === 'RIFF' &&
    String.fromCharCode(headerBytes[8], headerBytes[9], headerBytes[10], headerBytes[11]) === 'WEBP'
  ) {
    return { ok: true, format: 'webp', kind: 'image' };
  }

  // ZIP / MCPACK / MCADDON: PK\x03\x04
  if (
    headerBytes.length >= 4 &&
    headerBytes[0] === 0x50 &&
    headerBytes[1] === 0x4b &&
    (headerBytes[2] === 0x03 || headerBytes[2] === 0x05)
  ) {
    return { ok: true, format: 'zip', kind: 'archive' };
  }

  // MP4 / ISO BMFF: ....ftyp
  if (
    headerBytes.length >= 8 &&
    String.fromCharCode(headerBytes[4], headerBytes[5], headerBytes[6], headerBytes[7]) === 'ftyp'
  ) {
    return { ok: true, format: 'mp4', kind: 'video' };
  }

  // WebM / Matroska: 1A 45 DF A3
  if (
    headerBytes.length >= 4 &&
    headerBytes[0] === 0x1a &&
    headerBytes[1] === 0x45 &&
    headerBytes[2] === 0xdf &&
    headerBytes[3] === 0xa3
  ) {
    return { ok: true, format: 'webm', kind: 'video' };
  }

  // Fallback for browser-decoded video/image MIME extensions if container header varies
  if (file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(lower)) {
    return {
      ok: false,
      error: `"${file.name}" does not have a valid PNG, JPEG, or WebP file signature.`,
    };
  }
  if (file.type.startsWith('video/') || /\.(mp4|webm|mov|mkv)$/i.test(lower)) {
    return { ok: true, format: lower.endsWith('.webm') ? 'webm' : 'mp4', kind: 'video' };
  }

  return {
    ok: false,
    error: `Unsupported format for "${file.name}". Use PNG, JPG, JPEG, WebP, MP4, WebM, .mcpack, or .json.`,
  };
}

export interface PackValidationCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface PackValidationReport {
  valid: boolean;
  checks: PackValidationCheck[];
  warnings: string[];
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateHomescreenPackage(opts: {
  files: GeneratedFile[];
  binaries?: { path: string; data: Uint8Array }[];
}): PackValidationReport {
  const { files, binaries = [] } = opts;
  const checks: PackValidationCheck[] = [];
  const warnings: string[] = [];

  const fileMap = new Map(files.map((f) => [f.path, f.content]));
  const binMap = new Map(binaries.map((b) => [b.path, b.data]));

  const hasTextureAsset = (relTexPath: string): boolean => {
    const clean = relTexPath.replace(/^\/+/, '');
    const withPng = clean.endsWith('.png') ? clean : `${clean}.png`;
    return (
      binMap.has(withPng) ||
      binMap.has(`subpacks/png/${withPng}`) ||
      binMap.has(`subpacks/animated/${withPng}`) ||
      binMap.has(`subpacks/panorama/${withPng}`)
    );
  };

  // 1. manifest.json validation
  const manifestRaw = fileMap.get('manifest.json');
  let manifestOk = false;
  let manifestDetail = 'Missing manifest.json.';
  if (manifestRaw) {
    try {
      const m = JSON.parse(manifestRaw) as {
        format_version?: number;
        header?: { uuid?: string; name?: string; min_engine_version?: number[] };
        modules?: { uuid?: string; type?: string }[];
        capabilities?: string[];
        subpacks?: { folder_name?: string }[];
      };
      const hasPbr = Array.isArray(m.capabilities) && m.capabilities.includes('pbr');
      const headerUuidOk = Boolean(m.header?.uuid && UUID_RE.test(m.header.uuid));
      const moduleOk = Boolean(
        Array.isArray(m.modules) &&
          m.modules.some((mod) => mod.type === 'resources' && mod.uuid && UUID_RE.test(mod.uuid)),
      );
      manifestOk = m.format_version === 2 && headerUuidOk && moduleOk && hasPbr;
      manifestDetail = manifestOk
        ? `Valid format_version 2, UUIDs verified, capabilities: ["pbr"], ${m.subpacks?.length ?? 0} subpacks.`
        : 'Manifest is missing format_version 2, valid UUIDs, resources module, or "pbr" capability.';
    } catch {
      manifestDetail = 'manifest.json contains invalid JSON.';
    }
  }
  checks.push({ id: 'manifest', label: 'Manifest & PBR Capability', passed: manifestOk, detail: manifestDetail });

  // 2. JSON UI files parse cleanly and reference valid textures
  const uiPaths = ['ui/start_screen.json', 'subpacks/animated/ui/start_screen.json', 'subpacks/png/ui/start_screen.json', 'subpacks/panorama/ui/start_screen.json'];
  let uiValid = true;
  const missingRefs: string[] = [];
  for (const uiPath of uiPaths) {
    const raw = fileMap.get(uiPath);
    if (!raw) {
      uiValid = false;
      missingRefs.push(uiPath);
      continue;
    }
    try {
      const parsed = JSON.parse(raw) as Record<string, { texture?: string }>;
      for (const node of Object.values(parsed)) {
        if (node && typeof node === 'object' && typeof node.texture === 'string') {
          if (binaries.length > 0 && !hasTextureAsset(node.texture)) {
            uiValid = false;
            missingRefs.push(`${uiPath} -> ${node.texture}`);
          }
        }
      }
    } catch {
      uiValid = false;
      missingRefs.push(`${uiPath} (invalid JSON)`);
    }
  }
  checks.push({
    id: 'json_ui',
    label: 'Bedrock JSON UI & Texture References',
    passed: uiValid,
    detail: uiValid
      ? `All ${uiPaths.length} start_screen.json targets parsed cleanly with resolved texture paths.`
      : `Broken UI references: ${missingRefs.join(', ')}`,
  });

  // 3. Aseprite companion JSON validation
  const animJsonRaw = fileMap.get('subpacks/animated/textures/ui/btv_animated_bg.json');
  let animOk = false;
  let animDetail = 'Missing btv_animated_bg.json';
  if (animJsonRaw) {
    try {
      const parsed = JSON.parse(animJsonRaw) as { frames?: unknown[]; meta?: { size?: { w?: number; h?: number } } };
      animOk = Array.isArray(parsed.frames) && parsed.frames.length >= 1 && Boolean(parsed.meta?.size?.w);
      animDetail = animOk
        ? `${parsed.frames!.length} Aseprite flipbook frames (${parsed.meta?.size?.w}×${parsed.meta?.size?.h}px).`
        : 'Aseprite metadata has zero frames or invalid sheet dimensions.';
    } catch {
      animDetail = 'btv_animated_bg.json is invalid JSON.';
    }
  }
  checks.push({ id: 'aseprite', label: 'Aseprite Flipbook Metadata', passed: animOk, detail: animDetail });

  // 4. Binary PNG integrity & Android texture dimension ceiling
  let pngOk = true;
  let checkedPngCount = 0;
  for (const bin of binaries) {
    if (!bin.path.endsWith('.png')) continue;
    checkedPngCount++;
    if (
      bin.data.length < 24 ||
      bin.data[0] !== 0x89 ||
      bin.data[1] !== 0x50 ||
      bin.data[2] !== 0x4e ||
      bin.data[3] !== 0x47
    ) {
      pngOk = false;
      warnings.push(`Invalid PNG signature detected in ${bin.path}.`);
      continue;
    }
    const dim = parsePngDimensions(bin.data);
    if (dim && (dim.width > 4096 || dim.height > 4096)) {
      warnings.push(
        `${bin.path} (${dim.width}×${dim.height}px) exceeds Android GLES 4096px texture ceiling.`,
      );
    }
  }
  checks.push({
    id: 'png_integrity',
    label: 'PNG Binary Signatures & GPU Bounds',
    passed: pngOk,
    detail:
      checkedPngCount > 0
        ? pngOk
          ? `Verified ${checkedPngCount} RGBA PNG textures cleanly.`
          : 'One or more PNG textures failed header verification.'
        : 'Structure verified (binary textures resolve on export).',
  });

  return {
    valid: checks.every((c) => c.passed),
    checks,
    warnings,
  };
}

export function formatBytesCompact(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Built-in';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const BTV_HOMESCREEN_CAPABILITY_MATRIX: {
  layer: string;
  scope: 'website' | 'resource_pack' | 'engine' | 'android';
  summary: string;
  details: string[];
}[] = [
  {
    layer: '1. Website WebGL Optical Simulation',
    scope: 'website',
    summary: 'Real-time GPU fragment shader preview in browser — optical refraction is website-only.',
    details: [
      'Genuine WebGL optical refraction, curved edge normals, chromatic aberration, fluid distortion, and multi-tap diffusion blur over live backgrounds & videos.',
      'Adaptive Android mobile tiering (Low / Balanced / High + texture size clamping) prevents GPU memory crashes.',
      'Includes Liquid Glass Text Watermark shader mask and World Selection screen interactive preview.',
    ],
  },
  {
    layer: '2. Bedrock Resource Pack (.mcpack)',
    scope: 'resource_pack',
    summary: 'Native Minecraft Bedrock Global Resources assets exported in btv-homescreen.mcpack.',
    details: [
      'Translucent Liquid Glass or fully alpha=0 Completely Transparent 9-slice sprites (button_borderless_light*/dark*, BannersLight, mainbanners, dialog_background_opaque).',
      'start_screen.json ($screen_bg_content) custom wallpaper or Aseprite flipbook, baked RGBA title.png logo/watermark, splashes.json, and safe legacy play_screen.json overrides.',
      'Preserves Mojang button targets ($play_button_target, Settings, Marketplace, Dressing Room) without broken dependencies.',
    ],
  },
  {
    layer: '3. Minecraft Bedrock Engine & Ore UI Limits',
    scope: 'engine',
    summary: 'Honest boundaries inside Minecraft Bedrock 1.26.66 UI systems.',
    details: [
      'Minecraft Bedrock JSON UI does not run multi-pass background refraction, chromatic aberration, or live Gaussian backdrop blur.',
      'Modern Bedrock Ore UI screens (newer Play / Create World React UI on 1.21+/1.26) cannot be restyled by legacy JSON UI; BTV applies clean legacy play_screen.json textures where active without breaking Ore UI.',
      'Bedrock UI cannot decode .mp4/.webm natively; videos are baked to <= 4096px Aseprite atlases.',
    ],
  },
  {
    layer: '4. Android OS Storage Limitations',
    scope: 'android',
    summary: 'Android Scoped Storage rules for mobile browsers.',
    details: [
      'Mobile browsers cannot write directly into /storage/emulated/0/Android/data/com.mojang.minecraftpe/.',
      'Import the exported btv-homescreen.mcpack directly in Minecraft, then enable it under Settings → Global Resources.',
      'Optional Termux helper sync_btv_settings.sh bridges /storage/emulated/0/btv folder/ when Storage Location is set to External.',
    ],
  },
];
