import React from 'react';
import { Columns2, Layers, Sparkles, Sliders, Smartphone } from 'lucide-react';
import {
  AndroidQualityTier,
  InterfaceMode,
  LiquidGlassState,
  NavLayoutMode,
  NavPositionMode,
} from '../lib/liquidGlassTypes';

interface LiquidGlassSettingsPanelProps {
  glassState: LiquidGlassState;
  onChangeGlassState: (updater: (prev: LiquidGlassState) => LiquidGlassState) => void;
  onSyncGlassToPack: () => void;
}

export const LiquidGlassSettingsPanel: React.FC<LiquidGlassSettingsPanelProps> = ({
  glassState,
  onChangeGlassState,
  onSyncGlassToPack,
}) => {
  const { interfaceMode, transparentMode, layout, materialParams } = glassState;

  const setInterfaceMode = (mode: InterfaceMode) => {
    onChangeGlassState((prev) => ({ ...prev, interfaceMode: mode }));
  };

  return (
    <div className="space-y-4">
      <div className="btv-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold uppercase tracking-wide text-white">
              BTV LIQUID GLASS SETTINGS
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Switch between floating refracting Liquid Glass panels and Completely Transparent typography, tune layout, and optimize Android GPU load.
            </p>
          </div>
          <button
            type="button"
            onClick={onSyncGlassToPack}
            className="min-h-[38px] rounded-xl bg-[#A78BFA] px-3.5 py-1.5 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF] whitespace-nowrap shrink-0"
          >
            Sync UI to .mcpack
          </button>
        </div>

        {/* Interface Mode Switcher */}
        <div className="space-y-2 border-t border-white/10 pt-3">
          <div className="text-xs font-semibold text-white">Interface Mode</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setInterfaceMode('liquid_glass')}
              aria-pressed={interfaceMode === 'liquid_glass'}
              className={`min-h-[54px] rounded-2xl border p-3 text-left transition-colors ${
                interfaceMode === 'liquid_glass'
                  ? 'border-[#A78BFA] bg-[#161322]'
                  : 'border-white/10 bg-[#050508] hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                Mode A · Liquid Glass
              </div>
              <div className="mt-1 text-[11px] text-slate-300">
                WebGL curved bevel refraction + translucent 9-slice Bedrock UI textures.
              </div>
            </button>

            <button
              type="button"
              onClick={() => setInterfaceMode('completely_transparent')}
              aria-pressed={interfaceMode === 'completely_transparent'}
              className={`min-h-[54px] rounded-2xl border p-3 text-left transition-colors ${
                interfaceMode === 'completely_transparent'
                  ? 'border-[#22D3EE] bg-[#161322]'
                  : 'border-white/10 bg-[#050508] hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Layers className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
                Mode B · Completely Transparent
              </div>
              <div className="mt-1 text-[11px] text-slate-300">
                Zero button rectangles; ultra-minimal floating interactive text &amp; alpha=0 sprites.
              </div>
            </button>
          </div>
        </div>

        {/* Mode B: Completely Transparent Typography & Hover Controls */}
        {interfaceMode === 'completely_transparent' && (
          <div className="space-y-3 rounded-2xl border border-[#22D3EE]/35 bg-[#050508] p-4">
            <div className="text-xs font-bold text-[#22D3EE]">
              Completely Transparent Typography Controls
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs text-slate-300">
                <span>Font Style</span>
                <select
                  value={transparentMode.fontFamily}
                  onChange={(e) =>
                    onChangeGlassState((prev) => ({
                      ...prev,
                      transparentMode: {
                        ...prev.transparentMode,
                        fontFamily: e.target.value as typeof prev.transparentMode.fontFamily,
                      },
                    }))
                  }
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#0F0D15] px-2.5 text-xs text-white"
                >
                  <option value="display">Space Grotesk Display</option>
                  <option value="system">System Clean Sans</option>
                  <option value="mono">Monospace Tactical</option>
                  <option value="serif">Editorial Serif</option>
                </select>
              </label>

              <label className="block text-xs text-slate-300">
                <span>Text Alignment</span>
                <select
                  value={transparentMode.alignment}
                  onChange={(e) =>
                    onChangeGlassState((prev) => ({
                      ...prev,
                      transparentMode: {
                        ...prev.transparentMode,
                        alignment: e.target.value as 'center' | 'left',
                      },
                    }))
                  }
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#0F0D15] px-2.5 text-xs text-white"
                >
                  <option value="center">Center Floating</option>
                  <option value="left">Left Sidebar</option>
                </select>
              </label>

              <label className="block text-xs text-slate-300">
                <span>Font Size: <strong className="font-mono tabular-nums text-white">{transparentMode.fontSizePx}px</strong></span>
                <input
                  type="range"
                  min={11}
                  max={22}
                  step={1}
                  value={transparentMode.fontSizePx}
                  onChange={(e) =>
                    onChangeGlassState((prev) => ({
                      ...prev,
                      transparentMode: { ...prev.transparentMode, fontSizePx: Number(e.target.value) },
                    }))
                  }
                  className="mt-2 w-full cursor-pointer"
                />
              </label>

              <label className="block text-xs text-slate-300">
                <span>Letter Spacing: <strong className="font-mono tabular-nums text-white">{transparentMode.letterSpacingPx.toFixed(1)}px</strong></span>
                <input
                  type="range"
                  min={0}
                  max={6}
                  step={0.2}
                  value={transparentMode.letterSpacingPx}
                  onChange={(e) =>
                    onChangeGlassState((prev) => ({
                      ...prev,
                      transparentMode: { ...prev.transparentMode, letterSpacingPx: Number(e.target.value) },
                    }))
                  }
                  className="mt-2 w-full cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0F0D15] px-2.5 py-2 text-xs text-slate-300">
                <span>Label Color</span>
                <input
                  type="color"
                  value={transparentMode.textColor}
                  onChange={(e) =>
                    onChangeGlassState((prev) => ({
                      ...prev,
                      transparentMode: { ...prev.transparentMode, textColor: e.target.value },
                    }))
                  }
                  className="h-6 w-8 cursor-pointer bg-transparent"
                />
              </label>

              <label className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0F0D15] px-2.5 py-2 text-xs text-slate-300">
                <span>Hover Accent</span>
                <input
                  type="color"
                  value={transparentMode.hoverColor}
                  onChange={(e) =>
                    onChangeGlassState((prev) => ({
                      ...prev,
                      transparentMode: { ...prev.transparentMode, hoverColor: e.target.value },
                    }))
                  }
                  className="h-6 w-8 cursor-pointer bg-transparent"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-300">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={transparentMode.textGlow}
                  onChange={(e) =>
                    onChangeGlassState((prev) => ({
                      ...prev,
                      transparentMode: { ...prev.transparentMode, textGlow: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-[#22D3EE]"
                />
                <span>Subtle Text Glow</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={transparentMode.showIcons}
                  onChange={(e) =>
                    onChangeGlassState((prev) => ({
                      ...prev,
                      transparentMode: { ...prev.transparentMode, showIcons: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-[#22D3EE]"
                />
                <span>Minimal Icons</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={transparentMode.fontWeight >= 700}
                  onChange={(e) =>
                    onChangeGlassState((prev) => ({
                      ...prev,
                      transparentMode: {
                        ...prev.transparentMode,
                        fontWeight: e.target.checked ? 700 : 500,
                      },
                    }))
                  }
                  className="h-4 w-4 accent-[#22D3EE]"
                />
                <span>Bold Weight</span>
              </label>
            </div>
          </div>
        )}

        {/* Group 1: Glass Appearance & Bedrock Output */}
        <div className="space-y-3 border-t border-white/10 pt-3">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Sliders className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
            Glass Appearance &amp; Comparison
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block rounded-xl border border-white/10 bg-[#050508] p-3 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Glass Corner Radius</span>
                <span className="font-mono tabular-nums text-[#A78BFA]">{layout.cornerRadiusPx}px</span>
              </div>
              <input
                type="range"
                min={2}
                max={24}
                step={1}
                value={layout.cornerRadiusPx}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, cornerRadiusPx: Number(e.target.value) },
                  }))
                }
                className="mt-2 w-full cursor-pointer"
              />
            </label>

            <label className="block rounded-xl border border-white/10 bg-[#050508] p-3 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Menu Label Size</span>
                <span className="font-mono tabular-nums text-[#A78BFA]">{layout.typographySizePx}px</span>
              </div>
              <input
                type="range"
                min={11}
                max={17}
                step={1}
                value={layout.typographySizePx}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, typographySizePx: Number(e.target.value) },
                  }))
                }
                className="mt-2 w-full cursor-pointer"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#050508] px-3.5 py-2.5 text-xs text-slate-300">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={layout.showBeforeAfter}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, showBeforeAfter: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#A78BFA]"
              />
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <Columns2 className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
                Vanilla vs Liquid Glass Split Comparison
              </span>
            </label>
            {layout.showBeforeAfter && (
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={15}
                  max={85}
                  value={layout.beforeAfterSplitPct}
                  onChange={(e) =>
                    onChangeGlassState((prev) => ({
                      ...prev,
                      layout: { ...prev.layout, beforeAfterSplitPct: Number(e.target.value) },
                    }))
                  }
                  aria-label="Before and after split line"
                  className="w-28 cursor-pointer"
                />
                <span className="font-mono tabular-nums text-[#22D3EE]">{layout.beforeAfterSplitPct}%</span>
              </div>
            )}
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#050508] p-3 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={layout.includeLegacyPlayScreen}
              onChange={(e) =>
                onChangeGlassState((prev) => ({
                  ...prev,
                  layout: { ...prev.layout, includeLegacyPlayScreen: e.target.checked },
                }))
              }
              className="mt-0.5 h-4 w-4 accent-[#A78BFA]"
            />
            <span>
              <strong className="text-white">Include Legacy World Selection Glass Assets</strong>
              <span className="block text-[11px] text-slate-400">
                Emits translucent mainbanners/BannersLight/dialog textures + safe legacy ui/play_screen.json in .mcpack (Ore UI Play screens remain Mojang-controlled).
              </span>
            </span>
          </label>
        </div>

        {/* Group 2: Navigation Layout */}
        <div className="space-y-3 border-t border-white/10 pt-3">
          <div className="text-xs font-bold text-white">Layout &amp; Navigation</div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-slate-300">
              <span>Navigation Flow</span>
              <select
                value={layout.navLayout}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, navLayout: e.target.value as NavLayoutMode },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050508] px-3 text-xs text-white"
              >
                <option value="vertical">Vertical Stack</option>
                <option value="horizontal">Horizontal Glass Bar</option>
              </select>
            </label>

            <label className="block text-xs text-slate-300">
              <span>Menu Anchor</span>
              <select
                value={layout.navPosition}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, navPosition: e.target.value as NavPositionMode },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050508] px-3 text-xs text-white"
              >
                <option value="center">Center Stage</option>
                <option value="bottom">Bottom Dock</option>
                <option value="left">Left Sidebar</option>
              </select>
            </label>

            <label className="block rounded-xl border border-white/10 bg-[#050508] p-3 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Button Spacing</span>
                <span className="font-mono tabular-nums text-[#A78BFA]">{layout.buttonSpacingPx}px</span>
              </div>
              <input
                type="range"
                min={4}
                max={20}
                step={1}
                value={layout.buttonSpacingPx}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, buttonSpacingPx: Number(e.target.value) },
                  }))
                }
                className="mt-2 w-full cursor-pointer"
              />
            </label>

            <label className="block rounded-xl border border-white/10 bg-[#050508] p-3 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Button Height</span>
                <span className="font-mono tabular-nums text-[#A78BFA]">{layout.panelHeightPx}px</span>
              </div>
              <input
                type="range"
                min={32}
                max={54}
                step={2}
                value={layout.panelHeightPx}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, panelHeightPx: Number(e.target.value) },
                  }))
                }
                className="mt-2 w-full cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Group 3: Animation & Android Mobile GPU Quality */}
        <div className="space-y-3 border-t border-white/10 pt-3">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Smartphone className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
            Animation &amp; Android Mobile GPU Tiering
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs text-slate-300">
              <span>WebGL Quality Tier</span>
              <select
                value={layout.androidQuality}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, androidQuality: e.target.value as AndroidQualityTier },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050508] px-3 text-xs text-white"
              >
                <option value="auto">Auto (Device Adaptive)</option>
                <option value="low">Low / Battery Saver (960px cap, 0-tap blur)</option>
                <option value="balanced">Balanced Android (1440px cap, 4-tap blur)</option>
                <option value="high">High WebGL (2048px cap, 8-tap blur)</option>
              </select>
            </label>

            <label className="block rounded-xl border border-white/10 bg-[#050508] p-3 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Optical Motion Speed</span>
                <span className="font-mono tabular-nums text-[#A78BFA]">{layout.animationSpeed.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.25}
                max={2}
                step={0.05}
                value={layout.animationSpeed}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, animationSpeed: Number(e.target.value) },
                  }))
                }
                className="mt-2 w-full cursor-pointer"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-300">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={layout.animatedReflections}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, animatedReflections: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#A78BFA]"
              />
              <span>Specular Sweep</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={layout.backgroundMotion}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, backgroundMotion: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#A78BFA]"
              />
              <span>Ambient Parallax Drift</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={layout.reducedMotion}
                onChange={(e) =>
                  onChangeGlassState((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, reducedMotion: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#A78BFA]"
              />
              <span>Reduced Motion (Accessibility)</span>
            </label>
          </div>

          <div className="text-[11px] text-slate-400 tabular-nums">
            Active Tint: <span className="font-mono text-white">{materialParams.tintColor}</span> · Clarity{' '}
            <span className="font-mono text-white">{Math.round(materialParams.transparency * 100)}%</span> · Blur{' '}
            <span className="font-mono text-white">{Math.round(materialParams.blur * 100)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
