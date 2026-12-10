import React, { useEffect, useRef } from 'react';
import { BtvSettingsState } from '../lib/btvConfig';

export type TimeOfDay = 'dawn' | 'noon' | 'sunset' | 'night';

interface AtmospherePreviewCanvasProps {
  settings: BtvSettingsState;
  timeOfDay: TimeOfDay;
  isRaining: boolean;
  splitCompare: boolean;
  splitPercent: number;
  onSplitChange: (val: number) => void;
}

const SKY_PALETTES: Record<TimeOfDay, { top: string; horizon: string; sun: string; sunY: number; sunColor: string }> = {
  dawn: {
    top: '#1E3354',
    horizon: '#E89B72',
    sun: '#FFD59E',
    sunY: 0.48,
    sunColor: 'rgba(255, 198, 130, 0.92)',
  },
  noon: {
    top: '#2466B0',
    horizon: '#99CBEF',
    sun: '#FFF8E7',
    sunY: 0.16,
    sunColor: 'rgba(255, 250, 224, 0.95)',
  },
  sunset: {
    top: '#1B223C',
    horizon: '#D86C4A',
    sun: '#FF9A52',
    sunY: 0.52,
    sunColor: 'rgba(255, 146, 78, 0.92)',
  },
  night: {
    top: '#070C17',
    horizon: '#17253B',
    sun: '#DCE8FF',
    sunY: 0.24,
    sunColor: 'rgba(205, 224, 255, 0.78)',
  },
};

export const AtmospherePreviewCanvas: React.FC<AtmospherePreviewCanvasProps> = ({
  settings,
  timeOfDay,
  isRaining,
  splitCompare,
  splitPercent,
  onSplitChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ settings, timeOfDay, isRaining, splitCompare, splitPercent });
  stateRef.current = { settings, timeOfDay, isRaining, splitCompare, splitPercent };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    let phase = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const drawScene = (width: number, height: number, shadersOn: boolean, tPhase: number) => {
      const { settings: s, timeOfDay: tod, isRaining: rain } = stateRef.current;
      const pal = SKY_PALETTES[tod];

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.65);
      if (shadersOn) {
        skyGrad.addColorStop(0, rain ? '#24303E' : pal.top);
        skyGrad.addColorStop(1, rain ? '#5E6E7E' : pal.horizon);
      } else {
        skyGrad.addColorStop(0, tod === 'night' ? '#05070D' : '#6AA4FF');
        skyGrad.addColorStop(1, tod === 'night' ? '#0C1220' : '#B9D6FF');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Sun / Moon disc & volumetric glow
      const sunX = width * 0.72;
      const sunY = height * pal.sunY;
      if (shadersOn && !rain) {
        const glowRadius = s.bloom ? width * 0.28 : width * 0.14;
        const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, glowRadius);
        glow.addColorStop(0, pal.sunColor);
        glow.addColorStop(0.25, tod === 'night' ? 'rgba(180,210,255,0.2)' : 'rgba(255, 200, 130, 0.35)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.fillStyle = pal.sun;
      ctx.beginPath();
      if (shadersOn) {
        ctx.arc(sunX, sunY, tod === 'night' ? 14 : 20, 0, Math.PI * 2);
      } else {
        ctx.rect(sunX - 16, sunY - 16, 32, 32);
      }
      ctx.fill();

      // Clouds (volumetric layered vs vanilla flat)
      const coverage = Number(s.cloudCoverage ?? 0.45);
      const wind = Number(s.cloudWindSpeed ?? 1.0);
      const density = Number(s.cloudDensity ?? 1.0);
      const cloudCount = Math.round(4 + coverage * 10);
      for (let i = 0; i < cloudCount; i++) {
        const baseX = ((i * 155 + tPhase * 18 * wind) % (width + 220)) - 110;
        const baseY = height * (0.12 + (i % 3) * 0.065);
        const w = 90 + (i % 4) * 32;
        const h = shadersOn && s.volumetricClouds ? 24 + (i % 3) * 9 : 10;

        if (shadersOn) {
          const alpha = Math.min(0.88, (0.28 + density * 0.35) * (s.volumetricClouds ? 1 : 0.6));
          ctx.fillStyle = rain
            ? `rgba(110, 124, 140, ${alpha})`
            : tod === 'sunset' || tod === 'dawn'
              ? `rgba(255, 206, 174, ${alpha})`
              : tod === 'night'
                ? `rgba(74, 92, 122, ${alpha * 0.7})`
                : `rgba(248, 250, 255, ${alpha})`;
          ctx.fillRect(baseX, baseY, w, h);
          if (s.volumetricClouds) {
            ctx.fillStyle = `rgba(15, 23, 42, ${alpha * 0.28})`;
            ctx.fillRect(baseX + 6, baseY + h * 0.65, w - 12, h * 0.35);
          }
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.65)';
          ctx.fillRect(baseX, baseY, w * 0.85, 10);
        }
      }

      // God rays shafts
      if (shadersOn && s.godRays && !rain && tod !== 'night') {
        ctx.save();
        for (let r = 0; r < 5; r++) {
          const rayGrad = ctx.createLinearGradient(sunX, sunY, sunX - 280 + r * 115, height * 0.72);
          rayGrad.addColorStop(0, 'rgba(255, 224, 168, 0.16)');
          rayGrad.addColorStop(1, 'rgba(255, 224, 168, 0.0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(sunX, sunY);
          ctx.lineTo(sunX - 310 + r * 115, height * 0.74);
          ctx.lineTo(sunX - 240 + r * 115, height * 0.74);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Distant voxel mountain silhouettes
      const drawRidge = (yBase: number, amp: number, color: string, stepPx: number) => {
        ctx.fillStyle = color;
        for (let x = 0; x < width; x += stepPx) {
          const n = Math.sin(x * 0.011 + yBase) * amp + Math.cos(x * 0.029) * (amp * 0.45);
          const blockY = Math.round((yBase - Math.abs(n)) / 8) * 8;
          ctx.fillRect(x, blockY, stepPx + 1, height - blockY);
        }
      };

      const farMountainCol = shadersOn
        ? rain
          ? '#435365'
          : tod === 'night'
            ? '#131D2E'
            : tod === 'dawn' || tod === 'sunset'
              ? '#5C4A5E'
              : '#4E6B8C'
        : '#4B5D73';
      drawRidge(height * 0.56, 56, farMountainCol, 16);

      // Aerial perspective / distance haze layer
      if (shadersOn && s.aerialPerspective) {
        const hazeGrad = ctx.createLinearGradient(0, height * 0.4, 0, height * 0.65);
        hazeGrad.addColorStop(0, 'rgba(180, 210, 238, 0.0)');
        hazeGrad.addColorStop(1, tod === 'night' ? 'rgba(24, 38, 58, 0.42)' : 'rgba(205, 222, 240, 0.36)');
        ctx.fillStyle = hazeGrad;
        ctx.fillRect(0, height * 0.4, width, height * 0.25);
      }

      // Midground voxel hills + trees
      const midCol = shadersOn
        ? tod === 'night'
          ? '#12201C'
          : s.giEnabled
            ? '#2F5238'
            : '#253D2C'
        : '#355E3B';
      drawRidge(height * 0.64, 34, midCol, 12);

      // Voxel blocks on left bank
      const groundY = Math.round((height * 0.66) / 16) * 16;
      const grassTop = shadersOn ? (rain ? '#335A39' : '#4C7E46') : '#558B47';
      const dirtCol = shadersOn && rain ? '#493426' : '#6A4C38';
      for (let x = 0; x < width * 0.56; x += 24) {
        const terrace = x < width * 0.28 ? 0 : 16;
        ctx.fillStyle = grassTop;
        ctx.fillRect(x, groundY + terrace, 24, 8);
        ctx.fillStyle = dirtCol;
        ctx.fillRect(x, groundY + terrace + 8, 24, height);
        if (shadersOn && s.ambientOcclusion) {
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.fillRect(x, groundY + terrace + 8, 24, 3);
        }
      }

      // Stylized voxel tree with shadow
      const treeX = Math.round(width * 0.16);
      const treeY = groundY - 64;
      ctx.fillStyle = '#533828';
      ctx.fillRect(treeX, treeY + 24, 16, 40);
      ctx.fillStyle = shadersOn ? '#3A6B35' : '#437A3E';
      ctx.fillRect(treeX - 18, treeY, 52, 32);
      if (shadersOn && Number(s.shadowQuality ?? 1024) >= 1024) {
        ctx.fillStyle = 'rgba(8, 14, 24, 0.34)';
        ctx.fillRect(treeX - 42, groundY, 64, 8);
      }

      // River water on right side with SSR reflection & waves
      const waterY = groundY + 16;
      const waterGrad = ctx.createLinearGradient(0, waterY, 0, height);
      if (shadersOn) {
        waterGrad.addColorStop(0, tod === 'night' ? '#13243A' : '#265E7B');
        waterGrad.addColorStop(1, tod === 'night' ? '#0A1422' : '#13354A');
      } else {
        waterGrad.addColorStop(0, '#2C69B3');
        waterGrad.addColorStop(1, '#1E4C85');
      }
      ctx.fillStyle = waterGrad;
      ctx.fillRect(width * 0.42, waterY, width * 0.58, height - waterY);

      if (shadersOn && Number(s.ssrQuality ?? 1) > 0) {
        const reflSteps = Math.min(18, Number(s.ssrQuality ?? 1) * 5);
        for (let i = 0; i < reflSteps; i++) {
          const ry = waterY + 6 + i * 7;
          const waveOffset = s.waterWaves ? Math.sin(tPhase * 2.2 + i * 0.8 + i * 2.399) * 14 : 0;
          const rw = Math.max(12, 84 - i * 4);
          ctx.fillStyle = tod === 'night'
            ? 'rgba(205, 224, 255, 0.18)'
            : tod === 'sunset' || tod === 'dawn'
              ? 'rgba(255, 175, 110, 0.34)'
              : 'rgba(255, 250, 220, 0.28)';
          ctx.fillRect(sunX - rw * 0.5 + waveOffset, ry, rw, 3);
        }
      }

      // Volumetric Valley Fog
      if (shadersOn && s.volumetricFog) {
        const clampedDensity = Math.min(2.6, Math.max(0.1, Number(s.fogDensity ?? 1.0)));
        const fogStrength = Math.min(0.84, clampedDensity * (rain ? 0.42 : 0.28));
        const fogGrad = ctx.createLinearGradient(0, groundY - 40, 0, height);
        const fogRgb = tod === 'night' ? '18, 28, 46' : rain ? '115, 132, 148' : '202, 222, 240';
        fogGrad.addColorStop(0, `rgba(${fogRgb}, 0.0)`);
        fogGrad.addColorStop(0.5, `rgba(${fogRgb}, ${fogStrength})`);
        fogGrad.addColorStop(1, `rgba(${fogRgb}, ${fogStrength * 0.25})`);
        ctx.fillStyle = fogGrad;
        ctx.fillRect(0, groundY - 40, width, height - (groundY - 40));
      }

      // Rain streaks & wet specular sheen
      if (rain) {
        ctx.strokeStyle = 'rgba(210, 228, 248, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 42; i++) {
          const rx = ((i * 37 + tPhase * 120) % width);
          const ry = ((i * 53 + tPhase * 320) % height);
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 4, ry + 14);
        }
        ctx.stroke();
      }

      // Vignette
      if (shadersOn && s.vignette) {
        const vig = ctx.createRadialGradient(width / 2, height / 2, width * 0.28, width / 2, height / 2, width * 0.72);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(4,8,14,0.42)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
      }
    };

    const renderFrame = (now: number) => {
      if (now - lastDraw >= 45) {
        lastDraw = now;
        if (!reducedMotion) phase += 0.025;
        const w = canvas.width;
        const h = canvas.height;
        const { settings: s, splitCompare: split, splitPercent: pct } = stateRef.current;
        const shadersActive = Boolean(s.shadersEnabled);

        ctx.clearRect(0, 0, w, h);

        if (split && shadersActive) {
          const dividerX = Math.round((w * pct) / 100);
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, dividerX, h);
          ctx.clip();
          drawScene(w, h, false, phase);
          ctx.restore();

          ctx.save();
          ctx.beginPath();
          ctx.rect(dividerX, 0, w - dividerX, h);
          ctx.clip();
          drawScene(w, h, true, phase);
          ctx.restore();

          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(dividerX - 1, 0, 2, h);
        } else {
          drawScene(w, h, shadersActive, phase);
        }
      }
      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-[#070B10]">
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={960}
          height={440}
          data-testid="atmosphere-canvas"
          aria-label="Interactive atmospheric shader preview"
          className="block h-[260px] w-full object-cover sm:h-[340px]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 py-3 text-xs text-slate-200">
          <span>
            {splitCompare && settings.shadersEnabled
              ? `Left: Vanilla Textures · Right: BTV RT + ${Number(settings.renderScale ?? 75)}% Upscale`
              : settings.shadersEnabled
                ? `BTV Shaders Active · ${Number(settings.renderScale ?? 75)}% Render Scale + CAS`
                : 'Vanilla Bypass Active (Shaders OFF)'}
          </span>
          <span className="font-mono tabular-nums text-slate-300">
            {Number(settings.renderScale ?? 75) > 1000 ? 'OVERDRIVE 2x · ' : ''}
            Fog {settings.volumetricFog ? `${settings.volumetricFogQuality} steps` : 'OFF'} · Shadows {settings.shadowQuality}px
          </span>
        </div>
      </div>
      {splitCompare && settings.shadersEnabled && (
        <div className="border-t border-white/10 bg-[#0F1722] px-4 py-2.5">
          <label className="flex items-center gap-3 text-xs text-slate-300">
            <span className="whitespace-nowrap">Compare Split</span>
            <input
              type="range"
              min={10}
              max={90}
              value={splitPercent}
              onChange={(e) => onSplitChange(Number(e.target.value))}
              aria-label="Vanilla vs BTV shader split position"
              className="w-full cursor-pointer"
            />
            <span className="w-10 text-right font-mono tabular-nums">{splitPercent}%</span>
          </label>
        </div>
      )}
    </div>
  );
};
