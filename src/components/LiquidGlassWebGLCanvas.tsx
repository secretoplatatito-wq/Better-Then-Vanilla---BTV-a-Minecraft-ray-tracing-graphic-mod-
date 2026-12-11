import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AndroidQualityTier,
  GlassMaterialId,
  GlassMaterialParams,
  InterfaceMode,
  WatermarkConfig,
} from '../lib/liquidGlassTypes';
import {
  GlassPanelRect,
  LIQUID_GLASS_FRAGMENT_SHADER,
  LIQUID_GLASS_VERTEX_SHADER,
  MAX_WEBGL_GLASS_PANELS,
  computeBgFitTransform,
  computeSafeWebGLSourceSize,
  packGlassUniforms,
  resolveEffectiveAndroidQuality,
} from '../lib/liquidGlassShader';

export interface LiquidGlassWebGLCanvasProps {
  mediaKind: 'image' | 'animated_atlas' | 'video';
  imageUrl?: string;
  videoUrl?: string;
  spriteCols?: number;
  spriteRows?: number;
  spriteFrameIdx?: number;
  isPlaying: boolean;
  fitMode: 'cover' | 'contain';
  position: 'center' | 'top' | 'bottom';
  materialId: GlassMaterialId;
  params: GlassMaterialParams;
  interfaceMode: InterfaceMode;
  panels: GlassPanelRect[];
  watermark: WatermarkConfig;
  watermarkRect?: { x: number; y: number; w: number; h: number; fontSizePx?: number } | null;
  animatedReflections: boolean;
  backgroundMotion: boolean;
  animationSpeed: number;
  androidQuality: AndroidQualityTier;
  reducedMotion: boolean;
  beforeAfterActive: boolean;
  beforeAfterSplitPct: number;
  onWebGLStatusChange?: (status: { backend: 'webgl' | 'canvas2d'; quality: Exclude<AndroidQualityTier, 'auto'> }) => void;
}

function resolveWatermarkFontFamily(family: WatermarkConfig['fontFamily']): string {
  switch (family) {
    case 'mono':
      return 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    case 'serif':
      return 'Georgia, Cambria, "Times New Roman", Times, serif';
    case 'system':
      return 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    case 'display':
    default:
      return '"Space Grotesk", system-ui, -apple-system, sans-serif';
  }
}

export const LiquidGlassWebGLCanvas: React.FC<LiquidGlassWebGLCanvasProps> = ({
  mediaKind,
  imageUrl,
  videoUrl,
  spriteCols = 1,
  spriteRows = 1,
  spriteFrameIdx = 0,
  isPlaying,
  fitMode,
  position,
  materialId,
  params,
  interfaceMode,
  panels,
  watermark,
  watermarkRect,
  animatedReflections,
  backgroundMotion,
  animationSpeed,
  androidQuality,
  reducedMotion,
  beforeAfterActive,
  beforeAfterSplitPct,
  onWebGLStatusChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const effectiveQuality = useMemo(() => {
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
    return resolveEffectiveAndroidQuality(
      androidQuality,
      nav?.deviceMemory,
      nav?.hardwareConcurrency,
    );
  }, [androidQuality]);

  const latestPropsRef = useRef({
    mediaKind,
    spriteCols,
    spriteRows,
    spriteFrameIdx,
    isPlaying,
    fitMode,
    position,
    materialId,
    params,
    interfaceMode,
    panels,
    watermark,
    watermarkRect,
    animatedReflections,
    backgroundMotion,
    animationSpeed,
    effectiveQuality,
    reducedMotion,
    beforeAfterActive,
    beforeAfterSplitPct,
  });

  latestPropsRef.current = {
    mediaKind,
    spriteCols,
    spriteRows,
    spriteFrameIdx,
    isPlaying,
    fitMode,
    position,
    materialId,
    params,
    interfaceMode,
    panels,
    watermark,
    watermarkRect,
    animatedReflections,
    backgroundMotion,
    animationSpeed,
    effectiveQuality,
    reducedMotion,
    beforeAfterActive,
    beforeAfterSplitPct,
  };

  const bgDirtyRef = useRef(true);
  const wmDirtyRef = useRef(true);
  const scheduleDrawRef = useRef<() => void>(() => {});
  const statusCbRef = useRef(onWebGLStatusChange);
  statusCbRef.current = onWebGLStatusChange;

  useEffect(() => {
    bgDirtyRef.current = true;
    imageRef.current = null;
    if (mediaKind !== 'video' && imageUrl) {
      let active = true;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!active) return;
        imageRef.current = img;
        bgDirtyRef.current = true;
        scheduleDrawRef.current();
      };
      img.src = imageUrl;
      return () => {
        active = false;
      };
    }
    scheduleDrawRef.current();
  }, [mediaKind, imageUrl]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || mediaKind !== 'video' || !videoUrl) return;
    if (isPlaying) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [mediaKind, videoUrl, isPlaying]);

  useEffect(() => {
    wmDirtyRef.current = true;
  }, [
    watermark.enabled,
    watermark.mode,
    watermark.text,
    watermark.fontFamily,
    watermark.fontSizePx,
    watermark.fontWeight,
    watermark.letterSpacingPx,
    watermarkRect?.w,
    watermarkRect?.h,
    watermarkRect?.fontSizePx,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: effectiveQuality === 'low' ? 'low-power' : 'high-performance',
      preserveDrawingBuffer: false,
    });

    if (!gl) {
      setWebglFailed(true);
      statusCbRef.current?.({ backend: 'canvas2d', quality: effectiveQuality });
      return;
    }

    setWebglFailed(false);
    statusCbRef.current?.({ backend: 'webgl', quality: effectiveQuality });

    const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbgInfo
      ? String(gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const isSoftwareRenderer = /swiftshader|llvmpipe|software|angle.*swiftshader/i.test(rendererStr);

    const compileShader = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compileShader(gl.VERTEX_SHADER, LIQUID_GLASS_VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, LIQUID_GLASS_FRAGMENT_SHADER);
    if (!vs || !fs) {
      setWebglFailed(true);
      statusCbRef.current?.({ backend: 'canvas2d', quality: effectiveQuality });
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setWebglFailed(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      setWebglFailed(true);
      return;
    }

    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const createTexture = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([10, 8, 22, 255]),
      );
      return t;
    };

    const bgTex = createTexture();
    const wmTex = createTexture();

    const maxGlTexSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096);
    const resizeScratch = document.createElement('canvas');
    const wmScratch = document.createElement('canvas');

    const locs = {
      uBgTex: gl.getUniformLocation(program, 'uBgTex'),
      uWatermarkTex: gl.getUniformLocation(program, 'uWatermarkTex'),
      uResolution: gl.getUniformLocation(program, 'uResolution'),
      uBgFitScale: gl.getUniformLocation(program, 'uBgFitScale'),
      uBgFitOffset: gl.getUniformLocation(program, 'uBgFitOffset'),
      uSrcSubOffset: gl.getUniformLocation(program, 'uSrcSubOffset'),
      uSrcSubScale: gl.getUniformLocation(program, 'uSrcSubScale'),
      uTime: gl.getUniformLocation(program, 'uTime'),
      uPanelCount: gl.getUniformLocation(program, 'uPanelCount'),
      uPanelBounds: gl.getUniformLocation(program, 'uPanelBounds[0]'),
      uPanelMeta: gl.getUniformLocation(program, 'uPanelMeta[0]'),
      uTintColor: gl.getUniformLocation(program, 'uTintColor'),
      uTransparency: gl.getUniformLocation(program, 'uTransparency'),
      uRefraction: gl.getUniformLocation(program, 'uRefraction'),
      uChromatic: gl.getUniformLocation(program, 'uChromatic'),
      uThickness: gl.getUniformLocation(program, 'uThickness'),
      uReflection: gl.getUniformLocation(program, 'uReflection'),
      uEdgeHighlight: gl.getUniformLocation(program, 'uEdgeHighlight'),
      uBlur: gl.getUniformLocation(program, 'uBlur'),
      uDistortion: gl.getUniformLocation(program, 'uDistortion'),
      uGloss: gl.getUniformLocation(program, 'uGloss'),
      uAnimIntensity: gl.getUniformLocation(program, 'uAnimIntensity'),
      uIridescence: gl.getUniformLocation(program, 'uIridescence'),
      uRippleFreq: gl.getUniformLocation(program, 'uRippleFreq'),
      uBlurSamples: gl.getUniformLocation(program, 'uBlurSamples'),
      uAnimatedReflections: gl.getUniformLocation(program, 'uAnimatedReflections'),
      uBackgroundMotion: gl.getUniformLocation(program, 'uBackgroundMotion'),
      uSplitX: gl.getUniformLocation(program, 'uSplitX'),
      uBeforeAfterActive: gl.getUniformLocation(program, 'uBeforeAfterActive'),
      uWatermarkGlassActive: gl.getUniformLocation(program, 'uWatermarkGlassActive'),
      uWatermarkRect: gl.getUniformLocation(program, 'uWatermarkRect'),
      uWatermarkHighlight: gl.getUniformLocation(program, 'uWatermarkHighlight'),
    };

    gl.uniform1i(locs.uBgTex, 0);
    gl.uniform1i(locs.uWatermarkTex, 1);

    let uploadedW = 1280;
    let uploadedH = 720;
    let rafId = 0;
    const startMs = performance.now();

    const uploadWatermarkTexture = (
      wm: WatermarkConfig,
      rectW: number,
      rectH: number,
      fontSizePx: number,
    ) => {
      const w = Math.max(64, Math.min(1024, Math.round(rectW * 2)));
      const h = Math.max(24, Math.min(320, Math.round(rectH * 2)));
      wmScratch.width = w;
      wmScratch.height = h;
      const ctx = wmScratch.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      ctx.font = `${wm.fontWeight} ${Math.round(fontSizePx * 2)}px ${resolveWatermarkFontFamily(wm.fontFamily)}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      const label = (wm.text.trim() || 'BETTER THEN VANILLA').toUpperCase();
      const clampedSpacing = Math.min(wm.letterSpacingPx, 1.8);
      if (clampedSpacing > 0.2) {
        const chars = Array.from(label);
        const spacing = clampedSpacing * 2;
        const widths = chars.map((c) => ctx.measureText(c).width);
        const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
        let cursor = (w - total) * 0.5;
        for (let i = 0; i < chars.length; i++) {
          ctx.fillText(chars[i], cursor + widths[i] * 0.5, h * 0.5);
          cursor += widths[i] + spacing;
        }
      } else {
        ctx.fillText(label, w * 0.5, h * 0.5);
      }

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, wmTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wmScratch);
      wmDirtyRef.current = false;
    };

    const renderFrame = (nowMs: number) => {
      const cur = latestPropsRef.current;
      const dprCap = cur.effectiveQuality === 'low' ? 1 : cur.effectiveQuality === 'balanced' ? 1.5 : 2;
      const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(120, Math.round(rect.width || 640));
      const cssH = Math.max(120, Math.round(rect.height || 360));
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);

      // Update background texture
      if (cur.mediaKind === 'video' && videoRef.current && videoRef.current.readyState >= 2) {
        const v = videoRef.current;
        uploadedW = v.videoWidth || 1280;
        uploadedH = v.videoHeight || 720;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, bgTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
      } else if (bgDirtyRef.current && imageRef.current) {
        const img = imageRef.current;
        const safe = computeSafeWebGLSourceSize(
          img.naturalWidth || 1280,
          img.naturalHeight || 720,
          cur.effectiveQuality,
          maxGlTexSize,
        );
        uploadedW = safe.width;
        uploadedH = safe.height;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, bgTex);
        if (safe.scaled) {
          resizeScratch.width = safe.width;
          resizeScratch.height = safe.height;
          const rctx = resizeScratch.getContext('2d');
          if (rctx) {
            rctx.drawImage(img, 0, 0, safe.width, safe.height);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, resizeScratch);
          }
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        }
        bgDirtyRef.current = false;
      }

      // Watermark mask upload when Liquid Glass Text Watermark mode is active (single-stage only, not Compare overlay)
      const useGlassWm =
        cur.interfaceMode === 'liquid_glass' &&
        !cur.beforeAfterActive &&
        cur.watermark.enabled &&
        cur.watermark.mode === 'liquid_glass_text' &&
        Boolean(cur.watermarkRect && cur.watermarkRect.w > 10 && cur.watermarkRect.h > 8);

      if (useGlassWm && wmDirtyRef.current && cur.watermarkRect) {
        uploadWatermarkTexture(
          cur.watermark,
          cur.watermarkRect.w,
          cur.watermarkRect.h,
          cur.watermarkRect.fontSizePx ?? cur.watermark.fontSizePx,
        );
      }

      const cols = cur.mediaKind === 'animated_atlas' ? Math.max(1, cur.spriteCols) : 1;
      const rows = cur.mediaKind === 'animated_atlas' ? Math.max(1, cur.spriteRows) : 1;
      const col = cur.spriteFrameIdx % cols;
      const row = Math.floor(cur.spriteFrameIdx / cols) % rows;

      const srcW = uploadedW / cols;
      const srcH = uploadedH / rows;
      const fit = computeBgFitTransform(cssW, cssH, srcW, srcH, cur.fitMode, cur.position);

      const packed = packGlassUniforms({
        materialId: cur.materialId,
        params: cur.params,
        interfaceMode: cur.interfaceMode,
        panels: cur.panels,
        quality: cur.effectiveQuality,
        reducedMotion: cur.reducedMotion,
      });

      const scaledPanelBounds = new Float32Array(MAX_WEBGL_GLASS_PANELS * 4);
      const scaledPanelMeta = new Float32Array(MAX_WEBGL_GLASS_PANELS * 4);
      for (let i = 0; i < packed.panelCount; i++) {
        scaledPanelBounds[i * 4] = packed.panelBounds[i * 4] * dpr;
        scaledPanelBounds[i * 4 + 1] = packed.panelBounds[i * 4 + 1] * dpr;
        scaledPanelBounds[i * 4 + 2] = packed.panelBounds[i * 4 + 2] * dpr;
        scaledPanelBounds[i * 4 + 3] = packed.panelBounds[i * 4 + 3] * dpr;
        scaledPanelMeta[i * 4] = packed.panelMeta[i * 4] * dpr;
        scaledPanelMeta[i * 4 + 1] = packed.panelMeta[i * 4 + 1];
        scaledPanelMeta[i * 4 + 2] = packed.panelMeta[i * 4 + 2];
        scaledPanelMeta[i * 4 + 3] = packed.panelMeta[i * 4 + 3];
      }

      const elapsedSec = ((nowMs - startMs) / 1000) * (cur.reducedMotion ? 0 : cur.animationSpeed);

      gl.uniform2f(locs.uResolution, canvas.width, canvas.height);
      gl.uniform2f(locs.uBgFitScale, fit.uvScale[0], fit.uvScale[1]);
      gl.uniform2f(locs.uBgFitOffset, fit.uvOffset[0], fit.uvOffset[1]);
      gl.uniform2f(locs.uSrcSubOffset, col / cols, row / rows);
      gl.uniform2f(locs.uSrcSubScale, 1 / cols, 1 / rows);
      gl.uniform1f(locs.uTime, elapsedSec);

      gl.uniform1i(locs.uPanelCount, packed.panelCount);
      gl.uniform4fv(locs.uPanelBounds, scaledPanelBounds);
      gl.uniform4fv(locs.uPanelMeta, scaledPanelMeta);

      gl.uniform3f(locs.uTintColor, packed.tintRgb[0], packed.tintRgb[1], packed.tintRgb[2]);
      gl.uniform1f(locs.uTransparency, packed.transparency);
      gl.uniform1f(locs.uRefraction, packed.refraction);
      gl.uniform1f(locs.uChromatic, packed.chromaticAberration);
      gl.uniform1f(locs.uThickness, packed.thickness);
      gl.uniform1f(locs.uReflection, packed.reflection);
      gl.uniform1f(locs.uEdgeHighlight, packed.edgeHighlight);
      gl.uniform1f(locs.uBlur, packed.blur);
      gl.uniform1f(locs.uDistortion, packed.distortion);
      gl.uniform1f(locs.uGloss, packed.gloss);
      gl.uniform1f(locs.uAnimIntensity, packed.animationIntensity);
      gl.uniform1f(locs.uIridescence, packed.iridescenceStrength);
      gl.uniform1f(locs.uRippleFreq, packed.rippleFrequency);
      gl.uniform1i(locs.uBlurSamples, packed.blurSamples);
      gl.uniform1f(locs.uAnimatedReflections, cur.animatedReflections && !cur.reducedMotion ? 1.0 : 0.0);
      gl.uniform1f(locs.uBackgroundMotion, cur.backgroundMotion && !cur.reducedMotion ? 1.0 : 0.0);
      gl.uniform1f(locs.uBeforeAfterActive, cur.beforeAfterActive ? 1.0 : 0.0);
      gl.uniform1f(locs.uSplitX, cur.beforeAfterSplitPct / 100);

      gl.uniform1f(locs.uWatermarkGlassActive, useGlassWm ? 1.0 : 0.0);
      if (useGlassWm && cur.watermarkRect) {
        gl.uniform4f(
          locs.uWatermarkRect,
          cur.watermarkRect.x * dpr,
          cur.watermarkRect.y * dpr,
          cur.watermarkRect.w * dpr,
          cur.watermarkRect.h * dpr,
        );
      } else {
        gl.uniform4f(locs.uWatermarkRect, 0, 0, 0, 0);
      }
      gl.uniform1f(locs.uWatermarkHighlight, cur.watermark.glassHighlight);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const needsContinuous =
        !cur.reducedMotion &&
        ((cur.mediaKind === 'video' && cur.isPlaying) ||
          cur.params.animationIntensity > 0.02 ||
          cur.animatedReflections ||
          cur.backgroundMotion);

      if (needsContinuous) {
        const minIntervalMs = isSoftwareRenderer
          ? 120
          : cur.effectiveQuality === 'low'
            ? 50
            : 16;
        if (minIntervalMs > 20) {
          timerId = window.setTimeout(() => {
            rafId = window.requestAnimationFrame(renderFrame);
          }, minIntervalMs);
        } else {
          rafId = window.requestAnimationFrame(renderFrame);
        }
      }
    };

    let timerId = 0;
    const scheduleDraw = () => {
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(renderFrame);
    };
    scheduleDrawRef.current = scheduleDraw;
    scheduleDraw();

    return () => {
      scheduleDrawRef.current = () => {};
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(rafId);
      gl.deleteTexture(bgTex);
      gl.deleteTexture(wmTex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [effectiveQuality]);

  useEffect(() => {
    scheduleDrawRef.current();
  });

  const col = spriteFrameIdx % Math.max(1, spriteCols);
  const row = Math.floor(spriteFrameIdx / Math.max(1, spriteCols));
  const objectFitClass = fitMode === 'cover' ? 'object-cover' : 'object-contain';
  const objectPosClass =
    position === 'top' ? 'object-top' : position === 'bottom' ? 'object-bottom' : 'object-center';

  return (
    <>
      {mediaKind === 'video' && videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          autoPlay={isPlaying}
          loop
          muted
          playsInline
          crossOrigin="anonymous"
          className={webglFailed ? `h-full w-full ${objectFitClass} ${objectPosClass}` : 'sr-only'}
        />
      )}

      {webglFailed ? (
        <div className="absolute inset-0">
          {mediaKind === 'animated_atlas' && imageUrl ? (
            <div
              className="h-full w-full bg-no-repeat"
              style={{
                backgroundImage: `url("${imageUrl}")`,
                backgroundSize: `${Math.max(1, spriteCols) * 100}% ${Math.max(1, spriteRows) * 100}%`,
                backgroundPosition: `${spriteCols > 1 ? (col / (spriteCols - 1)) * 100 : 0}% ${spriteRows > 1 ? (row / (spriteRows - 1)) * 100 : 0}%`,
              }}
            />
          ) : mediaKind !== 'video' && imageUrl ? (
            <img
              src={imageUrl}
              alt="Minecraft background fallback preview"
              referrerPolicy="no-referrer"
              className={`h-full w-full ${objectFitClass} ${objectPosClass}`}
            />
          ) : null}
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          aria-label="Real-time WebGL Liquid Glass surface preview"
          className="absolute inset-0 h-full w-full block"
        />
      )}
    </>
  );
};
