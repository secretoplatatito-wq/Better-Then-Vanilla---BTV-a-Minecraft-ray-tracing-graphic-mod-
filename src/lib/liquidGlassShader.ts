import {
  AndroidQualityTier,
  GlassMaterialId,
  GlassMaterialParams,
  InterfaceMode,
} from './liquidGlassTypes';

export const MAX_WEBGL_GLASS_PANELS = 12;

export interface GlassPanelRect {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  hovered?: boolean;
  primary?: boolean;
}

export interface PackedGlassUniforms {
  blurSamples: number;
  maxTextureDim: number;
  iridescenceStrength: number;
  rippleFrequency: number;
  tintRgb: [number, number, number];
  transparency: number;
  refraction: number;
  chromaticAberration: number;
  thickness: number;
  reflection: number;
  edgeHighlight: number;
  blur: number;
  distortion: number;
  gloss: number;
  animationIntensity: number;
  panelCount: number;
  panelBounds: Float32Array;
  panelMeta: Float32Array;
}

export function hexToNormalizedRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) return [0.88, 0.95, 1.0];
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

export function resolveEffectiveAndroidQuality(
  tier: AndroidQualityTier,
  deviceMemoryGb?: number,
  hardwareConcurrency?: number,
): Exclude<AndroidQualityTier, 'auto'> {
  if (tier !== 'auto') return tier;
  if ((deviceMemoryGb !== undefined && deviceMemoryGb <= 3) || (hardwareConcurrency !== undefined && hardwareConcurrency <= 4)) {
    return 'low';
  }
  if (deviceMemoryGb !== undefined && deviceMemoryGb >= 8 && (hardwareConcurrency ?? 8) >= 8) {
    return 'high';
  }
  return 'balanced';
}

export function computeSafeWebGLSourceSize(
  srcWidth: number,
  srcHeight: number,
  tier: Exclude<AndroidQualityTier, 'auto'>,
  glMaxTextureSize = 4096,
): { width: number; height: number; scaled: boolean } {
  const tierCap = tier === 'low' ? 960 : tier === 'balanced' ? 1440 : 2048;
  const maxDim = Math.max(256, Math.min(tierCap, glMaxTextureSize));
  const w = Math.max(16, Math.round(srcWidth));
  const h = Math.max(16, Math.round(srcHeight));
  const largest = Math.max(w, h);
  if (largest <= maxDim) {
    return { width: w, height: h, scaled: false };
  }
  const scale = maxDim / largest;
  return {
    width: Math.max(16, Math.round(w * scale)),
    height: Math.max(16, Math.round(h * scale)),
    scaled: true,
  };
}

export function computeBgFitTransform(
  canvasW: number,
  canvasH: number,
  srcW: number,
  srcH: number,
  fitMode: 'cover' | 'contain',
  position: 'center' | 'top' | 'bottom',
): { uvScale: [number, number]; uvOffset: [number, number] } {
  const safeCw = Math.max(1, canvasW);
  const safeCh = Math.max(1, canvasH);
  const safeSw = Math.max(1, srcW);
  const safeSh = Math.max(1, srcH);

  const canvasAspect = safeCw / safeCh;
  const srcAspect = safeSw / safeSh;

  let sx = 1;
  let sy = 1;

  if (fitMode === 'cover') {
    if (canvasAspect > srcAspect) {
      sy = srcAspect / canvasAspect;
    } else {
      sx = canvasAspect / srcAspect;
    }
  } else {
    if (canvasAspect > srcAspect) {
      sx = canvasAspect / srcAspect;
    } else {
      sy = srcAspect / canvasAspect;
    }
  }

  const ox = (1 - sx) * 0.5;
  const oy =
    position === 'top'
      ? 0
      : position === 'bottom'
        ? 1 - sy
        : (1 - sy) * 0.5;

  return { uvScale: [sx, sy], uvOffset: [ox, oy] };
}

export function packGlassUniforms(opts: {
  materialId: GlassMaterialId;
  params: GlassMaterialParams;
  interfaceMode: InterfaceMode;
  panels: GlassPanelRect[];
  quality: Exclude<AndroidQualityTier, 'auto'>;
  reducedMotion: boolean;
}): PackedGlassUniforms {
  const { materialId, params, interfaceMode, panels, quality, reducedMotion } = opts;

  const blurSamples = quality === 'low' ? 0 : quality === 'balanced' ? 4 : 8;
  const maxTextureDim = quality === 'low' ? 960 : quality === 'balanced' ? 1440 : 2048;

  const iridescenceStrength =
    materialId === 'iridescent' ? 1.0 : materialId === 'liquid_crystal' ? 0.65 : 0.0;
  const rippleFrequency =
    materialId === 'water' ? 9.5 : materialId === 'liquid_crystal' ? 13.0 : 5.5;

  const activePanels =
    interfaceMode === 'liquid_glass' ? panels.slice(0, MAX_WEBGL_GLASS_PANELS) : [];

  const panelBounds = new Float32Array(MAX_WEBGL_GLASS_PANELS * 4);
  const panelMeta = new Float32Array(MAX_WEBGL_GLASS_PANELS * 4);

  for (let i = 0; i < activePanels.length; i++) {
    const p = activePanels[i];
    const cx = p.x + p.w * 0.5;
    const cy = p.y + p.h * 0.5;
    const hw = Math.max(4, p.w * 0.5);
    const hh = Math.max(4, p.h * 0.5);
    panelBounds[i * 4] = cx;
    panelBounds[i * 4 + 1] = cy;
    panelBounds[i * 4 + 2] = hw;
    panelBounds[i * 4 + 3] = hh;

    panelMeta[i * 4] = Math.max(2, Math.min(Math.min(hw, hh), p.radius));
    panelMeta[i * 4 + 1] = p.hovered ? 1.0 : 0.0;
    panelMeta[i * 4 + 2] = p.primary ? 1.0 : 0.0;
    panelMeta[i * 4 + 3] = 1.0;
  }

  return {
    blurSamples,
    maxTextureDim,
    iridescenceStrength,
    rippleFrequency,
    tintRgb: hexToNormalizedRgb(params.tintColor),
    transparency: params.transparency,
    refraction: params.refraction,
    chromaticAberration: params.chromaticAberration,
    thickness: params.thickness,
    reflection: params.reflection,
    edgeHighlight: params.edgeHighlight,
    blur: params.blur,
    distortion: reducedMotion ? params.distortion * 0.35 : params.distortion,
    gloss: params.gloss,
    animationIntensity: reducedMotion ? 0 : params.animationIntensity,
    panelCount: activePanels.length,
    panelBounds,
    panelMeta,
  };
}

export const LIQUID_GLASS_VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const LIQUID_GLASS_FRAGMENT_SHADER = `
precision mediump float;

varying vec2 vUv;

uniform sampler2D uBgTex;
uniform sampler2D uWatermarkTex;
uniform vec2 uResolution;
uniform vec2 uBgFitScale;
uniform vec2 uBgFitOffset;
uniform vec2 uSrcSubOffset;
uniform vec2 uSrcSubScale;
uniform float uTime;

uniform int uPanelCount;
uniform vec4 uPanelBounds[12];
uniform vec4 uPanelMeta[12];

uniform vec3 uTintColor;
uniform float uTransparency;
uniform float uRefraction;
uniform float uChromatic;
uniform float uThickness;
uniform float uReflection;
uniform float uEdgeHighlight;
uniform float uBlur;
uniform float uDistortion;
uniform float uGloss;
uniform float uAnimIntensity;
uniform float uIridescence;
uniform float uRippleFreq;
uniform int uBlurSamples;
uniform float uAnimatedReflections;
uniform float uBackgroundMotion;
uniform float uSplitX;
uniform float uBeforeAfterActive;

uniform float uWatermarkGlassActive;
uniform vec4 uWatermarkRect;
uniform float uWatermarkHighlight;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

vec2 roundedBoxNormal(vec2 p, vec2 b, float r) {
  float eps = 1.5;
  float dx = sdRoundedBox(p + vec2(eps, 0.0), b, r) - sdRoundedBox(p - vec2(eps, 0.0), b, r);
  float dy = sdRoundedBox(p + vec2(0.0, eps), b, r) - sdRoundedBox(p - vec2(0.0, eps), b, r);
  vec2 g = vec2(dx, dy);
  float len = length(g);
  return len > 0.0001 ? g / len : vec2(0.0, -1.0);
}

vec3 sampleBackground(vec2 screenUv) {
  vec2 fitted = screenUv * uBgFitScale + uBgFitOffset;
  if (uBackgroundMotion > 0.5 && uAnimIntensity > 0.01) {
    fitted += vec2(sin(uTime * 0.45), cos(uTime * 0.35)) * 0.004 * uAnimIntensity;
  }
  if (fitted.x < 0.0 || fitted.x > 1.0 || fitted.y < 0.0 || fitted.y > 1.0) {
    return vec3(0.02, 0.02, 0.035);
  }
  vec2 atlasUv = uSrcSubOffset + fitted * uSrcSubScale;
  return texture2D(uBgTex, clamp(atlasUv, 0.001, 0.999)).rgb;
}

vec3 sampleBlurredChannel(vec2 baseUv, float blurRadius) {
  vec3 acc = sampleBackground(baseUv);
  if (uBlurSamples <= 0 || blurRadius < 0.0004) {
    return acc;
  }
  float weight = 1.0;
  vec2 offsets[8];
  offsets[0] = vec2(-0.707, -0.707);
  offsets[1] = vec2(0.707, -0.707);
  offsets[2] = vec2(-0.707, 0.707);
  offsets[3] = vec2(0.707, 0.707);
  offsets[4] = vec2(1.0, 0.0);
  offsets[5] = vec2(-1.0, 0.0);
  offsets[6] = vec2(0.0, 1.0);
  offsets[7] = vec2(0.0, -1.0);

  for (int i = 0; i < 8; i++) {
    if (i >= uBlurSamples) break;
    acc += sampleBackground(baseUv + offsets[i] * blurRadius);
    weight += 1.0;
  }
  return acc / weight;
}

void main() {
  vec2 screenUv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 pixel = screenUv * uResolution;

  vec3 baseBg = sampleBackground(screenUv);

  // Before/After mode: left of uSplitX stays crisp unrefracted baseline
  if (uBeforeAfterActive > 0.5 && screenUv.x < uSplitX) {
    gl_FragColor = vec4(baseBg, 1.0);
    return;
  }

  float minD = 9999.0;
  vec2 bestNormal = vec2(0.0, -1.0);
  float bestHovered = 0.0;
  float bestPrimary = 0.0;
  vec2 bestLocalUv = vec2(0.5);

  for (int i = 0; i < 12; i++) {
    if (i >= uPanelCount) break;
    vec4 b = uPanelBounds[i];
    vec4 m = uPanelMeta[i];
    if (m.w < 0.5) continue;
    vec2 p = pixel - b.xy;
    float d = sdRoundedBox(p, b.zw, m.x);
    if (d < minD) {
      minD = d;
      bestNormal = roundedBoxNormal(p, b.zw, m.x);
      bestHovered = m.y;
      bestPrimary = m.z;
      bestLocalUv = (p / max(b.zw * 2.0, vec2(1.0))) + 0.5;
    }
  }

  vec3 outColor = baseBg;

  if (uPanelCount > 0 && minD < 2.5) {
    float inside = 1.0 - smoothstep(-0.75, 1.0, minD);
    float thickPx = 4.0 + uThickness * 20.0;
    float bevel = smoothstep(-thickPx, 0.0, minD);

    // Subtle organic liquid/water wave displacement inside panel
    float phase = uTime * (1.1 + uAnimIntensity * 1.4);
    vec2 wave = vec2(
      sin(screenUv.y * uRippleFreq * 3.2 + phase + screenUv.x * 4.0),
      cos(screenUv.x * uRippleFreq * 2.8 - phase * 0.9 + screenUv.y * 5.0)
    ) * (uDistortion * 0.0085 * (0.35 + 0.65 * bevel));

    // Curved edge lens refraction
    vec2 lensNormal = mix(vec2(0.0), bestNormal, bevel);
    vec2 refractUv = screenUv - lensNormal * (uRefraction * 0.042) + wave;

    // Subtle RGB dispersion weighted strictly toward borders
    float caScale = uChromatic * (0.002 + 0.011 * bevel) * (1.0 + bestHovered * 0.35);
    vec2 caDir = bestNormal * caScale;
    float blurRadius = uBlur * 0.018;

    float rCol = sampleBlurredChannel(refractUv + caDir, blurRadius).r;
    float gCol = sampleBlurredChannel(refractUv, blurRadius).g;
    float bCol = sampleBlurredChannel(refractUv - caDir, blurRadius).b;
    vec3 refracted = vec3(rCol, gCol, bCol);

    // Glass body absorption tint
    float tintMix = clamp((1.0 - uTransparency) * 0.85, 0.03, 0.88);
    vec3 bodyColor = mix(refracted, uTintColor, tintMix);

    // Primary button slight accent depth
    if (bestPrimary > 0.5) {
      bodyColor = mix(bodyColor, max(uTintColor, vec3(0.45, 0.42, 0.72)), 0.09);
    }

    // Iridescent thin-film spectral edge shimmer
    if (uIridescence > 0.05) {
      float anglePhase = dot(bestNormal, vec2(0.75, 0.66)) * 3.1 + bestLocalUv.x * 2.6 + phase * 0.5;
      vec3 spec = 0.55 + 0.45 * cos(anglePhase + vec3(0.0, 2.094, 4.188));
      bodyColor += spec * (bevel * uIridescence * uReflection * 0.32);
    }

    // Directional glossy specular sweep + Fresnel rim reflection
    float sweepCenter = uAnimatedReflections > 0.5 ? fract(uTime * 0.14) * 1.6 - 0.3 : 0.35;
    float diag = bestLocalUv.x * 0.65 + bestLocalUv.y * 0.35;
    float glossBand = exp(-pow((diag - sweepCenter) * 4.2, 2.0)) * (0.14 + 0.22 * uGloss);
    float topFresnel = max(0.0, dot(bestNormal, normalize(vec2(-0.35, -0.93))));
    float rimGlow = pow(bevel, 1.35) * (0.28 + 0.48 * uReflection) * (0.55 + 0.45 * topFresnel);
    float borderLine = smoothstep(2.0, 0.0, abs(minD)) * (0.35 + 0.65 * uEdgeHighlight + bestHovered * 0.25);

    vec3 glassComposite = bodyColor
      + vec3(0.95, 0.98, 1.0) * (glossBand + rimGlow * 0.65 + borderLine * 0.55);

    // Slight interior micro-shadow outside border for crisp separation
    float outerHalo = smoothstep(2.6, 0.2, minD) * (1.0 - inside) * 0.24;
    outColor = mix(outColor * (1.0 - outerHalo), glassComposite, inside);
  }

  // Optional Liquid Glass Text Watermark shader mask pass
  if (uWatermarkGlassActive > 0.5 && uWatermarkRect.z > 1.0 && uWatermarkRect.w > 1.0) {
    vec2 wmUv = (pixel - uWatermarkRect.xy) / uWatermarkRect.zw;
    if (wmUv.x >= 0.0 && wmUv.x <= 1.0 && wmUv.y >= 0.0 && wmUv.y <= 1.0) {
      float aCenter = texture2D(uWatermarkTex, wmUv).a;
      if (aCenter > 0.04) {
        vec2 texStep = vec2(2.0) / max(uWatermarkRect.zw, vec2(16.0));
        float gx = texture2D(uWatermarkTex, clamp(wmUv + vec2(texStep.x, 0.0), 0.0, 1.0)).a
                 - texture2D(uWatermarkTex, clamp(wmUv - vec2(texStep.x, 0.0), 0.0, 1.0)).a;
        float gy = texture2D(uWatermarkTex, clamp(wmUv + vec2(0.0, texStep.y), 0.0, 1.0)).a
                 - texture2D(uWatermarkTex, clamp(wmUv - vec2(0.0, texStep.y), 0.0, 1.0)).a;
        vec2 wmNorm = normalize(vec2(gx, gy) + vec2(0.0001, -0.0001));
        vec2 wmRefract = screenUv - wmNorm * (0.016 * uWatermarkHighlight + uRefraction * 0.014);
        vec2 wmCa = wmNorm * (0.005 * uWatermarkHighlight);
        vec3 wmGlass = vec3(
          sampleBackground(wmRefract + wmCa).r,
          sampleBackground(wmRefract).g,
          sampleBackground(wmRefract - wmCa).b
        );
        float edgeSpec = smoothstep(0.08, 0.85, length(vec2(gx, gy))) * uWatermarkHighlight;
        float textSweep = exp(-pow((wmUv.x * 0.8 + wmUv.y * 0.2 - fract(uTime * 0.18)) * 4.5, 2.0));
        vec3 textFinal = mix(wmGlass, vec3(0.97, 0.98, 1.0), 0.36 + 0.35 * uWatermarkHighlight)
          + vec3(0.85, 0.92, 1.0) * (edgeSpec * 0.65 + textSweep * 0.28);
        outColor = mix(outColor, textFinal, aCenter);
      }
    }
  }

  gl_FragColor = vec4(outColor, 1.0);
}
`;
