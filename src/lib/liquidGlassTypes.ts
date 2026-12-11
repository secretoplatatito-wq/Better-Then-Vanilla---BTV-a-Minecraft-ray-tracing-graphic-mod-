export type GlassMaterialId =
  | 'crystal'
  | 'smoked'
  | 'iridescent'
  | 'frosted'
  | 'tinted'
  | 'liquid_crystal'
  | 'water'
  | 'invisible';

export type GlassParamKey =
  | 'transparency'
  | 'refraction'
  | 'chromaticAberration'
  | 'thickness'
  | 'reflection'
  | 'edgeHighlight'
  | 'blur'
  | 'distortion'
  | 'gloss'
  | 'animationIntensity';

export interface GlassMaterialParams {
  transparency: number;
  refraction: number;
  chromaticAberration: number;
  thickness: number;
  reflection: number;
  edgeHighlight: number;
  blur: number;
  distortion: number;
  tintColor: string;
  gloss: number;
  animationIntensity: number;
}

export interface GlassMaterialDefinition {
  id: GlassMaterialId;
  name: string;
  subtitle: string;
  description: string;
  opticalBehavior: string;
  previewSwatches: [string, string, string];
  emphasizedParams: GlassParamKey[];
  visibleParams: GlassParamKey[];
  supportsTintColor: boolean;
  defaults: GlassMaterialParams;
}

export const GLASS_PARAM_META: Record<
  GlassParamKey,
  { label: string; hint: string; min: number; max: number; step: number }
> = {
  transparency: {
    label: 'Transparency',
    hint: 'Controls light pass-through vs glass body absorption',
    min: 0.15,
    max: 0.99,
    step: 0.01,
  },
  refraction: {
    label: 'Refraction Intensity',
    hint: 'Optical bevel bending along curved panel edges',
    min: 0,
    max: 1,
    step: 0.01,
  },
  chromaticAberration: {
    label: 'Chromatic Aberration',
    hint: 'Subtle RGB edge dispersion around refractive borders',
    min: 0,
    max: 1,
    step: 0.01,
  },
  thickness: {
    label: 'Glass Thickness',
    hint: 'Internal rim depth & optical density gradient',
    min: 0.05,
    max: 1,
    step: 0.01,
  },
  reflection: {
    label: 'Reflection Intensity',
    hint: 'Fresnel sky & ambient mirror highlights along borders',
    min: 0,
    max: 1,
    step: 0.01,
  },
  edgeHighlight: {
    label: 'Edge Highlights',
    hint: 'Crisp top & corner specular rim illumination',
    min: 0,
    max: 1,
    step: 0.01,
  },
  blur: {
    label: 'Blur & Diffusion',
    hint: 'Micro-surface light scatter behind the panel',
    min: 0,
    max: 1,
    step: 0.01,
  },
  distortion: {
    label: 'Optical Distortion',
    hint: 'Organic wave displacement across glass surfaces',
    min: 0,
    max: 1,
    step: 0.01,
  },
  gloss: {
    label: 'Surface Gloss',
    hint: 'Directional specular sheen sweep across panel face',
    min: 0,
    max: 1,
    step: 0.01,
  },
  animationIntensity: {
    label: 'Animation Intensity',
    hint: 'Live ripple motion & drifting sheen amplitude',
    min: 0,
    max: 1,
    step: 0.01,
  },
};

export const GLASS_MATERIAL_CATALOG: GlassMaterialDefinition[] = [
  {
    id: 'crystal',
    name: 'Crystal Glass',
    subtitle: 'High clarity & bevel refraction',
    description: 'High clarity refractive borders with razor-sharp specular highlights.',
    opticalBehavior: 'Minimal haze, pronounced lens bending near corners, clean prism rim.',
    previewSwatches: ['#E0F2FE', '#FFFFFF', '#7DD3FC'],
    emphasizedParams: ['refraction', 'transparency', 'edgeHighlight', 'gloss'],
    visibleParams: [
      'transparency',
      'refraction',
      'chromaticAberration',
      'thickness',
      'reflection',
      'edgeHighlight',
      'gloss',
      'blur',
    ],
    supportsTintColor: true,
    defaults: {
      transparency: 0.88,
      refraction: 0.78,
      chromaticAberration: 0.34,
      thickness: 0.62,
      reflection: 0.68,
      edgeHighlight: 0.85,
      blur: 0.14,
      distortion: 0.12,
      tintColor: '#E0F2FE',
      gloss: 0.82,
      animationIntensity: 0.25,
    },
  },
  {
    id: 'smoked',
    name: 'Smoked Glass',
    subtitle: 'Dark contrast & crisp reflections',
    description: 'Deep charcoal optical tint keeping menu text razor-legible over bright worlds.',
    opticalBehavior: 'Balanced dark absorption with sleek Fresnel highlights.',
    previewSwatches: ['#0B0E14', '#334155', '#94A3B8'],
    emphasizedParams: ['transparency', 'thickness', 'reflection', 'edgeHighlight'],
    visibleParams: [
      'transparency',
      'thickness',
      'reflection',
      'edgeHighlight',
      'refraction',
      'blur',
      'gloss',
    ],
    supportsTintColor: true,
    defaults: {
      transparency: 0.56,
      refraction: 0.44,
      chromaticAberration: 0.12,
      thickness: 0.78,
      reflection: 0.72,
      edgeHighlight: 0.68,
      blur: 0.48,
      distortion: 0.06,
      tintColor: '#0F172A',
      gloss: 0.62,
      animationIntensity: 0.18,
    },
  },
  {
    id: 'iridescent',
    name: 'Iridescent Glass',
    subtitle: 'Spectral thin-film reflections',
    description: 'Thin-film spectral shimmer shifting gently from violet to cyan along edges.',
    opticalBehavior: 'Angle-sensitive spectral rim interference + calibrated edge dispersion.',
    previewSwatches: ['#C084FC', '#22D3EE', '#F472B6'],
    emphasizedParams: ['reflection', 'chromaticAberration', 'gloss', 'animationIntensity'],
    visibleParams: [
      'reflection',
      'chromaticAberration',
      'gloss',
      'edgeHighlight',
      'refraction',
      'transparency',
      'thickness',
      'animationIntensity',
    ],
    supportsTintColor: true,
    defaults: {
      transparency: 0.81,
      refraction: 0.64,
      chromaticAberration: 0.72,
      thickness: 0.54,
      reflection: 0.88,
      edgeHighlight: 0.84,
      blur: 0.22,
      distortion: 0.24,
      tintColor: '#A78BFA',
      gloss: 0.9,
      animationIntensity: 0.55,
    },
  },
  {
    id: 'frosted',
    name: 'Frosted Glass',
    subtitle: 'Soft optical diffusion & scatter',
    description: 'Silky micro-blasted glass diffusing intense background details gracefully.',
    opticalBehavior: 'Wide soft multi-tap scatter with muted internal brightness.',
    previewSwatches: ['#F1F5F9', '#CBD5E1', '#E2E8F0'],
    emphasizedParams: ['blur', 'transparency', 'thickness', 'edgeHighlight'],
    visibleParams: [
      'blur',
      'transparency',
      'thickness',
      'edgeHighlight',
      'reflection',
      'refraction',
      'gloss',
    ],
    supportsTintColor: true,
    defaults: {
      transparency: 0.72,
      refraction: 0.36,
      chromaticAberration: 0.14,
      thickness: 0.7,
      reflection: 0.45,
      edgeHighlight: 0.76,
      blur: 0.88,
      distortion: 0.1,
      tintColor: '#E2E8F0',
      gloss: 0.42,
      animationIntensity: 0.14,
    },
  },
  {
    id: 'tinted',
    name: 'Tinted Glass',
    subtitle: 'Custom colored light transmission',
    description: 'Rich stained optical transmission tinted by your chosen accent hue.',
    opticalBehavior: 'Color-filtered refraction with crisp tinted rim depth.',
    previewSwatches: ['#38BDF8', '#0EA5E9', '#0369A1'],
    emphasizedParams: ['transparency', 'refraction', 'thickness', 'reflection'],
    visibleParams: [
      'transparency',
      'refraction',
      'thickness',
      'reflection',
      'edgeHighlight',
      'blur',
      'gloss',
      'chromaticAberration',
    ],
    supportsTintColor: true,
    defaults: {
      transparency: 0.68,
      refraction: 0.58,
      chromaticAberration: 0.24,
      thickness: 0.66,
      reflection: 0.64,
      edgeHighlight: 0.74,
      blur: 0.34,
      distortion: 0.14,
      tintColor: '#38BDF8',
      gloss: 0.72,
      animationIntensity: 0.22,
    },
  },
  {
    id: 'liquid_crystal',
    name: 'Liquid Crystal',
    subtitle: 'Fluid shimmering surface energy',
    description: 'Animated crystalline ripples bending specular reflections cleanly across cards.',
    opticalBehavior: 'Harmonic surface normal modulation with subtle prismatic sheen.',
    previewSwatches: ['#A855F7', '#38BDF8', '#E879F9'],
    emphasizedParams: ['animationIntensity', 'distortion', 'chromaticAberration', 'gloss'],
    visibleParams: [
      'animationIntensity',
      'distortion',
      'chromaticAberration',
      'refraction',
      'reflection',
      'gloss',
      'edgeHighlight',
      'transparency',
      'thickness',
    ],
    supportsTintColor: true,
    defaults: {
      transparency: 0.82,
      refraction: 0.72,
      chromaticAberration: 0.56,
      thickness: 0.58,
      reflection: 0.8,
      edgeHighlight: 0.78,
      blur: 0.24,
      distortion: 0.62,
      tintColor: '#C084FC',
      gloss: 0.86,
      animationIntensity: 0.78,
    },
  },
  {
    id: 'water',
    name: 'Water Glass',
    subtitle: 'Organic flowing lens distortion',
    description: 'Natural fluid meniscus ripples inspired by calm sunlit surface caustics.',
    opticalBehavior: 'Multi-frequency smooth wave displacement + pure optical clarity.',
    previewSwatches: ['#22D3EE', '#06B6D4', '#A5F3FC'],
    emphasizedParams: ['distortion', 'animationIntensity', 'refraction', 'gloss'],
    visibleParams: [
      'distortion',
      'animationIntensity',
      'refraction',
      'transparency',
      'reflection',
      'gloss',
      'edgeHighlight',
      'blur',
    ],
    supportsTintColor: true,
    defaults: {
      transparency: 0.87,
      refraction: 0.82,
      chromaticAberration: 0.28,
      thickness: 0.48,
      reflection: 0.74,
      edgeHighlight: 0.72,
      blur: 0.16,
      distortion: 0.84,
      tintColor: '#67E8F9',
      gloss: 0.84,
      animationIntensity: 0.82,
    },
  },
  {
    id: 'invisible',
    name: 'Invisible Glass',
    subtitle: 'Ultra-minimal edge refraction',
    description: 'Near-zero panel tint leaving only razor-thin bevel refraction around text.',
    opticalBehavior: '96% transparent interior with delicate curved edge highlights.',
    previewSwatches: ['#FFFFFF', '#94A3B8', '#E2E8F0'],
    emphasizedParams: ['transparency', 'edgeHighlight', 'refraction', 'reflection'],
    visibleParams: [
      'transparency',
      'edgeHighlight',
      'refraction',
      'reflection',
      'chromaticAberration',
      'gloss',
    ],
    supportsTintColor: false,
    defaults: {
      transparency: 0.96,
      refraction: 0.48,
      chromaticAberration: 0.2,
      thickness: 0.22,
      reflection: 0.34,
      edgeHighlight: 0.56,
      blur: 0.04,
      distortion: 0.05,
      tintColor: '#F8FAFC',
      gloss: 0.48,
      animationIntensity: 0.12,
    },
  },
];

export function getGlassMaterialDefinition(id: GlassMaterialId): GlassMaterialDefinition {
  return GLASS_MATERIAL_CATALOG.find((m) => m.id === id) ?? GLASS_MATERIAL_CATALOG[0];
}

export type InterfaceMode = 'liquid_glass' | 'completely_transparent';
export type NavLayoutMode = 'vertical' | 'horizontal';
export type NavPositionMode = 'center' | 'bottom' | 'left';
export type AndroidQualityTier = 'auto' | 'low' | 'balanced' | 'high';
export type PreviewScreenTab = 'main_menu' | 'world_selection';

export interface TransparentModeConfig {
  fontFamily: 'system' | 'display' | 'mono' | 'serif';
  fontWeight: 500 | 600 | 700 | 800;
  letterSpacingPx: number;
  fontSizePx: number;
  textColor: string;
  hoverColor: string;
  textGlow: boolean;
  textShadow: boolean;
  showIcons: boolean;
  buttonSpacingPx: number;
  alignment: 'center' | 'left';
}

export interface GlassLayoutConfig {
  navLayout: NavLayoutMode;
  navPosition: NavPositionMode;
  buttonSpacingPx: number;
  panelWidthPx: number;
  panelHeightPx: number;
  cornerRadiusPx: number;
  typographySizePx: number;
  animationSpeed: number;
  animatedReflections: boolean;
  backgroundMotion: boolean;
  transitionMs: number;
  androidQuality: AndroidQualityTier;
  reducedMotion: boolean;
  includeLegacyPlayScreen: boolean;
  showBeforeAfter: boolean;
  beforeAfterSplitPct: number;
}

export type WatermarkMode = 'text' | 'image' | 'liquid_glass_text';
export type WatermarkAnchor = 'top_center' | 'top_left' | 'top_right' | 'center';

export interface WatermarkConfig {
  enabled: boolean;
  mode: WatermarkMode;
  text: string;
  fontFamily: 'display' | 'system' | 'mono' | 'serif';
  fontSizePx: number;
  fontWeight: 600 | 700 | 800;
  letterSpacingPx: number;
  anchor: WatermarkAnchor;
  offsetX: number;
  offsetY: number;
  opacity: number;
  color: string;
  shadow: boolean;
  glow: boolean;
  glassHighlight: number;
  imageUrl?: string;
  imageName?: string;
  imageScale: number;
  imageFit: 'contain' | 'cover';
  clipMask: boolean;
}

export interface LiquidGlassPreset {
  id: string;
  name: string;
  materialId: GlassMaterialId;
  params: GlassMaterialParams;
  interfaceMode: InterfaceMode;
  createdAt: string;
  updatedAt: string;
  isDefault?: boolean;
}

export interface LiquidGlassState {
  interfaceMode: InterfaceMode;
  selectedMaterialId: GlassMaterialId;
  materialParams: GlassMaterialParams;
  transparentMode: TransparentModeConfig;
  layout: GlassLayoutConfig;
  watermark: WatermarkConfig;
  activePresetId: string | null;
  customPresets: LiquidGlassPreset[];
}

export const DEFAULT_TRANSPARENT_MODE_CONFIG: TransparentModeConfig = {
  fontFamily: 'display',
  fontWeight: 700,
  letterSpacingPx: 2.2,
  fontSizePx: 14,
  textColor: '#F8FAFC',
  hoverColor: '#A78BFA',
  textGlow: true,
  textShadow: true,
  showIcons: true,
  buttonSpacingPx: 12,
  alignment: 'center',
};

export const DEFAULT_GLASS_LAYOUT_CONFIG: GlassLayoutConfig = {
  navLayout: 'vertical',
  navPosition: 'center',
  buttonSpacingPx: 8,
  panelWidthPx: 256,
  panelHeightPx: 40,
  cornerRadiusPx: 14,
  typographySizePx: 13,
  animationSpeed: 1,
  animatedReflections: true,
  backgroundMotion: true,
  transitionMs: 220,
  androidQuality: 'auto',
  reducedMotion: false,
  includeLegacyPlayScreen: true,
  showBeforeAfter: false,
  beforeAfterSplitPct: 50,
};

export const DEFAULT_WATERMARK_CONFIG: WatermarkConfig = {
  enabled: true,
  mode: 'liquid_glass_text',
  text: 'BETTER THEN VANILLA',
  fontFamily: 'display',
  fontSizePx: 26,
  fontWeight: 800,
  letterSpacingPx: 2.4,
  anchor: 'top_center',
  offsetX: 0,
  offsetY: 0,
  opacity: 0.96,
  color: '#F8FAFC',
  shadow: true,
  glow: true,
  glassHighlight: 0.85,
  imageUrl: undefined,
  imageName: undefined,
  imageScale: 1,
  imageFit: 'contain',
  clipMask: false,
};

export function createDefaultLiquidGlassState(): LiquidGlassState {
  const crystal = getGlassMaterialDefinition('crystal');
  return {
    interfaceMode: 'liquid_glass',
    selectedMaterialId: 'crystal',
    materialParams: { ...crystal.defaults },
    transparentMode: { ...DEFAULT_TRANSPARENT_MODE_CONFIG },
    layout: { ...DEFAULT_GLASS_LAYOUT_CONFIG },
    watermark: { ...DEFAULT_WATERMARK_CONFIG },
    activePresetId: null,
    customPresets: [],
  };
}

export const DEFAULT_LIQUID_GLASS_STATE: LiquidGlassState = createDefaultLiquidGlassState();

const GLASS_STORAGE_KEY = 'btv_liquid_glass_library_v1';

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function sanitizeHexColor(hex: string | undefined, fallback: string): string {
  if (typeof hex !== 'string') return fallback;
  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`.toUpperCase();
  }
  return fallback;
}

export function normalizeGlassMaterialParams(
  raw: Partial<GlassMaterialParams> | undefined,
  materialId: GlassMaterialId,
): GlassMaterialParams {
  const def = getGlassMaterialDefinition(materialId);
  const d = def.defaults;
  const num = (v: unknown, fb: number, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : fb;

  return {
    transparency: num(raw?.transparency, d.transparency, 0.15, 0.99),
    refraction: num(raw?.refraction, d.refraction, 0, 1),
    chromaticAberration: num(raw?.chromaticAberration, d.chromaticAberration, 0, 1),
    thickness: num(raw?.thickness, d.thickness, 0.05, 1),
    reflection: num(raw?.reflection, d.reflection, 0, 1),
    edgeHighlight: num(raw?.edgeHighlight, d.edgeHighlight, 0, 1),
    blur: num(raw?.blur, d.blur, 0, 1),
    distortion: num(raw?.distortion, d.distortion, 0, 1),
    tintColor: sanitizeHexColor(raw?.tintColor, d.tintColor),
    gloss: num(raw?.gloss, d.gloss, 0, 1),
    animationIntensity: num(raw?.animationIntensity, d.animationIntensity, 0, 1),
  };
}

export function normalizeLiquidGlassState(raw: unknown): LiquidGlassState {
  const fallback = createDefaultLiquidGlassState();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<LiquidGlassState>;

  const validMaterialIds = new Set<GlassMaterialId>(
    GLASS_MATERIAL_CATALOG.map((m) => m.id),
  );
  const materialId: GlassMaterialId =
    obj.selectedMaterialId && validMaterialIds.has(obj.selectedMaterialId)
      ? obj.selectedMaterialId
      : fallback.selectedMaterialId;

  const interfaceMode: InterfaceMode =
    obj.interfaceMode === 'completely_transparent'
      ? 'completely_transparent'
      : 'liquid_glass';

  const rawTm = (obj.transparentMode ?? {}) as Partial<TransparentModeConfig>;
  const rawLayout = (obj.layout ?? {}) as Partial<GlassLayoutConfig>;
  const rawWm = (obj.watermark ?? {}) as Partial<WatermarkConfig>;

  const validPresets: LiquidGlassPreset[] = Array.isArray(obj.customPresets)
    ? obj.customPresets
        .filter((p): p is LiquidGlassPreset => Boolean(p && typeof p === 'object' && p.id && p.name))
        .map((p) => {
          const mId = validMaterialIds.has(p.materialId) ? p.materialId : 'crystal';
          return {
            id: String(p.id),
            name: String(p.name).slice(0, 60),
            materialId: mId,
            params: normalizeGlassMaterialParams(p.params, mId),
            interfaceMode:
              p.interfaceMode === 'completely_transparent'
                ? 'completely_transparent'
                : 'liquid_glass',
            createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
            updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
          };
        })
    : [];

  return {
    interfaceMode,
    selectedMaterialId: materialId,
    materialParams: normalizeGlassMaterialParams(obj.materialParams, materialId),
    transparentMode: {
      fontFamily:
        rawTm.fontFamily === 'system' ||
        rawTm.fontFamily === 'mono' ||
        rawTm.fontFamily === 'serif'
          ? rawTm.fontFamily
          : 'display',
      fontWeight:
        rawTm.fontWeight === 500 || rawTm.fontWeight === 600 || rawTm.fontWeight === 800
          ? rawTm.fontWeight
          : 700,
      letterSpacingPx:
        typeof rawTm.letterSpacingPx === 'number' && Number.isFinite(rawTm.letterSpacingPx)
          ? clamp(rawTm.letterSpacingPx, 0, 8)
          : DEFAULT_TRANSPARENT_MODE_CONFIG.letterSpacingPx,
      fontSizePx:
        typeof rawTm.fontSizePx === 'number' && Number.isFinite(rawTm.fontSizePx)
          ? clamp(rawTm.fontSizePx, 11, 22)
          : DEFAULT_TRANSPARENT_MODE_CONFIG.fontSizePx,
      textColor: sanitizeHexColor(rawTm.textColor, DEFAULT_TRANSPARENT_MODE_CONFIG.textColor),
      hoverColor: sanitizeHexColor(rawTm.hoverColor, DEFAULT_TRANSPARENT_MODE_CONFIG.hoverColor),
      textGlow:
        typeof rawTm.textGlow === 'boolean'
          ? rawTm.textGlow
          : DEFAULT_TRANSPARENT_MODE_CONFIG.textGlow,
      textShadow:
        typeof rawTm.textShadow === 'boolean'
          ? rawTm.textShadow
          : DEFAULT_TRANSPARENT_MODE_CONFIG.textShadow,
      showIcons:
        typeof rawTm.showIcons === 'boolean'
          ? rawTm.showIcons
          : DEFAULT_TRANSPARENT_MODE_CONFIG.showIcons,
      buttonSpacingPx:
        typeof rawTm.buttonSpacingPx === 'number' && Number.isFinite(rawTm.buttonSpacingPx)
          ? clamp(rawTm.buttonSpacingPx, 4, 28)
          : DEFAULT_TRANSPARENT_MODE_CONFIG.buttonSpacingPx,
      alignment: rawTm.alignment === 'left' ? 'left' : 'center',
    },
    layout: {
      navLayout: rawLayout.navLayout === 'horizontal' ? 'horizontal' : 'vertical',
      navPosition:
        rawLayout.navPosition === 'bottom' || rawLayout.navPosition === 'left'
          ? rawLayout.navPosition
          : 'center',
      buttonSpacingPx:
        typeof rawLayout.buttonSpacingPx === 'number' && Number.isFinite(rawLayout.buttonSpacingPx)
          ? clamp(rawLayout.buttonSpacingPx, 4, 24)
          : DEFAULT_GLASS_LAYOUT_CONFIG.buttonSpacingPx,
      panelWidthPx:
        typeof rawLayout.panelWidthPx === 'number' && Number.isFinite(rawLayout.panelWidthPx)
          ? clamp(rawLayout.panelWidthPx, 180, 340)
          : DEFAULT_GLASS_LAYOUT_CONFIG.panelWidthPx,
      panelHeightPx:
        typeof rawLayout.panelHeightPx === 'number' && Number.isFinite(rawLayout.panelHeightPx)
          ? clamp(rawLayout.panelHeightPx, 32, 56)
          : DEFAULT_GLASS_LAYOUT_CONFIG.panelHeightPx,
      cornerRadiusPx:
        typeof rawLayout.cornerRadiusPx === 'number' && Number.isFinite(rawLayout.cornerRadiusPx)
          ? clamp(rawLayout.cornerRadiusPx, 2, 26)
          : DEFAULT_GLASS_LAYOUT_CONFIG.cornerRadiusPx,
      typographySizePx:
        typeof rawLayout.typographySizePx === 'number' && Number.isFinite(rawLayout.typographySizePx)
          ? clamp(rawLayout.typographySizePx, 11, 18)
          : DEFAULT_GLASS_LAYOUT_CONFIG.typographySizePx,
      animationSpeed:
        typeof rawLayout.animationSpeed === 'number' && Number.isFinite(rawLayout.animationSpeed)
          ? clamp(rawLayout.animationSpeed, 0.25, 2)
          : DEFAULT_GLASS_LAYOUT_CONFIG.animationSpeed,
      animatedReflections:
        typeof rawLayout.animatedReflections === 'boolean'
          ? rawLayout.animatedReflections
          : DEFAULT_GLASS_LAYOUT_CONFIG.animatedReflections,
      backgroundMotion:
        typeof rawLayout.backgroundMotion === 'boolean'
          ? rawLayout.backgroundMotion
          : DEFAULT_GLASS_LAYOUT_CONFIG.backgroundMotion,
      transitionMs:
        typeof rawLayout.transitionMs === 'number' && Number.isFinite(rawLayout.transitionMs)
          ? clamp(rawLayout.transitionMs, 80, 450)
          : DEFAULT_GLASS_LAYOUT_CONFIG.transitionMs,
      androidQuality:
        rawLayout.androidQuality === 'low' ||
        rawLayout.androidQuality === 'balanced' ||
        rawLayout.androidQuality === 'high'
          ? rawLayout.androidQuality
          : 'auto',
      reducedMotion:
        typeof rawLayout.reducedMotion === 'boolean'
          ? rawLayout.reducedMotion
          : DEFAULT_GLASS_LAYOUT_CONFIG.reducedMotion,
      includeLegacyPlayScreen:
        typeof rawLayout.includeLegacyPlayScreen === 'boolean'
          ? rawLayout.includeLegacyPlayScreen
          : DEFAULT_GLASS_LAYOUT_CONFIG.includeLegacyPlayScreen,
      showBeforeAfter:
        typeof rawLayout.showBeforeAfter === 'boolean'
          ? rawLayout.showBeforeAfter
          : DEFAULT_GLASS_LAYOUT_CONFIG.showBeforeAfter,
      beforeAfterSplitPct:
        typeof rawLayout.beforeAfterSplitPct === 'number' && Number.isFinite(rawLayout.beforeAfterSplitPct)
          ? clamp(rawLayout.beforeAfterSplitPct, 10, 90)
          : DEFAULT_GLASS_LAYOUT_CONFIG.beforeAfterSplitPct,
    },
    watermark: {
      enabled:
        typeof rawWm.enabled === 'boolean' ? rawWm.enabled : DEFAULT_WATERMARK_CONFIG.enabled,
      mode:
        rawWm.mode === 'text' || rawWm.mode === 'image' || rawWm.mode === 'liquid_glass_text'
          ? rawWm.mode
          : DEFAULT_WATERMARK_CONFIG.mode,
      text:
        typeof rawWm.text === 'string' && rawWm.text.trim().length > 0
          ? rawWm.text.slice(0, 64)
          : DEFAULT_WATERMARK_CONFIG.text,
      fontFamily:
        rawWm.fontFamily === 'system' || rawWm.fontFamily === 'mono' || rawWm.fontFamily === 'serif'
          ? rawWm.fontFamily
          : 'display',
      fontSizePx:
        typeof rawWm.fontSizePx === 'number' && Number.isFinite(rawWm.fontSizePx)
          ? clamp(rawWm.fontSizePx, 14, 48)
          : DEFAULT_WATERMARK_CONFIG.fontSizePx,
      fontWeight:
        rawWm.fontWeight === 600 || rawWm.fontWeight === 700 ? rawWm.fontWeight : 800,
      letterSpacingPx:
        typeof rawWm.letterSpacingPx === 'number' && Number.isFinite(rawWm.letterSpacingPx)
          ? clamp(rawWm.letterSpacingPx, 0, 10)
          : DEFAULT_WATERMARK_CONFIG.letterSpacingPx,
      anchor:
        rawWm.anchor === 'top_left' || rawWm.anchor === 'top_right' || rawWm.anchor === 'center'
          ? rawWm.anchor
          : 'top_center',
      offsetX:
        typeof rawWm.offsetX === 'number' && Number.isFinite(rawWm.offsetX)
          ? clamp(rawWm.offsetX, -120, 120)
          : 0,
      offsetY:
        typeof rawWm.offsetY === 'number' && Number.isFinite(rawWm.offsetY)
          ? clamp(rawWm.offsetY, -60, 120)
          : 0,
      opacity:
        typeof rawWm.opacity === 'number' && Number.isFinite(rawWm.opacity)
          ? clamp(rawWm.opacity, 0.1, 1)
          : DEFAULT_WATERMARK_CONFIG.opacity,
      color: sanitizeHexColor(rawWm.color, DEFAULT_WATERMARK_CONFIG.color),
      shadow:
        typeof rawWm.shadow === 'boolean' ? rawWm.shadow : DEFAULT_WATERMARK_CONFIG.shadow,
      glow: typeof rawWm.glow === 'boolean' ? rawWm.glow : DEFAULT_WATERMARK_CONFIG.glow,
      glassHighlight:
        typeof rawWm.glassHighlight === 'number' && Number.isFinite(rawWm.glassHighlight)
          ? clamp(rawWm.glassHighlight, 0, 1)
          : DEFAULT_WATERMARK_CONFIG.glassHighlight,
      imageUrl: typeof rawWm.imageUrl === 'string' && !rawWm.imageUrl.startsWith('blob:') ? rawWm.imageUrl : undefined,
      imageName: typeof rawWm.imageName === 'string' ? rawWm.imageName : undefined,
      imageScale:
        typeof rawWm.imageScale === 'number' && Number.isFinite(rawWm.imageScale)
          ? clamp(rawWm.imageScale, 0.4, 2)
          : 1,
      imageFit: rawWm.imageFit === 'cover' ? 'cover' : 'contain',
      clipMask: typeof rawWm.clipMask === 'boolean' ? rawWm.clipMask : false,
    },
    activePresetId:
      typeof obj.activePresetId === 'string' &&
      validPresets.some((p) => p.id === obj.activePresetId)
        ? obj.activePresetId
        : null,
    customPresets: validPresets,
  };
}

export function savePersistedGlassState(state: LiquidGlassState): void {
  if (typeof window === 'undefined') return;
  try {
    const safeState: LiquidGlassState = {
      ...state,
      watermark: {
        ...state.watermark,
        imageUrl: undefined,
      },
    };
    window.localStorage.setItem(GLASS_STORAGE_KEY, JSON.stringify(safeState));
  } catch {
    // Ignore storage quota issues on restricted mobile private modes
  }
}

export function loadPersistedGlassState(): LiquidGlassState {
  if (typeof window === 'undefined') return createDefaultLiquidGlassState();
  try {
    const raw = window.localStorage.getItem(GLASS_STORAGE_KEY);
    if (!raw) return createDefaultLiquidGlassState();
    return normalizeLiquidGlassState(JSON.parse(raw));
  } catch {
    return createDefaultLiquidGlassState();
  }
}

export function clearPersistedGlassState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GLASS_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function saveCustomGlassPreset(
  state: LiquidGlassState,
  presetName: string,
): LiquidGlassState {
  const cleanName = presetName.trim().slice(0, 60) || `Custom ${state.selectedMaterialId}`;
  const now = new Date().toISOString();
  const id = `glass_preset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const newPreset: LiquidGlassPreset = {
    id,
    name: cleanName,
    materialId: state.selectedMaterialId,
    params: { ...state.materialParams },
    interfaceMode: state.interfaceMode,
    createdAt: now,
    updatedAt: now,
  };
  return {
    ...state,
    activePresetId: id,
    customPresets: [newPreset, ...state.customPresets],
  };
}

export function renameCustomGlassPreset(
  state: LiquidGlassState,
  presetId: string,
  nextName: string,
): LiquidGlassState {
  const cleanName = nextName.trim().slice(0, 60);
  if (!cleanName) return state;
  const now = new Date().toISOString();
  return {
    ...state,
    customPresets: state.customPresets.map((p) =>
      p.id === presetId ? { ...p, name: cleanName, updatedAt: now } : p,
    ),
  };
}

export function duplicateCustomGlassPreset(
  state: LiquidGlassState,
  presetId: string,
): LiquidGlassState {
  const src = state.customPresets.find((p) => p.id === presetId);
  if (!src) return state;
  const now = new Date().toISOString();
  const copyId = `glass_preset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const copy: LiquidGlassPreset = {
    ...src,
    id: copyId,
    name: `${src.name} (Copy)`.slice(0, 60),
    params: { ...src.params },
    createdAt: now,
    updatedAt: now,
  };
  return {
    ...state,
    activePresetId: copyId,
    customPresets: [copy, ...state.customPresets],
  };
}

export function deleteCustomGlassPreset(
  state: LiquidGlassState,
  presetId: string,
): LiquidGlassState {
  return {
    ...state,
    activePresetId: state.activePresetId === presetId ? null : state.activePresetId,
    customPresets: state.customPresets.filter((p) => p.id !== presetId),
  };
}

export function applyCustomGlassPreset(
  state: LiquidGlassState,
  presetId: string,
): LiquidGlassState {
  const found = state.customPresets.find((p) => p.id === presetId);
  if (!found) return state;
  return {
    ...state,
    interfaceMode: found.interfaceMode,
    selectedMaterialId: found.materialId,
    materialParams: { ...found.params },
    activePresetId: found.id,
  };
}

export interface ExportedGlassPresetPayload {
  schema: 'btv_liquid_glass_preset_v1';
  version: 1;
  exportedAt: string;
  preset: {
    name: string;
    materialId: GlassMaterialId;
    interfaceMode: InterfaceMode;
    params: GlassMaterialParams;
  };
}

export function exportGlassPresetJson(
  preset: Pick<LiquidGlassPreset, 'name' | 'materialId' | 'interfaceMode' | 'params'>,
): string {
  const payload: ExportedGlassPresetPayload = {
    schema: 'btv_liquid_glass_preset_v1',
    version: 1,
    exportedAt: new Date().toISOString(),
    preset: {
      name: preset.name,
      materialId: preset.materialId,
      interfaceMode: preset.interfaceMode,
      params: { ...preset.params },
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function importGlassPresetJson(
  state: LiquidGlassState,
  rawJson: string,
): { ok: true; state: LiquidGlassState; presetName: string } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Preset file is not valid JSON.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Preset JSON must be an object.' };
  }
  const obj = parsed as Partial<ExportedGlassPresetPayload>;
  if (obj.schema !== 'btv_liquid_glass_preset_v1' || !obj.preset) {
    return {
      ok: false,
      error: 'Unsupported preset schema. Expected btv_liquid_glass_preset_v1.',
    };
  }
  const validMaterialIds = new Set<GlassMaterialId>(
    GLASS_MATERIAL_CATALOG.map((m) => m.id),
  );
  const materialId: GlassMaterialId = validMaterialIds.has(obj.preset.materialId)
    ? obj.preset.materialId
    : 'crystal';
  const interfaceMode: InterfaceMode =
    obj.preset.interfaceMode === 'completely_transparent'
      ? 'completely_transparent'
      : 'liquid_glass';
  const normalizedParams = normalizeGlassMaterialParams(obj.preset.params, materialId);
  const name =
    typeof obj.preset.name === 'string' && obj.preset.name.trim()
      ? obj.preset.name.trim().slice(0, 60)
      : `Imported ${getGlassMaterialDefinition(materialId).name}`;

  const now = new Date().toISOString();
  const id = `glass_preset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const imported: LiquidGlassPreset = {
    id,
    name,
    materialId,
    interfaceMode,
    params: normalizedParams,
    createdAt: now,
    updatedAt: now,
  };

  return {
    ok: true,
    presetName: name,
    state: {
      ...state,
      interfaceMode,
      selectedMaterialId: materialId,
      materialParams: normalizedParams,
      activePresetId: id,
      customPresets: [imported, ...state.customPresets],
    },
  };
}

export function restoreDefaultGlassState(
  preserveCustomPresets = true,
  existingPresets: LiquidGlassPreset[] = [],
): LiquidGlassState {
  const fresh = createDefaultLiquidGlassState();
  return {
    ...fresh,
    customPresets: preserveCustomPresets ? existingPresets : [],
  };
}
