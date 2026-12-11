import React, { useState } from 'react';
import { Image as ImageIcon, Sparkles, Type, Upload } from 'lucide-react';
import { convertImageFileToPng } from '../generators/homescreenMedia';
import { LiquidGlassState, WatermarkAnchor, WatermarkMode } from '../lib/liquidGlassTypes';

interface WatermarkStudioPanelProps {
  glassState: LiquidGlassState;
  customSplashText: string;
  onChangeGlassState: (updater: (prev: LiquidGlassState) => LiquidGlassState) => void;
  onChangeSplashText: (text: string) => void;
  onBakeTitleToPack: (logoPngBytes?: Uint8Array, logoName?: string) => Promise<void>;
}

export const WatermarkStudioPanel: React.FC<WatermarkStudioPanelProps> = ({
  glassState,
  customSplashText,
  onChangeGlassState,
  onChangeSplashText,
  onBakeTitleToPack,
}) => {
  const { watermark } = glassState;
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [baking, setBaking] = useState(false);

  const setWatermarkMode = (mode: WatermarkMode) => {
    onChangeGlassState((prev) => ({
      ...prev,
      watermark: { ...prev.watermark, enabled: true, mode },
    }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const pngBytes = await convertImageFileToPng(file);
      const url = URL.createObjectURL(new Blob([new Uint8Array(pngBytes)], { type: 'image/png' }));
      onChangeGlassState((prev) => ({
        ...prev,
        watermark: {
          ...prev.watermark,
          enabled: true,
          mode: 'image',
          imageUrl: url,
          imageName: file.name,
        },
      }));
      await onBakeTitleToPack(pngBytes, file.name);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : `Could not decode "${file.name}".`);
    } finally {
      e.target.value = '';
    }
  };

  const handleBakeTextLogo = async () => {
    setBaking(true);
    try {
      await onBakeTitleToPack(undefined, `${watermark.text.trim() || 'BTV'}_title.png`);
    } finally {
      setBaking(false);
    }
  };

  return (
    <div className="btv-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold uppercase tracking-wide text-white">
            LOGO AND WATERMARK CUSTOMIZATION
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Configure custom text, a real WebGL-refracting Liquid Glass Text Watermark, or upload an imported PNG/WebP logo baked into <span className="font-mono text-[#A78BFA]">textures/ui/title.png</span>.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-white">
          <input
            type="checkbox"
            checked={watermark.enabled}
            onChange={(e) =>
              onChangeGlassState((prev) => ({
                ...prev,
                watermark: { ...prev.watermark, enabled: e.target.checked },
              }))
            }
            className="h-4 w-4 accent-[#A78BFA]"
          />
          <span>Show Watermark / Logo</span>
        </label>
      </div>

      {/* Mode Selector */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {(
          [
            { id: 'liquid_glass_text', label: 'Liquid Glass Text', Icon: Sparkles },
            { id: 'text', label: 'Custom Text', Icon: Type },
            { id: 'image', label: 'Import Image Logo', Icon: ImageIcon },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = watermark.mode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setWatermarkMode(id)}
              aria-pressed={active}
              className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#A78BFA] bg-[#161322] text-white'
                  : 'border-white/10 bg-[#050508] text-slate-300 hover:border-white/25'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Text / Liquid Glass Text Controls */}
      {watermark.mode !== 'image' ? (
        <div className="space-y-3 border-t border-white/10 pt-3">
          <label className="block text-xs text-slate-300">
            <span className="font-medium">Watermark / Title Text</span>
            <input
              type="text"
              maxLength={64}
              value={watermark.text}
              onChange={(e) =>
                onChangeGlassState((prev) => ({
                  ...prev,
                  watermark: { ...prev.watermark, text: e.target.value },
                }))
              }
              placeholder="BETTER THEN VANILLA"
              className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[#A78BFA]/25 bg-[#050508] px-3 text-xs font-semibold text-white focus:border-[#A78BFA] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-slate-300">
              <span>Font Family</span>
              <select
                value={watermark.fontFamily}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    watermark: {
                      ...prev.watermark,
                      fontFamily: e.target.value as typeof prev.watermark.fontFamily,
                    },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050508] px-3 text-xs text-white"
              >
                <option value="display">Space Grotesk Display</option>
                <option value="system">Clean Sans</option>
                <option value="mono">Monospace</option>
                <option value="serif">Classical Serif</option>
              </select>
            </label>

            <label className="block text-xs text-slate-300">
              <span>Font Weight</span>
              <select
                value={watermark.fontWeight}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    watermark: {
                      ...prev.watermark,
                      fontWeight: Number(e.target.value) as 600 | 700 | 800,
                    },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050508] px-3 text-xs text-white"
              >
                <option value={600}>SemiBold (600)</option>
                <option value={700}>Bold (700)</option>
                <option value={800}>ExtraBold (800)</option>
              </select>
            </label>

            <label className="block rounded-xl border border-white/10 bg-[#050508] p-2.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Font Size</span>
                <span className="font-mono tabular-nums text-[#A78BFA]">{watermark.fontSizePx}px</span>
              </div>
              <input
                type="range"
                min={14}
                max={42}
                step={1}
                value={watermark.fontSizePx}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    watermark: { ...prev.watermark, fontSizePx: Number(e.target.value) },
                  }))
                }
                className="mt-1.5 w-full cursor-pointer"
              />
            </label>

            <label className="block rounded-xl border border-white/10 bg-[#050508] p-2.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Letter Spacing</span>
                <span className="font-mono tabular-nums text-[#A78BFA]">{watermark.letterSpacingPx.toFixed(1)}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={0.2}
                value={watermark.letterSpacingPx}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    watermark: { ...prev.watermark, letterSpacingPx: Number(e.target.value) },
                  }))
                }
                className="mt-1.5 w-full cursor-pointer"
              />
            </label>
          </div>

          {watermark.mode === 'liquid_glass_text' ? (
            <label className="block rounded-xl border border-[#22D3EE]/35 bg-[#050508] p-3 text-xs text-slate-300">
              <div className="flex justify-between">
                <span className="font-semibold text-[#22D3EE]">WebGL Glass Refraction Highlight</span>
                <span className="font-mono tabular-nums text-[#22D3EE]">
                  {Math.round(watermark.glassHighlight * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={watermark.glassHighlight}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    watermark: { ...prev.watermark, glassHighlight: Number(e.target.value) },
                  }))
                }
                className="mt-2 w-full cursor-pointer"
              />
            </label>
          ) : (
            <label className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-xs text-slate-300">
              <span>Text Color</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={watermark.color}
                  onChange={(e) =>
                    onChangeGlassState((prev) => ({
                      ...prev,
                      watermark: { ...prev.watermark, color: e.target.value },
                    }))
                  }
                  className="h-6 w-8 cursor-pointer bg-transparent"
                />
                <span className="font-mono text-[11px]">{watermark.color}</span>
              </div>
            </label>
          )}
        </div>
      ) : (
        /* Image Logo Upload & Framing */
        <div className="space-y-3 border-t border-white/10 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#A78BFA] px-4 py-2 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF]">
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>
                {watermark.imageName ? `Logo: ${watermark.imageName}` : 'Upload Logo (PNG / WebP / JPG)'}
              </span>
              <input
                type="file"
                accept="image/*,.png,.jpg,.jpeg,.webp"
                onChange={handleLogoUpload}
                className="sr-only"
              />
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={watermark.clipMask}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    watermark: { ...prev.watermark, clipMask: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#A78BFA]"
              />
              <span>Rounded Clip Mask</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block rounded-xl border border-white/10 bg-[#050508] p-2.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Logo Scale</span>
                <span className="font-mono tabular-nums text-[#A78BFA]">
                  {Math.round(watermark.imageScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.8}
                step={0.05}
                value={watermark.imageScale}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    watermark: { ...prev.watermark, imageScale: Number(e.target.value) },
                  }))
                }
                className="mt-1.5 w-full cursor-pointer"
              />
            </label>

            <label className="block text-xs text-slate-300">
              <span>Crop / Fit Mode</span>
              <select
                value={watermark.imageFit}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    watermark: { ...prev.watermark, imageFit: e.target.value as 'contain' | 'cover' },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050508] px-3 text-xs text-white"
              >
                <option value="contain">Preserve Aspect (Transparent Fit)</option>
                <option value="cover">Fill Cropped Badge</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {uploadError && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-2.5 text-xs text-rose-200">
          {uploadError}
        </div>
      )}

      {/* Independent Placement & Opacity Controls */}
      <div className="space-y-3 border-t border-white/10 pt-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs text-slate-300">
            <span>Watermark Anchor</span>
            <select
              value={watermark.anchor}
              onChange={(e) =>
                onChangeGlassState((prev) => ({
                  ...prev,
                  watermark: { ...prev.watermark, anchor: e.target.value as WatermarkAnchor },
                }))
              }
              className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050508] px-3 text-xs text-white"
            >
              <option value="top_center">Top Center</option>
              <option value="top_left">Top Left</option>
              <option value="top_right">Top Right</option>
              <option value="center">Above Menu Stack</option>
            </select>
          </label>

          <label className="block rounded-xl border border-white/10 bg-[#050508] p-2.5 text-xs text-slate-300">
            <div className="flex justify-between">
              <span>Opacity</span>
              <span className="font-mono tabular-nums text-[#A78BFA]">
                {Math.round(watermark.opacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.15}
              max={1}
              step={0.05}
              value={watermark.opacity}
              onChange={(e) =>
                onChangeGlassState((prev) => ({
                  ...prev,
                  watermark: { ...prev.watermark, opacity: Number(e.target.value) },
                }))
              }
              className="mt-1.5 w-full cursor-pointer"
            />
          </label>

          <label className="block rounded-xl border border-white/10 bg-[#050508] p-2.5 text-xs text-slate-300">
            <div className="flex justify-between">
              <span>Offset X</span>
              <span className="font-mono tabular-nums text-[#A78BFA]">{watermark.offsetX}px</span>
            </div>
            <input
              type="range"
              min={-80}
              max={80}
              step={2}
              value={watermark.offsetX}
              onChange={(e) =>
                onChangeGlassState((prev) => ({
                  ...prev,
                  watermark: { ...prev.watermark, offsetX: Number(e.target.value) },
                }))
              }
              className="mt-1.5 w-full cursor-pointer"
            />
          </label>

          <label className="block rounded-xl border border-white/10 bg-[#050508] p-2.5 text-xs text-slate-300">
            <div className="flex justify-between">
              <span>Offset Y</span>
              <span className="font-mono tabular-nums text-[#A78BFA]">{watermark.offsetY}px</span>
            </div>
            <input
              type="range"
              min={-24}
              max={64}
              step={2}
              value={watermark.offsetY}
              onChange={(e) =>
                onChangeGlassState((prev) => ({
                  ...prev,
                  watermark: { ...prev.watermark, offsetY: Number(e.target.value) },
                }))
              }
              className="mt-1.5 w-full cursor-pointer"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-slate-300">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={watermark.shadow}
              onChange={(e) =>
                onChangeGlassState((prev) => ({
                  ...prev,
                  watermark: { ...prev.watermark, shadow: e.target.checked },
                }))
              }
              className="h-4 w-4 accent-[#A78BFA]"
            />
            <span>Contrast Shadow</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={watermark.glow}
              onChange={(e) =>
                onChangeGlassState((prev) => ({
                  ...prev,
                  watermark: { ...prev.watermark, glow: e.target.checked },
                }))
              }
              className="h-4 w-4 accent-[#A78BFA]"
            />
            <span>Ambient Optical Glow</span>
          </label>
        </div>
      </div>

      {/* Splash text + Bake title.png button */}
      <div className="space-y-3 border-t border-white/10 pt-3">
        <label className="block text-xs text-slate-300">
          <span>Menu Splash Text (Saved into splashes.json)</span>
          <input
            type="text"
            maxLength={80}
            value={customSplashText}
            onChange={(e) => onChangeSplashText(e.target.value)}
            className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white focus:border-[#A78BFA] focus:outline-none"
          />
        </label>

        <button
          type="button"
          onClick={handleBakeTextLogo}
          disabled={baking}
          className="min-h-[42px] w-full rounded-xl border border-[#A78BFA]/45 bg-[#161322] px-4 py-2 text-xs font-semibold text-white hover:border-[#A78BFA]"
        >
          {baking ? 'Rasterizing textures/ui/title.png...' : 'Bake Custom Watermark into title.png (.mcpack)'}
        </button>
      </div>
    </div>
  );
};
