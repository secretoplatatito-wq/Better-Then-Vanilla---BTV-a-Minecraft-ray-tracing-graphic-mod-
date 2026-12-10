import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  BtvSettingsState,
  PresetId,
  buildPresetSettings,
} from './lib/btvConfig';
import {
  HardwareProfileId,
  estimatePerformance,
} from './lib/btvOptimizer';
import {
  createMasterBundleBlob,
  triggerBlobDownload,
} from './generators/zipExporter';
import { StudioView } from './components/StudioView';
import { DownloadsView } from './components/DownloadsView';
import { SettingsSpecView } from './components/SettingsSpecView';
import { FeasibilityView } from './components/FeasibilityView';

type AppTab = 'studio' | 'downloads' | 'spec' | 'feasibility';

const FALLBACK_PROMPT = `BETTER THAN VANILLA - GOOGLE AI STUDIO PROMPT
Paste into Google AI Studio chat alongside Voyager_shader_2_0_8.zip and reshade-main.zip.`;

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('studio');
  const [preset, setPreset] = useState<PresetId>('medium');
  const [settings, setSettings] = useState<BtvSettingsState>(() => buildPresetSettings('medium'));
  const [hardwareId, setHardwareId] = useState<HardwareProfileId>('adreno_mobileglues');
  const [thermalDrift, setThermalDrift] = useState<number>(0);
  const [minecraftVersion, setMinecraftVersion] = useState<string>('26.3');
  const [promptText, setPromptText] = useState<string>(FALLBACK_PROMPT);
  const [bundling, setBundling] = useState(false);

  useEffect(() => {
    fetch('/assets/aistudio/Better_Than_Vanilla_AI_Studio_Prompt_4bcf937e.txt')
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('missing'))))
      .then((txt) => {
        if (txt.trim().length > 0) setPromptText(txt);
      })
      .catch(() => {
        // Fallback already initialized
      });
  }, []);

  const estimate = useMemo(
    () => estimatePerformance(settings, hardwareId, thermalDrift),
    [settings, hardwareId, thermalDrift],
  );

  const handleSelectPreset = (nextPreset: PresetId) => {
    setPreset(nextPreset);
    setSettings(buildPresetSettings(nextPreset));
  };

  const handleUpdateSetting = (id: string, value: boolean | number | string) => {
    setSettings((prev) => ({ ...prev, [id]: value }));
  };

  const handleSelectHardware = (id: HardwareProfileId) => {
    setHardwareId(id);
    if (id === 'gl4es_compat') {
      handleSelectPreset('potato');
    } else if (id === 'mali_ltw') {
      handleSelectPreset('medium');
    } else if (id === 'adreno_mobileglues') {
      handleSelectPreset('high');
    } else if (id === 'windows_rtx') {
      handleSelectPreset('max');
    }
  };

  const handleResetDefaults = () => {
    setPreset('medium');
    setSettings(buildPresetSettings('medium'));
    setThermalDrift(0);
  };

  const handleDownloadAll = async () => {
    setBundling(true);
    try {
      const blob = await createMasterBundleBlob(minecraftVersion, preset, settings, promptText);
      triggerBlobDownload(blob, 'Better_Than_Vanilla_Master_Bundle.zip');
    } finally {
      setBundling(false);
    }
  };

  const navItems: { id: AppTab; label: string }[] = [
    { id: 'studio', label: 'Studio' },
    { id: 'downloads', label: 'Downloads' },
    { id: 'spec', label: 'Settings Spec' },
    { id: 'feasibility', label: 'Feasibility' },
  ];

  return (
    <div className="min-h-screen bg-[#0B1117] text-slate-100">
      {/* Strict 3-Zone Top Bar */}
      <header className="border-b border-white/10 bg-[#0E151D]">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6 sm:py-3.5">
          <a
            href="#studio"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('studio');
            }}
            className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 sm:text-lg"
          >
            Better Than Vanilla
          </a>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-emerald-500 text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleDownloadAll}
            disabled={bundling}
            className="min-h-[38px] rounded-md bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-60 whitespace-nowrap shrink-0 sm:px-4"
          >
            <span className="inline-flex items-center gap-1.5">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {bundling ? 'Bundling...' : 'Download Bundle'}
            </span>
          </button>
        </div>

        {/* Mobile navigation row */}
        <nav
          className="flex items-center gap-2 overflow-x-auto border-t border-white/5 px-4 py-2 md:hidden"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-3xl">
              {activeTab === 'studio' && 'Mobile Shader & Optimizer Workbench'}
              {activeTab === 'downloads' && 'Downloadable Mod, Shader, Bedrock & Prompt Packs'}
              {activeTab === 'spec' && 'Complete Settings Matrix & JSON Profiles'}
              {activeTab === 'feasibility' && 'Minecraft 1.26.66 Bedrock vs ZalithLauncher Java Audit'}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Android ZalithLauncher Java Edition · Bedrock 1.26.66 Atmosphere · Windows ReShade & DLSS 5 Guide
            </p>
          </div>
          <div className="text-xs text-slate-400 font-mono tabular-nums">
            Active Preset: <span className="text-emerald-400 uppercase">{preset}</span> · Java Target {minecraftVersion}
          </div>
        </div>

        {activeTab === 'studio' && (
          <StudioView
            preset={preset}
            settings={settings}
            hardwareId={hardwareId}
            thermalDrift={thermalDrift}
            estimate={estimate}
            onSelectPreset={handleSelectPreset}
            onUpdateSetting={handleUpdateSetting}
            onSelectHardware={handleSelectHardware}
            onSetThermalDrift={setThermalDrift}
            onApplySettings={(next) => setSettings(next)}
            onResetDefaults={handleResetDefaults}
          />
        )}

        {activeTab === 'downloads' && (
          <DownloadsView
            minecraftVersion={minecraftVersion}
            onChangeMinecraftVersion={setMinecraftVersion}
            preset={preset}
            settings={settings}
            promptText={promptText}
          />
        )}

        {activeTab === 'spec' && (
          <SettingsSpecView
            preset={preset}
            settings={settings}
            onImportProfile={(p, next) => {
              setPreset(p);
              setSettings(next);
            }}
            onResetDefaults={handleResetDefaults}
          />
        )}

        {activeTab === 'feasibility' && <FeasibilityView />}
      </main>
    </div>
  );
}
