import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CloudRain,
  Columns2,
  Gauge,
  Power,
  RotateCcw,
  Sun,
  Thermometer,
} from 'lucide-react';
import {
  BtvSettingsState,
  PRESET_LABELS,
  PresetId,
  SETTING_DEFINITIONS,
  SettingCategory,
  SettingDefinition,
} from '../lib/btvConfig';
import {
  HARDWARE_PROFILES,
  HardwareProfileId,
  PerformanceEstimate,
  recommendPresetForHardware,
  stepAdaptiveQuality,
} from '../lib/btvOptimizer';
import { AtmospherePreviewCanvas, TimeOfDay } from './AtmospherePreviewCanvas';

interface StudioViewProps {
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
  onResetDefaults: () => void;
}

const CATEGORY_TABS: { id: SettingCategory; label: string }[] = [
  { id: 'master', label: 'Master' },
  { id: 'fog', label: 'Fog' },
  { id: 'clouds', label: 'Clouds' },
  { id: 'light', label: 'Light' },
  { id: 'water', label: 'Water' },
  { id: 'camera', label: 'Camera' },
  { id: 'pc', label: 'PC Bonus' },
];

export const StudioView: React.FC<StudioViewProps> = ({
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
  onResetDefaults,
}) => {
  const [activeCategory, setActiveCategory] = useState<SettingCategory>('master');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('dawn');
  const [isRaining, setIsRaining] = useState(false);
  const [splitCompare, setSplitCompare] = useState(true);
  const [splitPercent, setSplitPercent] = useState(42);
  const [pendingWarningConfirm, setPendingWarningConfirm] = useState(false);
  const [optimizerLog, setOptimizerLog] = useState<string>(
    'Select a preset or run the camera benchmark to tune for your phone renderer.',
  );

  const isWindows = hardwareId === 'windows_rtx';
  const visibleTabs = CATEGORY_TABS.filter((t) => (t.id === 'pc' ? isWindows : true));
  const currentTab: SettingCategory =
    activeCategory === 'pc' && !isWindows ? 'master' : activeCategory;

  const activeSettings = SETTING_DEFINITIONS.filter((def) => def.category === currentTab);
  const activeHardware = HARDWARE_PROFILES.find((h) => h.id === hardwareId) ?? HARDWARE_PROFILES[0];

  const handleBenchmark = () => {
    const targetFps = Number(settings.targetFps ?? 60);
    const result = recommendPresetForHardware(hardwareId, targetFps);
    onSelectPreset(result.preset);
    setOptimizerLog(
      `Benchmark recommended "${PRESET_LABELS[result.preset].name}" preset (${result.estimate.fps} FPS avg, ${result.estimate.onePercentLowFps} FPS 1% low on ${activeHardware.name}).`,
    );
  };

  const handleAdaptiveStep = () => {
    const targetFps = Number(settings.targetFps ?? 60);
    const res = stepAdaptiveQuality(
      settings,
      estimate.fps,
      targetFps,
      estimate.thermalState === 'throttling',
    );
    onApplySettings(res.nextSettings, res.reason);
    setOptimizerLog(res.reason);
  };

  const renderControl = (def: SettingDefinition) => {
    const val = settings[def.id];
    if (def.type === 'boolean') {
      const checked = Boolean(val);
      return (
        <button
          type="button"
          onClick={() => onUpdateSetting(def.id, !checked)}
          aria-pressed={checked}
          className={`min-h-[40px] min-w-[76px] rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            checked
              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
              : 'border-white/10 bg-[#0B1117] text-slate-300 hover:border-white/20'
          }`}
        >
          {checked ? 'ON' : 'OFF'}
        </button>
      );
    }

    if (def.type === 'select' && def.options) {
      return (
        <select
          value={String(val)}
          onChange={(e) => onUpdateSetting(def.id, e.target.value)}
          aria-label={def.label}
          className="min-h-[40px] rounded-md border border-white/10 bg-[#0B1117] px-3 py-1.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
        >
          {def.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      );
    }

    return (
      <div className="flex w-full max-w-[220px] items-center gap-3">
        <input
          type="range"
          min={def.min}
          max={def.max}
          step={def.step}
          value={Number(val)}
          onChange={(e) => onUpdateSetting(def.id, Number(e.target.value))}
          aria-label={def.label}
          className="w-full cursor-pointer"
        />
        <span className="w-14 text-right font-mono text-xs tabular-nums text-slate-200">
          {Number(val)}
          {def.unit ?? ''}
        </span>
      </div>
    );
  };

  const thermalColorClass =
    estimate.thermalState === 'throttling'
      ? 'text-red-400'
      : estimate.thermalState === 'warming'
        ? 'text-amber-400'
        : 'text-emerald-400';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Preview & Optimizer Column */}
      <div className="space-y-4 lg:col-span-7">
        {/* Scene Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#131B24] px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['dawn', 'noon', 'sunset', 'night'] as TimeOfDay[]).map((tod) => (
              <button
                key={tod}
                type="button"
                onClick={() => setTimeOfDay(tod)}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                  timeOfDay === tod
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-[#0B1117] text-slate-300 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  {tod}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsRaining((prev) => !prev)}
              aria-pressed={isRaining}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isRaining
                  ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                  : 'bg-[#0B1117] text-slate-300 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <CloudRain className="h-3.5 w-3.5" aria-hidden="true" />
                Rain
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSplitCompare((prev) => !prev)}
              aria-pressed={splitCompare}
              className={`min-h-[36px] rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                splitCompare
                  ? 'border-white/20 bg-white/10 text-white'
                  : 'border-white/10 bg-[#0B1117] text-slate-300'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                Compare
              </span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSetting('shadersEnabled', !settings.shadersEnabled)}
              aria-pressed={Boolean(settings.shadersEnabled)}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                settings.shadersEnabled
                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  : 'bg-red-500/20 text-red-300 ring-1 ring-red-500/40'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                {settings.shadersEnabled ? 'Shaders ON' : 'Shaders OFF'}
              </span>
            </button>
          </div>
        </div>

        <AtmospherePreviewCanvas
          settings={settings}
          timeOfDay={timeOfDay}
          isRaining={isRaining}
          splitCompare={splitCompare}
          splitPercent={splitPercent}
          onSplitChange={setSplitPercent}
        />

        {/* Telemetry & Optimizer Strip */}
        <div className="rounded-lg border border-white/10 bg-[#131B24] p-4">
          <div className="grid grid-cols-2 gap-4 border-b border-white/10 pb-4 sm:grid-cols-4">
            <div>
              <div className="text-xs text-slate-400">Estimated FPS</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white" data-testid="est-fps">
                {estimate.fps}
              </div>
              <div className="text-xs text-slate-400 tabular-nums">Target {settings.targetFps} FPS</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">1% Low / Frame Time</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-100">
                {estimate.onePercentLowFps} <span className="text-sm font-normal text-slate-400">FPS</span>
              </div>
              <div className="font-mono text-xs text-slate-400 tabular-nums">{estimate.frameTimeMs} ms avg</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Thermal Guard</div>
              <div className={`mt-1 flex items-center gap-1.5 font-mono text-lg font-semibold capitalize ${thermalColorClass}`}>
                <Thermometer className="h-4 w-4" aria-hidden="true" />
                {estimate.thermalState}
              </div>
              <div className="font-mono text-xs text-slate-400 tabular-nums">{estimate.thermalLoadPct}% SoC load</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Primary GPU Cost</div>
              <div className="mt-1 text-sm font-medium text-slate-100">{estimate.bottleneck}</div>
              <div className="text-xs text-slate-400">Software GI + Shadow Maps</div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleBenchmark}
                className="min-h-[40px] rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Gauge className="h-4 w-4" aria-hidden="true" />
                  Run Benchmark
                </span>
              </button>
              <button
                type="button"
                onClick={handleAdaptiveStep}
                className="min-h-[40px] rounded-md border border-white/15 bg-[#0B1117] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-white/30 whitespace-nowrap shrink-0"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                  Step Optimizer
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSetThermalDrift(thermalDrift > 0 ? 0 : 0.75)}
                aria-pressed={thermalDrift > 0}
                className={`min-h-[40px] rounded-md border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  thermalDrift > 0
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-white/10 bg-[#0B1117] text-slate-300 hover:border-white/25'
                }`}
              >
                {thermalDrift > 0 ? 'Reset Phone Heat' : 'Simulate Phone Heat'}
              </button>
            </div>
            <button
              type="button"
              onClick={onResetDefaults}
              className="min-h-[40px] rounded-md px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </span>
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-300" data-testid="optimizer-log">
            {optimizerLog}
          </p>
        </div>
      </div>

      {/* Right Configuration Panel */}
      <div className="space-y-4 lg:col-span-5">
        {/* Hardware Target */}
        <div className="rounded-lg border border-white/10 bg-[#131B24] p-4">
          <label htmlFor="hw-select" className="block text-xs font-medium text-slate-300">
            Target Device & ZalithLauncher Renderer
          </label>
          <select
            id="hw-select"
            value={hardwareId}
            onChange={(e) => onSelectHardware(e.target.value as HardwareProfileId)}
            className="mt-2 min-h-[42px] w-full rounded-md border border-white/10 bg-[#0B1117] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
          >
            {HARDWARE_PROFILES.map((hw) => (
              <option key={hw.id} value={hw.id}>
                {hw.name}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-slate-400">{activeHardware.notes}</p>
        </div>

        {/* Quality Preset Grid */}
        <div className="rounded-lg border border-white/10 bg-[#131B24] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Quality Preset</span>
            <span className="text-xs text-slate-400">Vanilla blocks untouched · Cubeir glow ON</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(Object.keys(PRESET_LABELS) as PresetId[]).map((pid) => {
              const active = preset === pid;
              const isWarn = pid === 'warning';
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => {
                    if (isWarn && !active) {
                      setPendingWarningConfirm(true);
                      return;
                    }
                    setPendingWarningConfirm(false);
                    onSelectPreset(pid);
                  }}
                  aria-pressed={active}
                  className={`min-h-[44px] rounded-md border px-3 py-2 text-left transition-colors ${
                    isWarn
                      ? active
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200 sm:col-span-3'
                        : 'border-amber-500/50 bg-amber-950/30 text-amber-300 hover:border-amber-400 sm:col-span-3'
                      : active
                        ? 'border-emerald-500 bg-emerald-500/15 text-white'
                        : 'border-white/10 bg-[#0B1117] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      {isWarn && <AlertTriangle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />}
                      {PRESET_LABELS[pid].name}
                    </span>
                    {isWarn && (
                      <span className="font-mono text-[11px] font-normal text-amber-300/90">
                        1200% Upscale · 2x Max
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {pendingWarningConfirm && (
            <div
              role="alertdialog"
              aria-label="Confirm Warning Overdrive Mode"
              className="mt-3 rounded-md border border-amber-500/60 bg-amber-950/40 p-3 text-xs text-amber-100"
            >
              <div className="flex items-start gap-2 font-semibold text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>WARNING Overdrive pushes Upscale to 1200% and every visual slider to 2x Max limits.</span>
              </div>
              <p className="mt-1 text-amber-200/85">
                Heavy lag, thermal throttling, and extreme GPU load expected on phones and laptops. Confirm Overdrive?
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPendingWarningConfirm(false);
                    onSelectPreset('warning');
                    setOptimizerLog(
                      'WARNING Overdrive active: 1200% Upscale, 40-step fog, 8192px shadows, 2x Max limits.',
                    );
                  }}
                  className="min-h-[36px] rounded-md bg-amber-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Confirm Overdrive (1200% / 2x)
                </button>
                <button
                  type="button"
                  onClick={() => setPendingWarningConfirm(false)}
                  className="min-h-[36px] rounded-md border border-white/15 bg-[#0B1117] px-3 py-1.5 text-slate-200 hover:border-white/30"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Category Tabs & Setting Rows */}
        <div className="rounded-lg border border-white/10 bg-[#131B24] p-4">
          <div className="flex flex-wrap gap-1 border-b border-white/10 pb-3" role="tablist" aria-label="Shader setting categories">
            {visibleTabs.map((tab) => {
              const isCurrent = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-3 max-h-[420px] divide-y divide-white/5 overflow-y-auto pr-1">
            {activeSettings.map((def) => (
              <div key={def.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-100">{def.label}</div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {def.description}
                    <span className="ml-1.5 font-mono text-[11px] text-slate-500">
                      ({def.define} · {def.cost} cost)
                    </span>
                  </div>
                </div>
                <div className="shrink-0">{renderControl(def)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
