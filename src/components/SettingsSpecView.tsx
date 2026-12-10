import React, { useState } from 'react';
import { Download, RotateCcw, Search, Upload } from 'lucide-react';
import {
  BtvSettingsState,
  PresetId,
  SETTING_DEFINITIONS,
  SettingCategory,
  parseProfile,
  serializeProfile,
} from '../lib/btvConfig';
import { triggerBlobDownload } from '../generators/zipExporter';

interface SettingsSpecViewProps {
  preset: PresetId;
  settings: BtvSettingsState;
  onImportProfile: (preset: PresetId, next: BtvSettingsState) => void;
  onResetDefaults: () => void;
}

const FILTER_OPTIONS: { id: 'all' | SettingCategory; label: string }[] = [
  { id: 'all', label: 'All Settings' },
  { id: 'master', label: 'Master' },
  { id: 'fog', label: 'Fog' },
  { id: 'clouds', label: 'Clouds' },
  { id: 'light', label: 'Light' },
  { id: 'water', label: 'Water' },
  { id: 'camera', label: 'Camera' },
  { id: 'pc', label: 'PC Bonus' },
];

export const SettingsSpecView: React.FC<SettingsSpecViewProps> = ({
  preset,
  settings,
  onImportProfile,
  onResetDefaults,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SettingCategory>('all');
  const [profileJson, setProfileJson] = useState(() => serializeProfile(preset, settings));
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'error'; msg: string } | null>(null);

  const filtered = SETTING_DEFINITIONS.filter((def) => {
    if (categoryFilter !== 'all' && def.category !== categoryFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      def.id.toLowerCase().includes(q) ||
      def.label.toLowerCase().includes(q) ||
      def.define.toLowerCase().includes(q)
    );
  });

  const handleExportJson = () => {
    const json = serializeProfile(preset, settings);
    setProfileJson(json);
    triggerBlobDownload(new Blob([json], { type: 'application/json' }), `btv-profile-${preset}.json`);
    setImportStatus({ type: 'ok', msg: `Exported btv-profile-${preset}.json.` });
  };

  const handleApplyJson = () => {
    const parsed = parseProfile(profileJson);
    if (!parsed.ok) {
      setImportStatus({ type: 'error', msg: parsed.error });
      return;
    }
    onImportProfile(parsed.preset, parsed.settings);
    setImportStatus({ type: 'ok', msg: `Imported profile (${parsed.preset} preset).` });
  };

  const formatVal = (v: boolean | number | string) => {
    if (typeof v === 'boolean') return v ? 'ON' : 'OFF';
    return String(v);
  };

  return (
    <div className="space-y-6">
      {/* JSON Profile Import / Export */}
      <div className="rounded-lg border border-white/10 bg-[#131B24] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">JSON Profile Export & Import</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Share tuning profiles between ZalithLauncher on Android and desktop Fabric, or reset to defaults.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[38px] rounded-md bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-1.5">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export JSON
              </span>
            </button>
            <button
              type="button"
              onClick={handleApplyJson}
              className="min-h-[38px] rounded-md border border-white/15 bg-[#0B1117] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-white/30 whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-1.5">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Apply Pasted JSON
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDefaults();
                setImportStatus({ type: 'ok', msg: 'Reset all settings to Medium mobile defaults.' });
              }}
              className="min-h-[38px] rounded-md border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Defaults
              </span>
            </button>
          </div>
        </div>
        <textarea
          value={profileJson}
          onChange={(e) => setProfileJson(e.target.value)}
          rows={5}
          aria-label="Better Than Vanilla JSON profile editor"
          className="mt-3 w-full rounded-md border border-white/10 bg-[#0B1117] p-3 font-mono text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
        />
        {importStatus && (
          <p
            role="status"
            className={`mt-2 text-xs ${
              importStatus.type === 'error' ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {importStatus.msg}
          </p>
        )}
      </div>

      {/* Specification Table */}
      <div className="rounded-lg border border-white/10 bg-[#131B24] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex flex-wrap gap-1">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCategoryFilter(opt.id)}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === opt.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-[#0B1117] text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search id or #define..."
              aria-label="Search settings specification"
              className="min-h-[38px] w-full rounded-md border border-white/10 bg-[#0B1117] pl-9 pr-3 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2.5 pr-4 font-medium">ID / Setting</th>
                <th className="py-2.5 pr-4 font-medium">Type & Range</th>
                <th className="py-2.5 pr-3 font-medium">Potato</th>
                <th className="py-2.5 pr-3 font-medium">Low</th>
                <th className="py-2.5 pr-3 font-medium">Medium</th>
                <th className="py-2.5 pr-3 font-medium">High</th>
                <th className="py-2.5 pr-3 font-medium">Ultra</th>
                <th className="py-2.5 pr-3 font-medium">Max</th>
                <th className="py-2.5 pr-3 font-medium text-amber-300">Warning (2x)</th>
                <th className="py-2.5 pr-4 font-medium">Shader #define</th>
                <th className="py-2.5 font-medium">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono tabular-nums">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center font-sans text-slate-400">
                    No settings match &ldquo;{search}&rdquo;. Clear the search box to see all {SETTING_DEFINITIONS.length} controls.
                  </td>
                </tr>
              ) : (
                filtered.map((def) => {
                  const rangeStr =
                    def.type === 'range'
                      ? `${def.min}..${def.max} (def ${def.defaultValue})`
                      : def.type === 'select'
                        ? `enum (def ${def.defaultValue})`
                        : `bool (def ${formatVal(def.defaultValue)})`;
                  const costColor =
                    def.cost === 'high'
                      ? 'text-red-400'
                      : def.cost === 'medium'
                        ? 'text-amber-400'
                        : 'text-emerald-400';

                  return (
                    <tr key={def.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 pr-4 font-sans">
                        <div className="font-medium text-slate-100">{def.label}</div>
                        <div className="font-mono text-[11px] text-slate-400">{def.id}</div>
                      </td>
                      <td className="py-2.5 pr-4 text-slate-300">{rangeStr}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{formatVal(def.presets.potato)}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{formatVal(def.presets.low)}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{formatVal(def.presets.medium)}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{formatVal(def.presets.high)}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{formatVal(def.presets.ultra)}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{formatVal(def.presets.max)}</td>
                      <td className="py-2.5 pr-3 text-amber-300">{formatVal(def.presets.warning)}</td>
                      <td className="py-2.5 pr-4 text-emerald-300">{def.define}</td>
                      <td className={`py-2.5 uppercase ${costColor}`}>{def.cost}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
