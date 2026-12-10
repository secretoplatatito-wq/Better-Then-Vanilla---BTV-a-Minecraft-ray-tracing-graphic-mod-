export type PresetId = 'potato' | 'low' | 'medium' | 'high' | 'ultra' | 'max' | 'warning';

export type SettingCategory =
  | 'master'
  | 'fog'
  | 'clouds'
  | 'light'
  | 'water'
  | 'camera'
  | 'pc';

export type PerformanceCost = 'low' | 'medium' | 'high';

export type SettingValue = boolean | number | string;

export interface SettingDefinition {
  id: string;
  label: string;
  category: SettingCategory;
  type: 'boolean' | 'range' | 'select';
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: { value: string; label: string }[];
  defaultValue: SettingValue;
  presets: Record<PresetId, SettingValue>;
  define: string;
  cost: PerformanceCost;
  description: string;
  pcOnly?: boolean;
}

export type BtvSettingsState = Record<string, SettingValue>;

export const PRESET_LABELS: Record<PresetId, { name: string; subtitle: string }> = {
  potato: { name: 'Potato', subtitle: 'Legacy GL4ES & entry phones' },
  low: { name: 'Low', subtitle: 'Budget Mali / 60 FPS target' },
  medium: { name: 'Medium', subtitle: 'Balanced mobile Zalith default' },
  high: { name: 'High', subtitle: 'Flagship Snapdragon 8 series' },
  ultra: { name: 'Ultra', subtitle: 'High-end mobile & laptops' },
  max: { name: 'Max', subtitle: 'Desktop RTX / showcase quality' },
  warning: { name: 'Warning (2x)', subtitle: 'Overdrive beyond Max · 1200% upscale' },
};

export const SETTING_DEFINITIONS: SettingDefinition[] = [
  // MASTER
  {
    id: 'shadersEnabled',
    label: 'Shaders Enabled',
    category: 'master',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: true, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'BTV_SHADERS_ENABLED',
    cost: 'low',
    description: 'One-tap master toggle for all shader passes without altering vanilla terrain textures.',
  },
  {
    id: 'renderScale',
    label: 'BTV Upscaler Render Scale',
    category: 'master',
    type: 'range',
    min: 50,
    max: 1200,
    step: 25,
    unit: '%',
    defaultValue: 75,
    presets: { potato: 55, low: 65, medium: 75, high: 85, ultra: 100, max: 125, warning: 1200 },
    define: 'BTV_RENDER_SCALE',
    cost: 'high',
    description: 'Internal render scale with TAA + CAS sharpening (125–150% PC, up to 1200% in Warning Overdrive mode).',
  },
  {
    id: 'autoOptimizer',
    label: 'BTV Auto-Optimizer',
    category: 'master',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: true, low: true, medium: true, high: true, ultra: false, max: false, warning: false },
    define: 'BTV_AUTO_OPTIMIZER',
    cost: 'low',
    description: 'Dynamically adjusts render scale and volumetric passes to hold your target FPS.',
  },
  {
    id: 'targetFps',
    label: 'Target FPS',
    category: 'master',
    type: 'select',
    options: [
      { value: '30', label: '30 FPS' },
      { value: '45', label: '45 FPS' },
      { value: '60', label: '60 FPS' },
      { value: '90', label: '90 FPS' },
      { value: '120', label: '120 FPS' },
    ],
    defaultValue: '60',
    presets: { potato: '45', low: '60', medium: '60', high: '60', ultra: '60', max: '90', warning: '120' },
    define: 'BTV_TARGET_FPS',
    cost: 'low',
    description: 'Frame-time target used by the adaptive quality governor.',
  },
  {
    id: 'thermalGuard',
    label: 'Phone Thermal Guard',
    category: 'master',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: true, low: true, medium: true, high: true, ultra: true, max: false, warning: false },
    define: 'BTV_THERMAL_GUARD',
    cost: 'low',
    description: 'Detects sustained frame-time drift from SoC throttling and steps down quality automatically.',
  },

  // FOG
  {
    id: 'volumetricFog',
    label: 'Volumetric Fog',
    category: 'fog',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'VOLUMETRIC_FOG',
    cost: 'high',
    description: 'Half-resolution ray-marched atmospheric fog with blue-noise dithering.',
  },
  {
    id: 'fogDensity',
    label: 'Fog Density',
    category: 'fog',
    type: 'range',
    min: 0.1,
    max: 5.0,
    step: 0.1,
    unit: 'x',
    defaultValue: 1.0,
    presets: { potato: 0.6, low: 0.8, medium: 1.0, high: 1.1, ultra: 1.2, max: 1.3, warning: 2.6 },
    define: 'FOG_DENSITY',
    cost: 'low',
    description: 'Controls real-life mist thickness across valleys and distant terrain (up to 2x Max in Warning mode).',
  },
  {
    id: 'fogHeightFalloff',
    label: 'Height Fog Falloff',
    category: 'fog',
    type: 'range',
    min: 0.2,
    max: 4.0,
    step: 0.1,
    defaultValue: 1.0,
    presets: { potato: 0.5, low: 0.8, medium: 1.0, high: 1.1, ultra: 1.2, max: 1.4, warning: 2.8 },
    define: 'FOG_HEIGHT_FALLOFF',
    cost: 'low',
    description: 'Keeps ground mist hugging low terrain while leaving mountain peaks crisp.',
  },
  {
    id: 'volumetricFogQuality',
    label: 'Volumetric Fog Steps',
    category: 'fog',
    type: 'select',
    options: [
      { value: '4', label: '4 steps (Fast)' },
      { value: '8', label: '8 steps (Mobile)' },
      { value: '12', label: '12 steps (High)' },
      { value: '20', label: '20 steps (Max)' },
      { value: '40', label: '40 steps (2x Warning)' },
    ],
    defaultValue: '8',
    presets: { potato: '4', low: '4', medium: '8', high: '12', ultra: '12', max: '20', warning: '40' },
    define: 'VL_FOG_STEPS',
    cost: 'high',
    description: 'Ray-march sample count per pixel before bilateral upsampling.',
  },
  {
    id: 'morningMist',
    label: 'Morning Valley Mist',
    category: 'fog',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'MORNING_MIST',
    cost: 'low',
    description: 'Boosts humid low-altitude mist during sunrise and dawn hours.',
  },
  {
    id: 'weatherFog',
    label: 'Rain & Storm Fog',
    category: 'fog',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: true, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'WEATHER_FOG',
    cost: 'low',
    description: 'Darkens and thickens distance mist dynamically during rainstorms.',
  },
  {
    id: 'aerialPerspective',
    label: 'Distance Aerial Haze',
    category: 'fog',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'AERIAL_PERSPECTIVE',
    cost: 'medium',
    description: 'Rayleigh/Mie scattering tint on distant mountains and horizon.',
  },
  {
    id: 'biomeFogTint',
    label: 'Per-Biome Fog Tint',
    category: 'fog',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: false, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'BIOME_FOG_TINT',
    cost: 'low',
    description: 'Adapts mist hue to swamps, taiga, desert, and cherry groves.',
  },

  // CLOUDS
  {
    id: 'volumetricClouds',
    label: 'Volumetric 3D Clouds',
    category: 'clouds',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: false, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'VOLUMETRIC_CLOUDS',
    cost: 'high',
    description: 'Layered 3D FBM cumulus clouds with silver-lining scattering.',
  },
  {
    id: 'cloudCoverage',
    label: 'Cloud Coverage',
    category: 'clouds',
    type: 'range',
    min: 0.1,
    max: 0.95,
    step: 0.05,
    defaultValue: 0.45,
    presets: { potato: 0.35, low: 0.4, medium: 0.45, high: 0.5, ultra: 0.55, max: 0.55, warning: 0.75 },
    define: 'CLOUD_COVERAGE',
    cost: 'low',
    description: 'Controls sky fraction filled by volumetric or planar clouds.',
  },
  {
    id: 'cloudAltitude',
    label: 'Cloud Altitude',
    category: 'clouds',
    type: 'range',
    min: 180,
    max: 840,
    step: 20,
    unit: 'm',
    defaultValue: 320,
    presets: { potato: 260, low: 280, medium: 320, high: 360, ultra: 400, max: 420, warning: 600 },
    define: 'CLOUD_ALTITUDE',
    cost: 'low',
    description: 'Base world-space altitude of the cloud deck.',
  },
  {
    id: 'cloudDensity',
    label: 'Cloud Density',
    category: 'clouds',
    type: 'range',
    min: 0.3,
    max: 4.0,
    step: 0.1,
    defaultValue: 1.0,
    presets: { potato: 0.8, low: 0.9, medium: 1.0, high: 1.1, ultra: 1.2, max: 1.3, warning: 2.6 },
    define: 'CLOUD_DENSITY',
    cost: 'low',
    description: 'Optical thickness and internal shadow depth inside clouds (2x Max in Warning mode).',
  },
  {
    id: 'cloudThickness',
    label: 'Cloud Layer Thickness',
    category: 'clouds',
    type: 'range',
    min: 40,
    max: 480,
    step: 20,
    unit: 'm',
    defaultValue: 110,
    presets: { potato: 60, low: 80, medium: 110, high: 140, ultra: 170, max: 200, warning: 400 },
    define: 'CLOUD_THICKNESS',
    cost: 'medium',
    description: 'Vertical thickness of volumetric cloud formations.',
  },
  {
    id: 'cloudWindSpeed',
    label: 'Cloud Wind Speed',
    category: 'clouds',
    type: 'range',
    min: 0,
    max: 6.0,
    step: 0.1,
    unit: 'x',
    defaultValue: 1.0,
    presets: { potato: 0.5, low: 0.8, medium: 1.0, high: 1.0, ultra: 1.2, max: 1.2, warning: 2.4 },
    define: 'CLOUD_WIND_SPEED',
    cost: 'low',
    description: 'Speed of sky drift and cloud morphing over time.',
  },
  {
    id: 'cloudQuality',
    label: 'Cloud Raymarch Quality',
    category: 'clouds',
    type: 'select',
    options: [
      { value: '1', label: 'Planar Fallback' },
      { value: '2', label: 'Half-Res 8 steps' },
      { value: '3', label: 'Half-Res 16 steps' },
      { value: '4', label: 'Full-Res 28 steps' },
      { value: '8', label: '2x Warning 56 steps' },
    ],
    defaultValue: '2',
    presets: { potato: '1', low: '1', medium: '2', high: '3', ultra: '3', max: '4', warning: '8' },
    define: 'CLOUD_QUALITY',
    cost: 'high',
    description: 'Selects planar fallback or volumetric step count with temporal reprojection.',
  },
  {
    id: 'cloudShadows',
    label: 'Cloud Ground Shadows',
    category: 'clouds',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: false, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'CLOUD_SHADOWS',
    cost: 'medium',
    description: 'Projects moving cloud silhouettes onto terrain and water.',
  },

  // LIGHTING & GI
  {
    id: 'shadowQuality',
    label: 'Shadow Map Resolution',
    category: 'light',
    type: 'select',
    options: [
      { value: '512', label: '512px (Potato)' },
      { value: '1024', label: '1024px (Mobile)' },
      { value: '2048', label: '2048px (High)' },
      { value: '4096', label: '4096px (Max)' },
      { value: '8192', label: '8192px (2x Warning)' },
    ],
    defaultValue: '1024',
    presets: { potato: '512', low: '1024', medium: '1024', high: '2048', ultra: '2048', max: '4096', warning: '8192' },
    define: 'shadowMapResolution',
    cost: 'high',
    description: 'Controls directional sun shadow crispness vs mobile VRAM bandwidth.',
  },
  {
    id: 'shadowDistance',
    label: 'Shadow Distance',
    category: 'light',
    type: 'range',
    min: 48,
    max: 512,
    step: 16,
    unit: 'm',
    defaultValue: 96,
    presets: { potato: 48, low: 64, medium: 96, high: 128, ultra: 160, max: 224, warning: 448 },
    define: 'shadowDistance',
    cost: 'high',
    description: 'Maximum block distance where real-time directional sun shadows render (up to 448m in Warning).',
  },
  {
    id: 'shadowSoftness',
    label: 'Soft PCF Shadows',
    category: 'light',
    type: 'range',
    min: 0,
    max: 4.0,
    step: 0.1,
    defaultValue: 1.0,
    presets: { potato: 0, low: 0.5, medium: 1.0, high: 1.2, ultra: 1.5, max: 1.8, warning: 3.6 },
    define: 'SHADOW_SOFTNESS',
    cost: 'medium',
    description: 'Penumbra blur radius using rotated Poisson/PCF taps.',
  },
  {
    id: 'giEnabled',
    label: 'Bounce Light (RSM GI)',
    category: 'light',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: false, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'GI_ENABLED',
    cost: 'high',
    description: 'Approximate bounce lighting from sunlit surfaces (software GI, not hardware RT).',
  },
  {
    id: 'giStrength',
    label: 'GI Bounce Strength',
    category: 'light',
    type: 'range',
    min: 0.2,
    max: 4.0,
    step: 0.1,
    defaultValue: 1.0,
    presets: { potato: 0, low: 0, medium: 0.8, high: 1.0, ultra: 1.2, max: 1.4, warning: 2.8 },
    define: 'GI_STRENGTH',
    cost: 'low',
    description: 'Intensity of indirect color bleeding onto shaded walls and caves.',
  },
  {
    id: 'ambientOcclusion',
    label: 'Screen-Space AO',
    category: 'light',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'SSAO_ENABLED',
    cost: 'medium',
    description: 'Darkens corners, foliage clusters, and block crevices.',
  },
  {
    id: 'contactShadows',
    label: 'Contact Shadows',
    category: 'light',
    type: 'boolean',
    defaultValue: false,
    presets: { potato: false, low: false, medium: false, high: true, ultra: true, max: true, warning: true },
    define: 'CONTACT_SHADOWS',
    cost: 'medium',
    description: 'Short-range screen-space ray-march for grass and thin geometry shadows.',
  },
  {
    id: 'godRays',
    label: 'Volumetric God Rays',
    category: 'light',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'GOD_RAYS',
    cost: 'medium',
    description: 'Directional sun shafts streaming through tree canopies, mountains, and clouds.',
  },
  {
    id: 'skylightStrength',
    label: 'Sky Fill Light',
    category: 'light',
    type: 'range',
    min: 0.4,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    presets: { potato: 1.0, low: 1.0, medium: 1.0, high: 1.05, ultra: 1.1, max: 1.15, warning: 2.3 },
    define: 'SKYLIGHT_STRENGTH',
    cost: 'low',
    description: 'Hemisphere sky bounce illuminating outdoor shadowed areas.',
  },

  // WATER & MATERIALS
  {
    id: 'ssrQuality',
    label: 'Water Reflections (SSR)',
    category: 'water',
    type: 'select',
    options: [
      { value: '0', label: 'Sky Only' },
      { value: '1', label: 'Fast SSR (8 steps)' },
      { value: '2', label: 'Balanced SSR (16 steps)' },
      { value: '3', label: 'Ultra SSR (32 steps)' },
      { value: '6', label: '2x Warning SSR (64 steps)' },
    ],
    defaultValue: '1',
    presets: { potato: '0', low: '1', medium: '1', high: '2', ultra: '3', max: '3', warning: '6' },
    define: 'SSR_QUALITY',
    cost: 'high',
    description: 'Screen-space reflections on water and rain puddles.',
  },
  {
    id: 'waterWaves',
    label: 'Water Waves & Refraction',
    category: 'water',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'WATER_WAVES',
    cost: 'medium',
    description: 'Golden-angle multi-directional tide waves, caustics, and shallow-to-deep water clarity.',
  },
  {
    id: 'rainWetness',
    label: 'Wet Surfaces in Rain',
    category: 'water',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: false, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'RAIN_WETNESS',
    cost: 'medium',
    description: 'Darkens porosity and adds specular puddle sheen during rain without changing textures.',
  },
  {
    id: 'parallaxOcclusion',
    label: 'Parallax Occlusion (LabPBR)',
    category: 'water',
    type: 'boolean',
    defaultValue: false,
    presets: { potato: false, low: false, medium: false, high: false, ultra: true, max: true, warning: true },
    define: 'POM_ENABLED',
    cost: 'high',
    description: 'Uses Cubeir heightmaps on ores/glowing blocks while leaving vanilla terrain untouched.',
  },

  // CAMERA & BTV UPSCALER
  {
    id: 'taaEnabled',
    label: 'Temporal Anti-Aliasing (TAA)',
    category: 'camera',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'TAA_ENABLED',
    cost: 'medium',
    description: 'Stabilizes foliage edges, volumetric noise, and BTV Upscaler sub-pixel detail.',
  },
  {
    id: 'casSharpening',
    label: 'CAS Upscaler Sharpening',
    category: 'camera',
    type: 'range',
    min: 0,
    max: 2.0,
    step: 0.05,
    defaultValue: 0.45,
    presets: { potato: 0.2, low: 0.4, medium: 0.45, high: 0.5, ultra: 0.4, max: 0.35, warning: 0.7 },
    define: 'CAS_SHARPENING',
    cost: 'low',
    description: 'Contrast Adaptive Sharpening pass paired with Render Scale (not hardware DLSS).',
  },
  {
    id: 'bloom',
    label: 'Cinematic Bloom',
    category: 'camera',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'BLOOM_ENABLED',
    cost: 'low',
    description: 'Soft atmospheric glow around sun, ores, torches, and lava.',
  },
  {
    id: 'autoExposure',
    label: 'Auto Exposure',
    category: 'camera',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'AUTO_EXPOSURE',
    cost: 'low',
    description: 'Eye adaptation when stepping out of dark caves into sunlight.',
  },
  {
    id: 'motionBlur',
    label: 'Motion Blur',
    category: 'camera',
    type: 'boolean',
    defaultValue: false,
    presets: { potato: false, low: false, medium: false, high: false, ultra: true, max: true, warning: true },
    define: 'MOTION_BLUR',
    cost: 'medium',
    description: 'Subtle camera velocity blur (disabled by default for mobile clarity).',
  },
  {
    id: 'depthOfField',
    label: 'Depth of Field',
    category: 'camera',
    type: 'boolean',
    defaultValue: false,
    presets: { potato: false, low: false, medium: false, high: false, ultra: false, max: true, warning: true },
    define: 'DOF_ENABLED',
    cost: 'high',
    description: 'Cinematic bokeh blur for screenshots on Max and Warning presets.',
  },
  {
    id: 'vignette',
    label: 'Subtle Vignette',
    category: 'camera',
    type: 'boolean',
    defaultValue: true,
    presets: { potato: false, low: true, medium: true, high: true, ultra: true, max: true, warning: true },
    define: 'VIGNETTE_ENABLED',
    cost: 'low',
    description: 'Gentle lens falloff at screen corners.',
  },
  {
    id: 'filmGrain',
    label: 'Film Grain',
    category: 'camera',
    type: 'range',
    min: 0,
    max: 0.4,
    step: 0.01,
    defaultValue: 0.03,
    presets: { potato: 0, low: 0, medium: 0.02, high: 0.03, ultra: 0.04, max: 0.05, warning: 0.1 },
    define: 'FILM_GRAIN',
    cost: 'low',
    description: 'Reduces sky gradient banding on mobile 8-bit panels.',
  },
  {
    id: 'saturation',
    label: 'Color Saturation',
    category: 'camera',
    type: 'range',
    min: 0.6,
    max: 2.2,
    step: 0.05,
    defaultValue: 1.05,
    presets: { potato: 1.0, low: 1.02, medium: 1.05, high: 1.08, ultra: 1.1, max: 1.12, warning: 1.35 },
    define: 'COLOR_SATURATION',
    cost: 'low',
    description: 'ACES post-tonemap vibrance balance.',
  },
  {
    id: 'contrast',
    label: 'Filmic Contrast',
    category: 'camera',
    type: 'range',
    min: 0.7,
    max: 2.2,
    step: 0.05,
    defaultValue: 1.05,
    presets: { potato: 1.0, low: 1.02, medium: 1.05, high: 1.08, ultra: 1.1, max: 1.12, warning: 1.35 },
    define: 'COLOR_CONTRAST',
    cost: 'low',
    description: 'Balances deep shadows and bright sky highlights.',
  },
  {
    id: 'warmth',
    label: 'White Balance Warmth',
    category: 'camera',
    type: 'range',
    min: -0.6,
    max: 0.6,
    step: 0.02,
    defaultValue: 0.04,
    presets: { potato: 0, low: 0.02, medium: 0.04, high: 0.05, ultra: 0.06, max: 0.06, warning: 0.12 },
    define: 'COLOR_WARMTH',
    cost: 'low',
    description: 'Shifts sunlight tone slightly golden or crisp cool.',
  },

  // PC ONLY
  {
    id: 'pcReshadeBridge',
    label: 'Windows ReShade & BetterRTX Guide',
    category: 'pc',
    type: 'boolean',
    defaultValue: false,
    presets: { potato: false, low: false, medium: false, high: false, ultra: false, max: true, warning: true },
    define: 'BTV_PC_RESHADE_HOOK',
    cost: 'medium',
    description: 'Exposes linear depth buffer settings for BTV_RTX_Look.ini + BetterRTX DXR notes on Windows.',
    pcOnly: true,
  },
  {
    id: 'pcDlssEnhancerPreset',
    label: 'DLSS 5 Video Post Export',
    category: 'pc',
    type: 'boolean',
    defaultValue: false,
    presets: { potato: false, low: false, medium: false, high: false, ultra: false, max: true, warning: true },
    define: 'BTV_PC_DLSS5_CLI',
    cost: 'low',
    description: 'Outputs VE_CLI.exe batch recipe for Merserk/dlss5-visual-enhancer on Windows RTX GPUs.',
    pcOnly: true,
  },
];

export function buildPresetSettings(preset: PresetId): BtvSettingsState {
  const result: BtvSettingsState = {};
  for (const def of SETTING_DEFINITIONS) {
    result[def.id] = def.presets[preset];
  }
  return result;
}

export function serializeProfile(preset: PresetId, settings: BtvSettingsState): string {
  return JSON.stringify(
    {
      schema: 'btv-profile-v1',
      preset,
      exportedAt: new Date().toISOString(),
      settings,
    },
    null,
    2,
  );
}

export function parseProfile(rawJson: string): { ok: true; preset: PresetId; settings: BtvSettingsState } | { ok: false; error: string } {
  if (!rawJson.trim()) {
    return { ok: false, error: 'Profile JSON cannot be empty.' };
  }
  try {
    const parsed = JSON.parse(rawJson) as {
      schema?: string;
      preset?: string;
      settings?: Record<string, unknown>;
    };
    if (!parsed || typeof parsed !== 'object' || !parsed.settings || typeof parsed.settings !== 'object') {
      return { ok: false, error: 'Invalid profile structure: missing "settings" object.' };
    }
    const preset: PresetId =
      parsed.preset && parsed.preset in PRESET_LABELS ? (parsed.preset as PresetId) : 'medium';
    const base = buildPresetSettings(preset);
    for (const def of SETTING_DEFINITIONS) {
      const incoming = parsed.settings[def.id];
      if (incoming === undefined) continue;
      if (def.type === 'boolean' && typeof incoming === 'boolean') {
        base[def.id] = incoming;
      } else if (def.type === 'range' && typeof incoming === 'number' && !Number.isNaN(incoming)) {
        const min = def.min ?? -Infinity;
        const max = def.max ?? Infinity;
        base[def.id] = Math.min(max, Math.max(min, incoming));
      } else if (def.type === 'select' && typeof incoming === 'string') {
        const valid = def.options?.some((o) => o.value === incoming);
        if (valid) base[def.id] = incoming;
      }
    }
    return { ok: true, preset, settings: base };
  } catch {
    return { ok: false, error: 'Malformed JSON syntax. Check commas and quotes.' };
  }
}
