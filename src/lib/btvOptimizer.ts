import { BtvSettingsState, PresetId, buildPresetSettings } from './btvConfig';

export type HardwareProfileId =
  | 'adreno_mobileglues'
  | 'mali_ltw'
  | 'gl4es_compat'
  | 'windows_rtx';

export interface HardwareProfile {
  id: HardwareProfileId;
  name: string;
  rendererString: string;
  glVersion: string;
  computeBudgetMs: number;
  recommendedPreset: PresetId;
  notes: string;
}

export const HARDWARE_PROFILES: HardwareProfile[] = [
  {
    id: 'adreno_mobileglues',
    name: 'Snapdragon Adreno · MobileGlues',
    rendererString: 'MobileGlues (Adreno 740 / GL 4.6 Wrapper)',
    glVersion: '4.6 MobileGlues 1.3',
    computeBudgetMs: 13.5,
    recommendedPreset: 'high',
    notes: 'Best mobile shader compatibility on ZalithLauncher2. Supports half-res volumetrics, TAA, and SSR.',
  },
  {
    id: 'mali_ltw',
    name: 'Dimensity / Exynos Mali · LTW',
    rendererString: 'LTW OpenGL ES 3.2 Translator (Mali-G715)',
    glVersion: '3.2 LTW',
    computeBudgetMs: 18.0,
    recommendedPreset: 'medium',
    notes: 'Runs volumetric fog and clouds smoothly at 65–75% BTV Upscaler render scale.',
  },
  {
    id: 'gl4es_compat',
    name: 'Entry Phone · GL4ES Compat',
    rendererString: 'GL4ES 1.1.5 (Legacy Mobile Wrapper)',
    glVersion: '2.1 GL4ES',
    computeBudgetMs: 28.0,
    recommendedPreset: 'potato',
    notes: 'Auto-disables heavy GI and 3D cloud raymarching to prevent shader compile failures.',
  },
  {
    id: 'windows_rtx',
    name: 'Windows PC · Native OpenGL + RTX',
    rendererString: 'NVIDIA GeForce RTX 4070/5090 OpenGL 4.6',
    glVersion: '4.6.0 NVIDIA',
    computeBudgetMs: 2.1,
    recommendedPreset: 'max',
    notes: 'Full desktop OpenGL headroom. Supports 125–150% supersampling and Windows ReShade preset.',
  },
];

export interface PerformanceEstimate {
  frameTimeMs: number;
  fps: number;
  onePercentLowFps: number;
  thermalLoadPct: number;
  thermalState: 'nominal' | 'warming' | 'throttling';
  bottleneck: string;
}

export function estimatePerformance(
  settings: BtvSettingsState,
  hardwareId: HardwareProfileId,
  thermalHeatAccumulated = 0,
): PerformanceEstimate {
  const hw = HARDWARE_PROFILES.find((h) => h.id === hardwareId) ?? HARDWARE_PROFILES[0];

  if (settings.shadersEnabled === false) {
    const baseMs = hw.computeBudgetMs * 0.25;
    const fps = Math.min(240, Math.round(1000 / baseMs));
    return {
      frameTimeMs: Number(baseMs.toFixed(1)),
      fps,
      onePercentLowFps: Math.round(fps * 0.88),
      thermalLoadPct: 18,
      thermalState: 'nominal',
      bottleneck: 'Vanilla Sodium/Iris bypass active',
    };
  }

  const renderScale = Number(settings.renderScale ?? 75) / 100;
  const scaleFactor = Math.pow(renderScale, 1.55);

  let shaderWeight = 0.42;
  let topFeature = 'Base terrain & ACES tonemap';
  let topCost = 0;

  const track = (name: string, cost: number) => {
    shaderWeight += cost;
    if (cost > topCost) {
      topCost = cost;
      topFeature = name;
    }
  };

  if (settings.volumetricFog) {
    const steps = Number(settings.volumetricFogQuality ?? 8);
    track('Volumetric Fog', 0.14 + steps * 0.015);
  }
  if (settings.volumetricClouds) {
    const cq = Number(settings.cloudQuality ?? 2);
    track('Volumetric 3D Clouds', cq === 1 ? 0.06 : 0.14 * cq);
  }
  const shadowRes = Number(settings.shadowQuality ?? 1024);
  const shadowDist = Number(settings.shadowDistance ?? 96);
  track('Shadow Map', (shadowRes / 2048) * 0.22 + (shadowDist / 160) * 0.12);

  if (settings.giEnabled) track('RSM Bounce GI', 0.28);
  if (settings.ambientOcclusion) track('Screen-Space AO', 0.1);
  if (settings.contactShadows) track('Contact Shadows', 0.12);
  if (settings.godRays) track('God Rays', 0.08);
  const ssr = Number(settings.ssrQuality ?? 1);
  if (ssr > 0) track('Water SSR', 0.08 * ssr);
  if (settings.waterWaves) shaderWeight += 0.05;
  if (settings.rainWetness) shaderWeight += 0.04;
  if (settings.parallaxOcclusion) track('LabPBR Parallax', 0.22);
  if (settings.taaEnabled) shaderWeight += 0.07;
  if (settings.depthOfField) track('Depth of Field', 0.16);
  if (settings.motionBlur) shaderWeight += 0.06;

  const thermalMultiplier = 1 + Math.max(0, thermalHeatAccumulated) * 0.35;
  const frameTimeMs = Math.max(2.2, hw.computeBudgetMs * shaderWeight * scaleFactor * thermalMultiplier);
  const fps = Math.max(1, Math.min(240, Math.round(1000 / frameTimeMs)));
  const onePercentLowFps = Math.max(1, Math.round(fps * (settings.taaEnabled ? 0.84 : 0.78)));

  const thermalLoadPct =
    hardwareId === 'windows_rtx'
      ? Math.min(100, Math.round(shaderWeight * Math.max(1, scaleFactor * 0.45) * 34))
      : Math.min(100, Math.round(shaderWeight * scaleFactor * 48 + thermalHeatAccumulated * 30));

  let thermalState: 'nominal' | 'warming' | 'throttling' = 'nominal';
  if (thermalLoadPct >= 86) thermalState = 'throttling';
  else if (thermalLoadPct >= 68) thermalState = 'warming';

  return {
    frameTimeMs: Number(frameTimeMs.toFixed(1)),
    fps,
    onePercentLowFps,
    thermalLoadPct,
    thermalState,
    bottleneck: renderScale >= 3.0 ? `Warning Overdrive (${Math.round(renderScale * 100)}% Upscale)` : topFeature,
  };
}

export interface AdaptiveStepResult {
  nextSettings: BtvSettingsState;
  changedKey: string | null;
  action: 'hold' | 'step_down' | 'step_up';
  reason: string;
}

export function stepAdaptiveQuality(
  settings: BtvSettingsState,
  currentFps: number,
  targetFps: number,
  thermalThrottling: boolean,
): AdaptiveStepResult {
  const next = { ...settings };

  if (currentFps < targetFps * 0.92 || thermalThrottling) {
    const scale = Number(next.renderScale ?? 75);
    if (scale > 55) {
      next.renderScale = scale > 150 ? Math.max(100, Math.round(scale * 0.6)) : Math.max(50, scale - 5);
      return {
        nextSettings: next,
        changedKey: 'renderScale',
        action: 'step_down',
        reason: thermalThrottling
          ? `Thermal guard lowered render scale to ${next.renderScale}%`
          : `FPS (${currentFps}) below target (${targetFps}): lowered render scale to ${next.renderScale}%`,
      };
    }

    const fogSteps = Number(next.volumetricFogQuality ?? 8);
    if (next.volumetricFog && fogSteps > 4) {
      const lowered = fogSteps >= 40 ? '20' : fogSteps >= 20 ? '12' : fogSteps >= 12 ? '8' : '4';
      next.volumetricFogQuality = lowered;
      return {
        nextSettings: next,
        changedKey: 'volumetricFogQuality',
        action: 'step_down',
        reason: `Lowered volumetric fog steps to ${lowered}`,
      };
    }

    const cloudQ = Number(next.cloudQuality ?? 2);
    if (next.volumetricClouds && cloudQ > 1) {
      const lowered = cloudQ > 4 ? '4' : String(cloudQ - 1);
      next.cloudQuality = lowered;
      if (lowered === '1') next.volumetricClouds = false;
      return {
        nextSettings: next,
        changedKey: 'cloudQuality',
        action: 'step_down',
        reason: lowered === '1' ? 'Switched clouds to planar fallback' : `Lowered cloud quality to tier ${lowered}`,
      };
    }

    const shadowRes = Number(next.shadowQuality ?? 1024);
    if (shadowRes > 512) {
      const lowered = shadowRes === 8192 ? '4096' : shadowRes === 4096 ? '2048' : shadowRes === 2048 ? '1024' : '512';
      next.shadowQuality = lowered;
      return {
        nextSettings: next,
        changedKey: 'shadowQuality',
        action: 'step_down',
        reason: `Reduced shadow resolution to ${lowered}px`,
      };
    }

    if (next.giEnabled) {
      next.giEnabled = false;
      return {
        nextSettings: next,
        changedKey: 'giEnabled',
        action: 'step_down',
        reason: 'Disabled RSM bounce GI to protect frame time',
      };
    }

    const ssr = Number(next.ssrQuality ?? 1);
    if (ssr > 0) {
      next.ssrQuality = String(ssr - 1);
      return {
        nextSettings: next,
        changedKey: 'ssrQuality',
        action: 'step_down',
        reason: ssr - 1 === 0 ? 'Switched water to sky-only reflection' : `Reduced SSR quality to tier ${ssr - 1}`,
      };
    }

    return {
      nextSettings: next,
      changedKey: null,
      action: 'hold',
      reason: 'Already at minimum adaptive floor.',
    };
  }

  if (currentFps > targetFps * 1.18 && !thermalThrottling) {
    const scale = Number(next.renderScale ?? 75);
    if (scale < 100) {
      next.renderScale = Math.min(100, scale + 5);
      return {
        nextSettings: next,
        changedKey: 'renderScale',
        action: 'step_up',
        reason: `Headroom available: raised render scale to ${next.renderScale}%`,
      };
    }
  }

  return {
    nextSettings: next,
    changedKey: null,
    action: 'hold',
    reason: `Holding steady near ${targetFps} FPS target.`,
  };
}

export function recommendPresetForHardware(
  hardwareId: HardwareProfileId,
  targetFps: number,
): { preset: PresetId; estimate: PerformanceEstimate } {
  const order: PresetId[] = ['max', 'ultra', 'high', 'medium', 'low', 'potato'];
  for (const preset of order) {
    const est = estimatePerformance(buildPresetSettings(preset), hardwareId, 0);
    if (est.onePercentLowFps >= targetFps * 0.88) {
      return { preset, estimate: est };
    }
  }
  const fallback = estimatePerformance(buildPresetSettings('potato'), hardwareId, 0);
  return { preset: 'potato', estimate: fallback };
}
