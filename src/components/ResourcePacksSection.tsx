import React, { useState } from 'react';
import { Boxes, Cpu, FileSpreadsheet, Layers } from 'lucide-react';
import { BtvSettingsState, PresetId } from '../lib/btvConfig';
import { HardwareProfileId, PerformanceEstimate } from '../lib/btvOptimizer';
import { StudioView } from './StudioView';
import { SettingsSpecView } from './SettingsSpecView';

interface ResourcePacksSectionProps {
  preset: PresetId;
  settings: BtvSettingsState;
  hardwareId: HardwareProfileId;
  thermalDrift: number;
  estimate: PerformanceEstimate;
  onSelectPreset: (preset: PresetId) => void;
  onUpdateSetting: (id: string, value: boolean | number | string) => void;
  onSelectHardware: (id: HardwareProfileId) => void;
  onSetThermalDrift: (drift: number) => void;
  onApplySettings: (next: BtvSettingsState, note?: string) => void;
  onImportProfile: (preset: PresetId, next: BtvSettingsState) => void;
  onResetDefaults: () => void;
}

type PackSubTab = 'architecture' | 'workbench' | 'matrix';

export const ResourcePacksSection: React.FC<ResourcePacksSectionProps> = ({
  preset,
  settings,
  hardwareId,
  thermalDrift,
  estimate,
  onSelectPreset,
  onUpdateSetting,
  onSelectHardware,
  onSetThermalDrift,
  onApplySettings,
  onImportProfile,
  onResetDefaults,
}) => {
  const [subTab, setSubTab] = useState<PackSubTab>('architecture');

  return (
    <div className="space-y-6 btv-reveal">
      <div className="btv-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono text-xs text-[#60A5FA]">Unified Pack Stack &amp; Configurator</div>
            <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
              Resource Packs, Behavior Controller &amp; Shader Workbench
            </h2>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Resource packs subviews">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'architecture'}
              onClick={() => setSubTab('architecture')}
              className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'architecture'
                  ? 'bg-[#A78BFA] text-[#050508]'
                  : 'border border-[#A78BFA]/20 bg-[#161322] text-slate-200 hover:border-[#A78BFA]/50'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Boxes className="h-4 w-4" aria-hidden="true" />
                Pack Architecture
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'workbench'}
              onClick={() => setSubTab('workbench')}
              className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'workbench'
                  ? 'bg-[#A78BFA] text-[#050508]'
                  : 'border border-[#A78BFA]/20 bg-[#161322] text-slate-200 hover:border-[#A78BFA]/50'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="h-4 w-4" aria-hidden="true" />
                Shader Workbench
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'matrix'}
              onClick={() => setSubTab('matrix')}
              className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'matrix'
                  ? 'bg-[#A78BFA] text-[#050508]'
                  : 'border border-[#A78BFA]/20 bg-[#161322] text-slate-200 hover:border-[#A78BFA]/50'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                Settings Matrix &amp; JSON
              </span>
            </button>
          </div>
        </div>
      </div>

      {subTab === 'architecture' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="btv-card p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#D08BFF]">btv-r (World RP)</span>
                <Layers className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
              </div>
              <h3 className="mt-2 font-display text-lg font-bold text-white">
                PBR Normals, Lighting &amp; Water Engine
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Ships 1,315 block and 59 item/particle PBR texture sets (902 32×32 DirectX 3D normals), 113+ local lighting definitions, 4 biome water JSONs, 89 client biomes, and 7 hardware-scaled subpacks (<span className="font-mono text-slate-100">potato</span> through <span className="font-mono text-amber-300">warning</span>).
              </p>
              <div className="mt-4 border-t border-white/10 pt-3 font-mono text-xs text-slate-400">
                capabilities: [&quot;pbr&quot;] · min_engine: 1.21.120
              </div>
            </div>

            <div className="btv-card p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#60A5FA]">btv-b (Behavior Pack)</span>
                <Cpu className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
              </div>
              <h3 className="mt-2 font-display text-lg font-bold text-white">
                In-Game !btv Controller &amp; Auto-Optimizer
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Adds the craftable <span className="font-mono text-slate-100">btv:rtx_core</span> Switcher (<span className="font-mono text-slate-100">1 Torch + 1 Dirt + 1 Glass</span>), modal sliders up to 1200% resolution target, live TPS watchdog, Android Compatibility Audit, and Jack O&apos;Lantern beam emitter helpers.
              </p>
              <div className="mt-4 border-t border-white/10 pt-3 font-mono text-xs text-slate-400">
                @minecraft/server &amp; server-ui 2.0.0 · 7 mcfunctions
              </div>
            </div>

            <div className="btv-card p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#22D3EE]">btv-homescreen (Global)</span>
                <Boxes className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
              </div>
              <h3 className="mt-2 font-display text-lg font-bold text-white">
                Menu-Scoped Panorama, Animated &amp; Static UI
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Uses <span className="font-mono text-slate-100">pack_scope: &quot;global&quot;</span> with zero world block/biome files so only the menu banner and wallpaper change across 3 subpacks (<span className="font-mono text-slate-100">panorama</span>, <span className="font-mono text-slate-100">animated</span>, <span className="font-mono text-slate-100">png</span>).
              </p>
              <div className="mt-4 border-t border-white/10 pt-3 font-mono text-xs text-slate-400">
                aseprite_flip_book · capabilities: [&quot;pbr&quot;]
              </div>
            </div>
          </div>

          <div className="btv-card p-6">
            <h3 className="font-display text-base font-bold text-white">
              Included Sourcess Repository Addons (<span className="font-mono text-[#A78BFA]">addons/</span> inside .mcaddon)
            </h3>
            <p className="mt-1 text-xs text-slate-300">
              All companion resource pack manifests are automatically patched with <span className="font-mono text-slate-100">&quot;capabilities&quot;: [&quot;pbr&quot;]</span> so activating them together in Minecraft Bedrock never locks out Vibrant Visuals.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
              {[
                { name: 'mace_combat_bp', desc: 'Mace combat mechanics behavior pack' },
                { name: 'bedrock_essentials_bp/rp', desc: 'Utility commands & essential pack pair' },
                { name: 'backpacks_bp/rp', desc: 'Wearable multi-slot backpack storage' },
                { name: 'origin_animations_rp', desc: 'Smooth player & entity animation curves' },
                { name: 'star_fps_counter_rp', desc: 'Clean frame counter HUD overlay' },
              ].map((addon) => (
                <div key={addon.name} className="rounded-2xl border border-white/10 bg-[#050508] p-3.5">
                  <div className="font-mono font-semibold text-white">{addon.name}</div>
                  <div className="mt-1 text-slate-400">{addon.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'workbench' && (
        <StudioView
          preset={preset}
          settings={settings}
          hardwareId={hardwareId}
          thermalDrift={thermalDrift}
          estimate={estimate}
          onSelectPreset={onSelectPreset}
          onUpdateSetting={onUpdateSetting}
          onSelectHardware={onSelectHardware}
          onSetThermalDrift={onSetThermalDrift}
          onApplySettings={onApplySettings}
          onResetDefaults={onResetDefaults}
        />
      )}

      {subTab === 'matrix' && (
        <SettingsSpecView
          preset={preset}
          settings={settings}
          onImportProfile={onImportProfile}
          onResetDefaults={onResetDefaults}
        />
      )}
    </div>
  );
};
