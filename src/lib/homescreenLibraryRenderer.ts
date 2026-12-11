import JSZip from 'jszip';
import { encodeRgbaPng } from '../generators/bedrockTextures';
import { CustomHomescreenExtraFile } from '../generators/homescreenMedia';
import { inferSpriteGridCandidates, parsePngDimensions } from './backgroundStudioEngine';
import {
  BtvHomescreenConfigV1,
  HomescreenLibraryItem,
  UiCustomizationConfig,
  validateAndParseBtvConfig,
} from './homescreenStudioTypes';
import {
  GlassMaterialParams,
  LiquidGlassState,
  WatermarkConfig,
} from './liquidGlassTypes';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) return [30, 26, 46];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Renders a crisp 16×16 RGBA 9-slice Bedrock button texture matching
 * Mojang's textures/ui/button_borderless_*.json (`nineslice_size: 2, base_size: [16, 16]`).
 */
export function renderNineSliceButtonPng(opts: {
  fillColor: string;
  borderColor: string;
  borderThickness?: number;
  alpha?: number;
  highlightTop?: boolean;
}): Uint8Array {
  const size = 16;
  const rgba = new Uint8Array(size * size * 4);
  const [fr, fg, fb] = hexToRgb(opts.fillColor);
  const [br, bg, bb] = hexToRgb(opts.borderColor);
  const border = Math.max(1, Math.min(3, Math.round(opts.borderThickness ?? 1)));
  const fillA = Math.max(180, Math.min(255, Math.round((opts.alpha ?? 0.94) * 255)));

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const isOuter =
        x < border || y < border || x >= size - border || y >= size - border;
      if (isOuter) {
        rgba[idx] = br;
        rgba[idx + 1] = bg;
        rgba[idx + 2] = bb;
        rgba[idx + 3] = 255;
      } else if (opts.highlightTop && y === border) {
        rgba[idx] = Math.min(255, fr + 22);
        rgba[idx + 1] = Math.min(255, fg + 22);
        rgba[idx + 2] = Math.min(255, fb + 26);
        rgba[idx + 3] = fillA;
      } else {
        rgba[idx] = fr;
        rgba[idx + 1] = fg;
        rgba[idx + 2] = fb;
        rgba[idx + 3] = fillA;
      }
    }
  }

  return encodeRgbaPng(size, size, rgba);
}

export function renderLiquidGlassNineSlicePng(opts: {
  transparentOnly: boolean;
  tintColor: string;
  transparency: number;
  edgeHighlight: number;
  reflection: number;
  iridescent?: boolean;
  stateVariant: 'default' | 'hover' | 'pressed' | 'panel';
}): Uint8Array {
  const size = 32;
  const rgba = new Uint8Array(size * size * 4);
  if (opts.transparentOnly) {
    return encodeRgbaPng(size, size, rgba);
  }

  const [tr, tg, tb] = hexToRgb(opts.tintColor);
  const baseBodyOpacity =
    opts.stateVariant === 'hover'
      ? Math.min(0.62, 1 - opts.transparency * 0.72)
      : opts.stateVariant === 'pressed'
        ? Math.min(0.7, 1 - opts.transparency * 0.62)
        : opts.stateVariant === 'panel'
          ? Math.min(0.55, (1 - opts.transparency * 0.78) * 0.88)
          : Math.min(0.5, 1 - opts.transparency * 0.82);

  const clampedOpacity = Math.max(0.1, baseBodyOpacity);
  const cornerR = 4;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx = Math.max(0, cornerR - Math.min(x, size - 1 - x));
      const dy = Math.max(0, cornerR - Math.min(y, size - 1 - y));
      const cornerDist = Math.hypot(dx, dy);
      if (cornerDist > cornerR + 0.4) {
        rgba[idx + 3] = 0;
        continue;
      }

      const edgeDist = Math.min(x, y, size - 1 - x, size - 1 - y);
      const isBorder = edgeDist <= 1 || cornerDist >= cornerR - 0.65;
      const verticalFade = 1 - y / (size - 1);
      const specularTop = y <= 3 ? (3 - y) * 0.16 * opts.edgeHighlight : 0;

      let r = tr;
      let g = tg;
      let b = tb;
      if (opts.iridescent) {
        const phase = (x + y) / (size * 1.4);
        r = Math.round(r * 0.65 + (175 + 75 * Math.sin(phase * 6.2)) * 0.35);
        g = Math.round(g * 0.65 + (170 + 75 * Math.sin(phase * 6.2 + 2.1)) * 0.35);
        b = Math.round(b * 0.65 + (205 + 50 * Math.sin(phase * 6.2 + 4.2)) * 0.35);
      }

      if (isBorder) {
        const rimAlpha = Math.round(
          Math.min(
            255,
            (0.45 + opts.edgeHighlight * 0.45 + (opts.stateVariant === 'hover' ? 0.15 : 0)) * 255,
          ),
        );
        const rimLift = 0.55 + verticalFade * 0.42;
        rgba[idx] = Math.min(255, Math.round(r * (1 - rimLift) + 255 * rimLift));
        rgba[idx + 1] = Math.min(255, Math.round(g * (1 - rimLift) + 255 * rimLift));
        rgba[idx + 2] = Math.min(255, Math.round(b * (1 - rimLift) + 255 * rimLift));
        rgba[idx + 3] = rimAlpha;
      } else {
        const gloss = specularTop + opts.reflection * verticalFade * 0.24;
        rgba[idx] = Math.min(255, Math.round(r * (1 - gloss) + 255 * gloss));
        rgba[idx + 1] = Math.min(255, Math.round(g * (1 - gloss) + 255 * gloss));
        rgba[idx + 2] = Math.min(255, Math.round(b * (1 - gloss) + 255 * gloss));
        rgba[idx + 3] = Math.min(230, Math.round((clampedOpacity + specularTop * 0.35) * 255));
      }
    }
  }

  return encodeRgbaPng(size, size, rgba);
}

export function buildLiquidGlassPackExtras(
  glass: LiquidGlassState,
): CustomHomescreenExtraFile[] {
  const transparentOnly = glass.interfaceMode === 'completely_transparent';
  const iridescent =
    glass.selectedMaterialId === 'iridescent' || glass.selectedMaterialId === 'liquid_crystal';
  const metaJson = new TextEncoder().encode(
    JSON.stringify({ nineslice_size: 4, base_size: [32, 32] }, null, 2),
  );

  const mk = (variant: 'default' | 'hover' | 'pressed' | 'panel') =>
    renderLiquidGlassNineSlicePng({
      transparentOnly,
      tintColor: glass.materialParams.tintColor,
      transparency: glass.materialParams.transparency,
      edgeHighlight: glass.materialParams.edgeHighlight,
      reflection: glass.materialParams.reflection,
      iridescent,
      stateVariant: variant,
    });

  const defPng = mk('default');
  const hovPng = mk('hover');
  const prePng = mk('pressed');
  const panelPng = mk('panel');

  return [
    { path: 'textures/ui/button_borderless_light.png', data: defPng },
    { path: 'textures/ui/button_borderless_light.json', data: metaJson },
    { path: 'textures/ui/button_borderless_lighthover.png', data: hovPng },
    { path: 'textures/ui/button_borderless_lighthover.json', data: metaJson },
    { path: 'textures/ui/button_borderless_lightpressed.png', data: prePng },
    { path: 'textures/ui/button_borderless_lightpressed.json', data: metaJson },
    { path: 'textures/ui/button_borderless_dark.png', data: defPng },
    { path: 'textures/ui/button_borderless_dark.json', data: metaJson },
    { path: 'textures/ui/button_borderless_darkhover.png', data: hovPng },
    { path: 'textures/ui/button_borderless_darkhover.json', data: metaJson },
    { path: 'textures/ui/button_borderless_darkpressed.png', data: prePng },
    { path: 'textures/ui/button_borderless_darkpressed.json', data: metaJson },
    { path: 'textures/ui/disabledButtonNoBorder.png', data: panelPng },
    { path: 'textures/ui/disabledButtonNoBorder.json', data: metaJson },
    { path: 'textures/ui/mainbanners.png', data: panelPng },
    { path: 'textures/ui/mainbanners.json', data: metaJson },
    { path: 'textures/ui/BannersLight.png', data: hovPng },
    { path: 'textures/ui/BannersLight.json', data: metaJson },
    { path: 'textures/ui/dialog_background_opaque.png', data: panelPng },
    { path: 'textures/ui/dialog_background_opaque.json', data: metaJson },
  ];
}

export async function rasterizeWatermarkToTitlePng(
  watermark: WatermarkConfig,
  glassParams: GlassMaterialParams,
): Promise<Uint8Array | undefined> {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = 520;
  canvas.height = 98;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!watermark.enabled) {
    const emptyBlob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
    return emptyBlob ? new Uint8Array(await emptyBlob.arrayBuffer()) : undefined;
  }

  if (watermark.mode === 'image' && watermark.imageUrl) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Failed to decode watermark logo'));
        el.src = watermark.imageUrl!;
      });
      ctx.globalAlpha = watermark.opacity;
      const aspect = (img.naturalWidth || 260) / Math.max(1, img.naturalHeight || 49);
      const drawH = Math.min(canvas.height - 8, canvas.height * 0.86 * watermark.imageScale);
      const drawW = Math.min(canvas.width - 12, drawH * aspect);
      ctx.drawImage(
        img,
        (canvas.width - drawW) * 0.5,
        (canvas.height - drawH) * 0.5,
        drawW,
        drawH,
      );
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      return blob ? new Uint8Array(await blob.arrayBuffer()) : undefined;
    } catch {
      return undefined;
    }
  }

  const family =
    watermark.fontFamily === 'mono'
      ? 'ui-monospace, monospace'
      : watermark.fontFamily === 'serif'
        ? 'Georgia, serif'
        : watermark.fontFamily === 'system'
          ? 'system-ui, sans-serif'
          : '"Space Grotesk", system-ui, sans-serif';
  const scaledPx = Math.max(18, Math.min(54, Math.round(watermark.fontSizePx * 1.45)));
  ctx.font = `${watermark.fontWeight} ${scaledPx}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = watermark.opacity;

  if (watermark.shadow || watermark.glow) {
    ctx.shadowColor = watermark.glow ? glassParams.tintColor : 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = watermark.glow ? 14 : 6;
    ctx.shadowOffsetY = watermark.shadow ? 3 : 0;
  }

  if (watermark.mode === 'liquid_glass_text') {
    const grad = ctx.createLinearGradient(0, 14, 0, canvas.height - 14);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.45, glassParams.tintColor);
    grad.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = watermark.color;
  }

  const label = watermark.text.trim() || 'BETTER THEN VANILLA';
  ctx.fillText(label, canvas.width * 0.5, canvas.height * 0.5);

  if (watermark.mode === 'liquid_glass_text') {
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 1.25;
    ctx.strokeText(label, canvas.width * 0.5, canvas.height * 0.5);
  }

  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
  return blob ? new Uint8Array(await blob.arrayBuffer()) : undefined;
}

export function buildCustomButtonTexturesBundle(ui: UiCustomizationConfig): {
  buttonDefaultPng: Uint8Array;
  buttonHoverPng: Uint8Array;
  buttonPressedPng: Uint8Array;
  buttonDarkDefaultPng: Uint8Array;
  buttonDarkHoverPng: Uint8Array;
  buttonDarkPressedPng: Uint8Array;
  nineSliceMetaJson: string;
} {
  const border = Math.max(1, Math.min(3, Math.round(ui.buttonBorderWidthPx)));
  return {
    buttonDefaultPng: renderNineSliceButtonPng({
      fillColor: ui.buttonFillColor,
      borderColor: ui.buttonBorderColor,
      borderThickness: border,
      alpha: 0.94,
      highlightTop: true,
    }),
    buttonHoverPng: renderNineSliceButtonPng({
      fillColor: ui.buttonHoverColor,
      borderColor: '#FFFFFF',
      borderThickness: border,
      alpha: 0.98,
      highlightTop: true,
    }),
    buttonPressedPng: renderNineSliceButtonPng({
      fillColor: ui.buttonPressedColor,
      borderColor: ui.buttonBorderColor,
      borderThickness: border,
      alpha: 0.96,
      highlightTop: false,
    }),
    buttonDarkDefaultPng: renderNineSliceButtonPng({
      fillColor: ui.buttonPressedColor,
      borderColor: ui.buttonBorderColor,
      borderThickness: border,
      alpha: 0.95,
      highlightTop: false,
    }),
    buttonDarkHoverPng: renderNineSliceButtonPng({
      fillColor: ui.buttonHoverColor,
      borderColor: ui.buttonBorderColor,
      borderThickness: border,
      alpha: 0.98,
      highlightTop: true,
    }),
    buttonDarkPressedPng: renderNineSliceButtonPng({
      fillColor: ui.buttonPressedColor,
      borderColor: '#FFFFFF',
      borderThickness: border,
      alpha: 1,
      highlightTop: false,
    }),
    nineSliceMetaJson: JSON.stringify(
      {
        nineslice_size: border,
        base_size: [16, 16],
      },
      null,
      2,
    ),
  };
}

function drawSeededStars(ctx: CanvasRenderingContext2D, w: number, h: number, count: number, seed: number) {
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * (h * 0.72);
    const r = rand() > 0.85 ? 2 : 1.1;
    const alpha = 0.35 + rand() * 0.65;
    ctx.fillStyle = `rgba(235, 244, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(Math.round(x), Math.round(y), r, r);
  }
}

export async function renderProceduralLibraryArtwork(
  kind: NonNullable<HomescreenLibraryItem['builtInKind']>,
  width = 1280,
  height = 720,
): Promise<{ pngBytes: Uint8Array; previewUrl: string }> {
  if (typeof document === 'undefined') {
    const fallback = encodeRgbaPng(16, 9, new Uint8Array(16 * 9 * 4).fill(18));
    return { pngBytes: fallback, previewUrl: '' };
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D context for library preview.');
  }

  if (kind === 'nebula_horizon') {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#04040C');
    bg.addColorStop(0.55, '#130D2B');
    bg.addColorStop(1, '#061523');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    drawSeededStars(ctx, width, height, 260, 42);

    const glow1 = ctx.createRadialGradient(width * 0.35, height * 0.38, 18, width * 0.35, height * 0.38, width * 0.48);
    glow1.addColorStop(0, 'rgba(208, 139, 255, 0.55)');
    glow1.addColorStop(0.45, 'rgba(96, 165, 250, 0.25)');
    glow1.addColorStop(1, 'rgba(5, 5, 8, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, width, height);

    const glow2 = ctx.createRadialGradient(width * 0.72, height * 0.52, 10, width * 0.72, height * 0.52, width * 0.38);
    glow2.addColorStop(0, 'rgba(34, 211, 238, 0.42)');
    glow2.addColorStop(0.5, 'rgba(167, 139, 250, 0.16)');
    glow2.addColorStop(1, 'rgba(5, 5, 8, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, width, height);

    // Planetary ring horizon
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
    ctx.lineWidth = Math.max(2, width * 0.004);
    ctx.beginPath();
    ctx.ellipse(width * 0.65, height * 0.85, width * 0.52, height * 0.14, -0.14, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Distant voxel terrain silhouette
    ctx.fillStyle = '#07060D';
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += Math.round(width / 32)) {
      const peak = height * 0.84 - Math.sin(x * 0.014) * (height * 0.06) - ((x / 40) % 3) * 6;
      ctx.lineTo(x, peak);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'lantern_homestead') {
    // Inspired by user's Minecraft night jack-o'-lantern screenshot
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#04050B');
    sky.addColorStop(0.65, '#0C0F1C');
    sky.addColorStop(1, '#120C0A');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    drawSeededStars(ctx, width, height, 140, 108);

    // Timber cabin silhouette on left & fence on right
    ctx.fillStyle = '#17100C';
    ctx.fillRect(0, height * 0.22, width * 0.34, height * 0.56);
    ctx.fillStyle = '#22160F';
    ctx.fillRect(0, height * 0.72, width, height * 0.28);

    // Porch plank grid lines
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    for (let y = Math.round(height * 0.72); y < height; y += Math.round(height * 0.055)) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Warm jack-o'-lantern radial radiance
    const lx = width * 0.49;
    const ly = height * 0.62;
    const light = ctx.createRadialGradient(lx, ly, 12, lx, ly, width * 0.38);
    light.addColorStop(0, 'rgba(255, 184, 62, 0.72)');
    light.addColorStop(0.35, 'rgba(245, 118, 22, 0.28)');
    light.addColorStop(1, 'rgba(10, 8, 6, 0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, width, height);

    // Voxel Jack-o'-lantern block
    const boxSize = Math.round(height * 0.22);
    const bx = Math.round(lx - boxSize / 2);
    const by = Math.round(ly - boxSize / 2);
    ctx.fillStyle = '#8C4312';
    ctx.fillRect(bx, by, boxSize, boxSize);
    ctx.fillStyle = '#6E320B';
    ctx.fillRect(bx, by, Math.round(boxSize * 0.16), boxSize);
    // Glowing carved face
    ctx.fillStyle = '#FFC83D';
    ctx.fillRect(bx + Math.round(boxSize * 0.24), by + Math.round(boxSize * 0.28), Math.round(boxSize * 0.18), Math.round(boxSize * 0.18));
    ctx.fillRect(bx + Math.round(boxSize * 0.58), by + Math.round(boxSize * 0.28), Math.round(boxSize * 0.18), Math.round(boxSize * 0.18));
    ctx.fillRect(bx + Math.round(boxSize * 0.22), by + Math.round(boxSize * 0.62), Math.round(boxSize * 0.56), Math.round(boxSize * 0.16));
    // Fence posts
    ctx.fillStyle = '#2B1B12';
    ctx.fillRect(Math.round(width * 0.75), Math.round(height * 0.54), Math.round(width * 0.045), Math.round(height * 0.28));
    ctx.fillRect(Math.round(width * 0.85), Math.round(height * 0.54), Math.round(width * 0.045), Math.round(height * 0.28));
  } else if (kind === 'obsidian_citadel') {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#070512');
    bg.addColorStop(0.5, '#1D1136');
    bg.addColorStop(1, '#090710');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    drawSeededStars(ctx, width, height, 190, 77);

    // Crescent astral halo
    const moon = ctx.createRadialGradient(width * 0.74, height * 0.26, 8, width * 0.74, height * 0.26, height * 0.22);
    moon.addColorStop(0, 'rgba(216, 180, 254, 0.95)');
    moon.addColorStop(0.45, 'rgba(167, 139, 250, 0.35)');
    moon.addColorStop(1, 'rgba(29, 17, 54, 0)');
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, width, height);

    // Floating obsidian spires
    const spires = [
      [0.18, 0.38, 0.09, 0.42],
      [0.48, 0.26, 0.13, 0.56],
      [0.82, 0.44, 0.08, 0.36],
    ];
    for (const [cx, topY, rw, rh] of spires) {
      ctx.fillStyle = '#0D0B18';
      ctx.fillRect(Math.round(width * (cx - rw / 2)), Math.round(height * topY), Math.round(width * rw), Math.round(height * rh));
      ctx.fillStyle = 'rgba(208, 139, 255, 0.75)';
      ctx.fillRect(Math.round(width * (cx - 0.01)), Math.round(height * (topY + 0.08)), Math.round(width * 0.02), Math.round(height * 0.12));
    }
  } else {
    // aurora_fjord
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#030812');
    bg.addColorStop(0.55, '#091A2E');
    bg.addColorStop(1, '#040B16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    drawSeededStars(ctx, width, height, 170, 314);

    // Aurora ribbons
    const aur = ctx.createLinearGradient(width * 0.1, height * 0.1, width * 0.9, height * 0.5);
    aur.addColorStop(0, 'rgba(16, 185, 129, 0)');
    aur.addColorStop(0.3, 'rgba(52, 211, 153, 0.48)');
    aur.addColorStop(0.65, 'rgba(34, 211, 238, 0.44)');
    aur.addColorStop(1, 'rgba(167, 139, 250, 0)');
    ctx.fillStyle = aur;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.35);
    ctx.bezierCurveTo(width * 0.28, height * 0.14, width * 0.58, height * 0.42, width, height * 0.2);
    ctx.lineTo(width, height * 0.46);
    ctx.bezierCurveTo(width * 0.55, height * 0.58, width * 0.28, height * 0.28, 0, height * 0.5);
    ctx.closePath();
    ctx.fill();

    // Fjord mountains & water line
    ctx.fillStyle = '#07101C';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.68);
    ctx.lineTo(width * 0.22, height * 0.48);
    ctx.lineTo(width * 0.45, height * 0.64);
    ctx.lineTo(width * 0.74, height * 0.45);
    ctx.lineTo(width, height * 0.66);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    const waterReflect = ctx.createLinearGradient(0, height * 0.68, 0, height);
    waterReflect.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
    waterReflect.addColorStop(1, 'rgba(4, 11, 22, 0.96)');
    ctx.fillStyle = waterReflect;
    ctx.fillRect(0, Math.round(height * 0.68), width, Math.round(height * 0.32));
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((out) => {
      if (out) resolve(out);
      else reject(new Error('Failed to encode library artwork PNG.'));
    }, 'image/png');
  });
  const pngBytes = new Uint8Array(await blob.arrayBuffer());
  const previewUrl = URL.createObjectURL(blob);
  return { pngBytes, previewUrl };
}

export interface ImportedArchiveResult {
  staticBgPng?: Uint8Array;
  staticWidth?: number;
  staticHeight?: number;
  animatedSheetPng?: Uint8Array;
  animatedWidth?: number;
  animatedHeight?: number;
  animatedMetaJson?: string;
  titlePng?: Uint8Array;
  embeddedConfig?: BtvHomescreenConfigV1;
  summary: string;
}

export async function importHomescreenArchive(
  zipBytes: Uint8Array,
  archiveName: string,
): Promise<ImportedArchiveResult> {
  const zip = await JSZip.loadAsync(zipBytes);
  const findEntry = (suffix: string) => {
    const normalized = suffix.toLowerCase();
    return Object.values(zip.files).find(
      (f) => !f.dir && f.name.toLowerCase().endsWith(normalized),
    );
  };

  const staticEntry = findEntry('textures/ui/btv_static_bg.png');
  const animEntry = findEntry('textures/ui/btv_animated_bg.png');
  const animJsonEntry = findEntry('textures/ui/btv_animated_bg.json');
  const titleEntry = findEntry('textures/ui/title.png');
  const cfgEntry = findEntry('btv_homescreen_config.json');

  if (!staticEntry && !animEntry && !cfgEntry) {
    throw new Error(
      `"${archiveName}" is not a compatible BTV HomeScreen package (expected btv_static_bg.png, btv_animated_bg.png, or btv_homescreen_config.json).`,
    );
  }

  const staticBgPng = staticEntry ? await staticEntry.async('uint8array') : undefined;
  const animatedSheetPng = animEntry ? await animEntry.async('uint8array') : undefined;
  const animatedMetaJson = animJsonEntry ? await animJsonEntry.async('string') : undefined;
  const titlePng = titleEntry ? await titleEntry.async('uint8array') : undefined;

  let embeddedConfig: BtvHomescreenConfigV1 | undefined;
  if (cfgEntry) {
    const res = validateAndParseBtvConfig(await cfgEntry.async('string'));
    if (res.ok) embeddedConfig = res.config;
  }

  const staticDim = staticBgPng ? parsePngDimensions(staticBgPng) : null;
  const animDim = animatedSheetPng ? parsePngDimensions(animatedSheetPng) : null;
  if (animatedSheetPng && animDim) {
    inferSpriteGridCandidates(animDim.width, animDim.height, animatedMetaJson);
  }

  const foundParts: string[] = [];
  if (staticBgPng) foundParts.push(`Static PNG (${staticDim?.width ?? '?'}×${staticDim?.height ?? '?'})`);
  if (animatedSheetPng) foundParts.push(`Animated Atlas (${animDim?.width ?? '?'}×${animDim?.height ?? '?'})`);
  if (titlePng) foundParts.push('Custom Title Logo');
  if (embeddedConfig) foundParts.push('BTV Studio Config');

  return {
    staticBgPng,
    staticWidth: staticDim?.width,
    staticHeight: staticDim?.height,
    animatedSheetPng,
    animatedWidth: animDim?.width,
    animatedHeight: animDim?.height,
    animatedMetaJson,
    titlePng,
    embeddedConfig,
    summary: `Imported ${archiveName}: ${foundParts.join(' · ')}`,
  };
}
