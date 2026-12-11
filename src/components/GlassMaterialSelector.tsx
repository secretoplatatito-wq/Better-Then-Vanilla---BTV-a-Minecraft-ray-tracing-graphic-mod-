import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  GLASS_MATERIAL_CATALOG,
  GLASS_PARAM_META,
  GlassMaterialDefinition,
  GlassMaterialId,
  GlassMaterialParams,
  GlassParamKey,
  LiquidGlassPreset,
  LiquidGlassState,
  applyCustomGlassPreset,
  deleteCustomGlassPreset,
  duplicateCustomGlassPreset,
  exportGlassPresetJson,
  getGlassMaterialDefinition,
  importGlassPresetJson,
  renameCustomGlassPreset,
  restoreDefaultGlassState,
  saveCustomGlassPreset,
} from '../lib/liquidGlassTypes';
import { triggerBlobDownload } from '../generators/zipExporter';

interface GlassMaterialSelectorProps {
  glassState: LiquidGlassState;
  onChangeGlassState: (updater: (prev: LiquidGlassState) => LiquidGlassState) => void;
  onTriggerLivePreview: () => void;
  onStatusMessage: (msg: string) => void;
}

const ALL_PARAM_KEYS: GlassParamKey[] = [
  'transparency',
  'refraction',
  'chromaticAberration',
  'thickness',
  'reflection',
  'edgeHighlight',
  'blur',
  'distortion',
  'gloss',
  'animationIntensity',
];

export const GlassMaterialSelector: React.FC<GlassMaterialSelectorProps> = ({
  glassState,
  onChangeGlassState,
  onTriggerLivePreview,
  onStatusMessage,
}) => {
  const [showAllParams, setShowAllParams] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [renamingPresetId, setRenamingPresetId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [presetError, setPresetError] = useState<string | null>(null);

  const activeDef = getGlassMaterialDefinition(glassState.selectedMaterialId);
  const orderedParams = showAllParams
    ? [
        ...activeDef.emphasizedParams,
        ...ALL_PARAM_KEYS.filter((k) => !activeDef.emphasizedParams.includes(k)),
      ]
    : [
        ...activeDef.emphasizedParams,
        ...activeDef.visibleParams.filter((k) => !activeDef.emphasizedParams.includes(k)),
      ];

  const handleSelectMaterial = (mat: GlassMaterialDefinition, switchToPreview = false) => {
    onChangeGlassState((prev) => ({
      ...prev,
      interfaceMode: 'liquid_glass',
      selectedMaterialId: mat.id,
      materialParams: { ...mat.defaults },
      activePresetId: null,
    }));
    onStatusMessage(`Selected ${mat.name} — real-time WebGL preview updated.`);
    if (switchToPreview) {
      onTriggerLivePreview();
    }
  };

  const handleParamChange = (key: keyof GlassMaterialParams, value: number | string) => {
    onChangeGlassState((prev) => ({
      ...prev,
      interfaceMode: 'liquid_glass',
      activePresetId: null,
      materialParams: {
        ...prev.materialParams,
        [key]: value,
      },
    }));
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    setPresetError(null);
    const label = newPresetName.trim() || `${activeDef.name} Custom`;
    onChangeGlassState((prev) => saveCustomGlassPreset(prev, label));
    setNewPresetName('');
    onStatusMessage(`Saved custom preset "${label}" locally.`);
  };

  const handleConfirmRename = (preset: LiquidGlassPreset) => {
    if (!renameDraft.trim()) {
      setRenamingPresetId(null);
      return;
    }
    onChangeGlassState((prev) => renameCustomGlassPreset(prev, preset.id, renameDraft));
    setRenamingPresetId(null);
    onStatusMessage(`Renamed preset to "${renameDraft.trim()}".`);
  };

  const handleImportPresetFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPresetError(null);
    try {
      const text = await file.text();
      const importedResult = importGlassPresetJson(glassState, text);
      if (importedResult.ok) {
        onChangeGlassState((prev) => {
          const applied = importGlassPresetJson(prev, text);
          return applied.ok ? applied.state : prev;
        });
        onStatusMessage(`Imported preset "${importedResult.presetName}".`);
      } else {
        setPresetError(importedResult.error);
      }
    } catch {
      setPresetError(`Could not read "${file.name}".`);
    } finally {
      e.target.value = '';
    }
  };

  const handleExportActivePreset = (preset?: LiquidGlassPreset) => {
    const json = exportGlassPresetJson(
      preset ?? {
        name: `${activeDef.name} Custom`,
        materialId: glassState.selectedMaterialId,
        interfaceMode: glassState.interfaceMode,
        params: glassState.materialParams,
      },
    );
    const slug = (preset?.name ?? activeDef.id).toLowerCase().replace(/[^a-z0-9]+/g, '_');
    triggerBlobDownload(new Blob([json], { type: 'application/json' }), `btv_glass_${slug}.json`);
    onStatusMessage(`Exported preset JSON (${slug}).`);
  };

  return (
    <div className="space-y-4">
      <div className="btv-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold uppercase tracking-wide text-white">
              GLASS MATERIAL SELECTOR
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Choose an optical material below. Selecting any card updates both Main Menu &amp; World Selection WebGL previews live.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onChangeGlassState((prev) => restoreDefaultGlassState(true, prev.customPresets));
              onStatusMessage('Restored Crystal Glass optical defaults (saved presets kept).');
            }}
            className="min-h-[36px] rounded-xl border border-white/15 px-3 py-1 text-xs font-medium text-slate-200 hover:border-[#A78BFA]/50 whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restore Defaults
            </span>
          </button>
        </div>

        {/* 8 Visual Selection Cards */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="list" aria-label="Liquid Glass Material Presets">
          {GLASS_MATERIAL_CATALOG.map((mat) => {
            const selected =
              glassState.selectedMaterialId === mat.id &&
              glassState.interfaceMode === 'liquid_glass';
            const [c1, c2, c3] = mat.previewSwatches;

            return (
              <div
                key={mat.id}
                role="listitem"
                onClick={() => handleSelectMaterial(mat, false)}
                className={`group cursor-pointer rounded-2xl border p-3 transition-all ${
                  selected
                    ? 'border-[#A78BFA] bg-[#161322] shadow-[0_0_24px_rgba(167,139,250,0.16)]'
                    : 'border-white/10 bg-[#050508] hover:border-white/25'
                }`}
              >
                {/* Material Visual Optical Swatch */}
                <div
                  className="relative mb-2.5 h-16 w-full overflow-hidden rounded-xl border border-white/20"
                  style={{
                    background: `radial-gradient(circle at 20% 25%, ${c1}55, transparent 58%), radial-gradient(circle at 82% 75%, ${c3}55, transparent 62%), linear-gradient(135deg, ${c1}30, ${c2}22, ${c3}30)`,
                  }}
                >
                  <div
                    className="absolute inset-2 flex items-center justify-between rounded-lg border px-2.5 backdrop-blur-sm"
                    style={{
                      borderColor: `${c2}88`,
                      background: `linear-gradient(180deg, ${c2}35 0%, ${c1}14 100%)`,
                      boxShadow: `inset 0 1px 0 ${c2}aa`,
                    }}
                  >
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-white/95 drop-shadow">
                      {mat.subtitle}
                    </span>
                    {selected && (
                      <span
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#A78BFA] text-[#050508]"
                        aria-label="Selected material"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold text-white">
                      {mat.name}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-300">
                      {mat.description}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-[10px] text-slate-400">
                    {selected ? 'Active Selection' : 'Tap to apply'}
                  </span>
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      handleSelectMaterial(mat, true);
                    }}
                    className={`min-h-[34px] rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-[#A78BFA] text-[#050508]'
                        : 'border border-[#A78BFA]/35 bg-[#161322] text-white hover:border-[#A78BFA]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      Live preview
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Material Optical Settings */}
      <div className="btv-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-sm font-bold text-white">
              Custom Material Settings · {activeDef.name}
            </h4>
            <p className="mt-0.5 text-xs text-slate-400">{activeDef.opticalBehavior}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllParams((v) => !v)}
            className="min-h-[36px] rounded-xl border border-white/15 bg-[#050508] px-3 py-1 text-xs font-medium text-slate-200 hover:border-[#A78BFA]/50 whitespace-nowrap shrink-0"
          >
            {showAllParams ? 'Show Key Parameters' : 'Show All 11 Parameters'}
          </button>
        </div>

        {(activeDef.supportsTintColor || showAllParams) && (
          <label className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#050508] px-3.5 py-2.5 text-xs text-slate-200">
            <div>
              <div className="font-semibold">Tint Color</div>
              <div className="text-[11px] text-slate-400">
                Filters transmitted light &amp; exported .mcpack 9-slice sprite hue
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={glassState.materialParams.tintColor}
                onChange={(e) => handleParamChange('tintColor', e.target.value)}
                aria-label="Glass Tint Color"
                className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent"
              />
              <span className="font-mono text-[11px] tabular-nums text-slate-300">
                {glassState.materialParams.tintColor}
              </span>
            </div>
          </label>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {orderedParams.map((paramKey) => {
            const meta = GLASS_PARAM_META[paramKey];
            const val = glassState.materialParams[paramKey];
            const isEmphasized = activeDef.emphasizedParams.includes(paramKey);

            return (
              <label
                key={paramKey}
                className={`block rounded-xl border p-3 text-xs ${
                  isEmphasized
                    ? 'border-[#A78BFA]/35 bg-[#161322]/70'
                    : 'border-white/10 bg-[#050508]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">
                    {meta.label}
                    {isEmphasized && (
                      <span className="ml-1.5 text-[10px] font-mono text-[#22D3EE]">KEY</span>
                    )}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#A78BFA]">
                    {Math.round(val * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={meta.min}
                  max={meta.max}
                  step={meta.step}
                  value={val}
                  onChange={(e) => handleParamChange(paramKey, Number(e.target.value))}
                  aria-label={meta.label}
                  className="mt-2 w-full cursor-pointer"
                />
                <div className="mt-1 text-[10px] text-slate-400">{meta.hint}</div>
              </label>
            );
          })}
        </div>
      </div>

      {/* Custom Presets Manager */}
      <div className="btv-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-sm font-bold text-white">Custom Material Presets</h4>
            <p className="mt-0.5 text-xs text-slate-400">
              Saved locally in your browser and included in BTV studio configuration exports.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#A78BFA]/30 bg-[#161322] px-3 py-1.5 text-xs font-medium text-white hover:border-[#A78BFA] whitespace-nowrap shrink-0">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Import Preset</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportPresetFile}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={() => handleExportActivePreset()}
              className="min-h-[38px] rounded-xl border border-white/15 bg-[#050508] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-white/40 whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-1.5">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export Preset
              </span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSavePreset} className="flex flex-wrap gap-2">
          <input
            type="text"
            maxLength={60}
            value={newPresetName}
            onChange={(e) => setNewPresetName(e.target.value)}
            placeholder={`Preset name (e.g. "${activeDef.name} Neon")`}
            aria-label="New custom glass preset name"
            className="min-h-[40px] flex-1 min-w-[180px] rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white focus:border-[#A78BFA] focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[40px] rounded-xl bg-[#A78BFA] px-4 py-2 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF] whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center gap-1.5">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Save Preset
            </span>
          </button>
        </form>

        {presetError && (
          <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-2.5 text-xs text-rose-200">
            {presetError}
          </div>
        )}

        {glassState.customPresets.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#050508] p-3 text-xs text-slate-400">
            No custom presets saved yet. Adjust parameters above and click Save Preset to store a combination.
          </div>
        ) : (
          <div className="space-y-2">
            {glassState.customPresets.map((preset) => {
              const isActive = glassState.activePresetId === preset.id;
              const isRenaming = renamingPresetId === preset.id;
              return (
                <div
                  key={preset.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                    isActive
                      ? 'border-[#A78BFA]/60 bg-[#161322]'
                      : 'border-white/10 bg-[#050508]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {isRenaming ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={60}
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          aria-label="Rename preset"
                          className="min-h-[34px] flex-1 rounded-lg border border-[#A78BFA]/40 bg-[#050508] px-2.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleConfirmRename(preset)}
                          className="min-h-[34px] rounded-lg bg-[#A78BFA] px-2.5 text-xs font-semibold text-[#050508]"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="truncate text-xs font-bold text-white">
                          {preset.name}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                          {getGlassMaterialDefinition(preset.materialId as GlassMaterialId).name} ·{' '}
                          {preset.interfaceMode === 'completely_transparent'
                            ? 'Transparent Text'
                            : 'Liquid Glass'}{' '}
                          · {Math.round(preset.params.transparency * 100)}% Transp.
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeGlassState((prev) => applyCustomGlassPreset(prev, preset.id));
                        onStatusMessage(`Loaded preset "${preset.name}".`);
                      }}
                      className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-semibold ${
                        isActive
                          ? 'bg-[#A78BFA] text-[#050508]'
                          : 'border border-[#A78BFA]/30 bg-[#161322] text-white'
                      }`}
                    >
                      {isActive ? 'Active' : 'Apply'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Rename ${preset.name}`}
                      onClick={() => {
                        setRenamingPresetId(preset.id);
                        setRenameDraft(preset.name);
                      }}
                      className="min-h-[34px] min-w-[34px] rounded-lg border border-white/15 px-2 text-slate-300 hover:text-white"
                    >
                      <Edit3 className="mx-auto h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Duplicate ${preset.name}`}
                      onClick={() => {
                        onChangeGlassState((prev) => duplicateCustomGlassPreset(prev, preset.id));
                        onStatusMessage(`Duplicated "${preset.name}".`);
                      }}
                      className="min-h-[34px] min-w-[34px] rounded-lg border border-white/15 px-2 text-slate-300 hover:text-white"
                    >
                      <Copy className="mx-auto h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Export ${preset.name}`}
                      onClick={() => handleExportActivePreset(preset)}
                      className="min-h-[34px] min-w-[34px] rounded-lg border border-white/15 px-2 text-slate-300 hover:text-white"
                    >
                      <Download className="mx-auto h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${preset.name}`}
                      onClick={() => {
                        onChangeGlassState((prev) => deleteCustomGlassPreset(prev, preset.id));
                        onStatusMessage(`Deleted preset "${preset.name}".`);
                      }}
                      className="min-h-[34px] min-w-[34px] rounded-lg border border-rose-500/30 px-2 text-rose-300 hover:bg-rose-950/40"
                    >
                      <Trash2 className="mx-auto h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
