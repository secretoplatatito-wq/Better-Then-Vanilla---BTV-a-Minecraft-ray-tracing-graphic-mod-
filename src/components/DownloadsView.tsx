import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Film, FolderOpen, Image as ImageIcon } from 'lucide-react';
import { BtvSettingsState, PresetId } from '../lib/btvConfig';
import {
  CustomHomescreenMedia,
  convertImageFileToPng,
  convertVideoFileToBedrockAnimatedGrid,
} from '../generators/homescreenMedia';
import {
  BTV_MOD_ICON_URL,
  BundleTrackId,
  PackageSummary,
  buildAllPackages,
  createPackageBlob,
  triggerBlobDownload,
} from '../generators/zipExporter';

interface DownloadsViewProps {
  minecraftVersion: string;
  onChangeMinecraftVersion: (version: string) => void;
  preset: PresetId;
  settings: BtvSettingsState;
  promptText: string;
  customMedia?: CustomHomescreenMedia;
  onCustomMediaChange?: (next: CustomHomescreenMedia) => void;
}

export const DownloadsView: React.FC<DownloadsViewProps> = ({
  minecraftVersion,
  onChangeMinecraftVersion,
  preset,
  settings,
  promptText,
  customMedia: externalCustomMedia,
  onCustomMediaChange,
}) => {
  const packages = useMemo(
    () => buildAllPackages(minecraftVersion, preset, settings),
    [minecraftVersion, preset, settings],
  );

  const [selectedTrack, setSelectedTrack] = useState<Exclude<BundleTrackId, 'master'>>('bedrock_addon');
  const [selectedFilePath, setSelectedFilePath] = useState<string>('btv-b/scripts/main.js');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [iconFailed, setIconFailed] = useState(false);
  const [internalCustomMedia, setInternalCustomMedia] = useState<CustomHomescreenMedia>({});
  const customMedia = externalCustomMedia ?? internalCustomMedia;
  const setCustomMedia = (updater: CustomHomescreenMedia | ((prev: CustomHomescreenMedia) => CustomHomescreenMedia)) => {
    const nextVal = typeof updater === 'function' ? updater(customMedia) : updater;
    setInternalCustomMedia(nextVal);
    onCustomMediaChange?.(nextVal);
  };
  const [convertStatus, setConvertStatus] = useState<string>(
    'Pre-loaded: Glowing Purple Eyes MP4 (80-frame 8x10 Aseprite grid), Crimson Eye PNG (1280x720), and BETTER THEN VANILLA title.',
  );
  const [convertError, setConvertError] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);

  const activePackage: PackageSummary = packages[selectedTrack];
  const activeFile =
    activePackage.files.find((f) => f.path === selectedFilePath) ?? activePackage.files[0];

  const handleSelectTrack = (id: Exclude<BundleTrackId, 'master'>) => {
    setSelectedTrack(id);
    setSelectedFilePath(packages[id].files[0].path);
  };

  const handleDownloadTrack = async (pkg: PackageSummary) => {
    setDownloadingId(pkg.id);
    try {
      const blob = await createPackageBlob(pkg.files, pkg.id, customMedia);
      triggerBlobDownload(blob, pkg.filename);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleMp4Upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setConvertError(null);
    setConverting(true);
    try {
      const converted = await convertVideoFileToBedrockAnimatedGrid(file, (_pct, label) => {
        setConvertStatus(`${file.name}: ${label}`);
      });
      setCustomMedia((prev) => ({
        ...prev,
        animatedSheetPng: converted.animatedSheetPng,
        animatedMetaJson: converted.animatedMetaJson,
        frameWidth: converted.frameWidth,
        frameHeight: converted.frameHeight,
        sourceAnimatedName: file.name,
      }));
      setConvertStatus(
        `Ready: "${file.name}" -> ${converted.frameCount} smooth frames (${converted.frameWidth}x${converted.frameHeight} per frame). Click Download btv-homescreen.mcpack!`,
      );
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : 'Failed to convert video.');
    } finally {
      setConverting(false);
      e.target.value = '';
    }
  };

  const handleStaticImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setConvertError(null);
    setConverting(true);
    try {
      const pngBytes = await convertImageFileToPng(file, 1280, 720);
      setCustomMedia((prev) => ({
        ...prev,
        staticBgPng: pngBytes,
        sourceStaticName: file.name,
      }));
      setConvertStatus(`Ready: "${file.name}" transcoded to 1280x720 RGBA PNG for Static PNG Mode.`);
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : 'Failed to convert image.');
    } finally {
      setConverting(false);
      e.target.value = '';
    }
  };

  const handleTitleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setConvertError(null);
    setConverting(true);
    try {
      const pngBytes = await convertImageFileToPng(file);
      setCustomMedia((prev) => ({
        ...prev,
        titlePng: pngBytes,
        sourceTitleName: file.name,
      }));
      setConvertStatus(`Ready: "${file.name}" converted to PNG for top menu title.`);
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : 'Failed to convert title image.');
    } finally {
      setConverting(false);
      e.target.value = '';
    }
  };

  const handleDownloadPrompt = () => {
    const blob = new Blob([promptText], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, 'Better_Than_Vanilla_AI_Studio_Prompt.txt');
  };

  const handleDownloadSyncScript = () => {
    const scriptFile = packages.bedrock_homescreen.files.find((f) => f.path === 'sync_btv_settings.sh');
    if (!scriptFile) return;
    triggerBlobDownload(new Blob([scriptFile.content], { type: 'text/x-shellscript' }), 'sync_btv_settings.sh');
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard may be unavailable in headless environments
    }
  };

  const syncCommand =
    'bash sync_btv_settings.sh "/storage/emulated/0/Android/data/com.mojang.minecraftpe/files/games/com.mojang/resource_packs/btv-homescreen"';

  return (
    <div className="space-y-6">
      {/* Prompt & Version Header Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col justify-between rounded-lg border border-white/10 bg-[#0F0D15] border-[#A78BFA]/15 p-5 lg:col-span-8">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#D08BFF]">
              Downloadable AI Studio Prompt (.txt)
            </div>
            <h2 className="mt-1 break-all text-lg font-semibold text-white sm:break-normal">
              Better_Than_Vanilla_AI_Studio_Prompt.txt
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Includes the complete 3-track engineering specification (ZalithLauncher Java mod,
              Voyager mobile port/ARR patcher, Windows ReShade + DLSS 5 guide, and Bedrock 1.26.66
              PBR + Atmosphere pack) ready to paste or attach in Google AI Studio.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadPrompt}
              className="min-h-[42px] rounded-xl bg-[#A78BFA] px-4 py-2 text-xs font-semibold text-[#050508] transition-colors hover:bg-[#D08BFF] whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-2">
                <Download className="h-4 w-4" aria-hidden="true" />
                Download Prompt .txt
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy(promptText, 'prompt')}
              className="min-h-[42px] rounded-md border border-white/15 bg-[#0B1117] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-white/30 whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-2">
                {copiedId === 'prompt' ? (
                  <Check className="h-4 w-4 text-[#D08BFF]" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                {copiedId === 'prompt' ? 'Copied' : 'Copy Prompt Text'}
              </span>
            </button>
          </div>
        </div>

        <div className="min-w-0 rounded-lg border border-white/10 bg-[#0F0D15] border-[#A78BFA]/15 p-5 lg:col-span-4">
          <label htmlFor="mc-version-input" className="block text-xs font-medium text-slate-300">
            Target Java Version (gradle.properties)
          </label>
          <input
            id="mc-version-input"
            type="text"
            value={minecraftVersion}
            onChange={(e) => onChangeMinecraftVersion(e.target.value)}
            placeholder="26.3"
            className="mt-2 min-h-[42px] w-full rounded-md border border-white/10 bg-[#0B1117] px-3 py-2 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
          <p className="mt-2 text-xs text-slate-400">
            Minecraft <span className="font-mono text-slate-200">1.26.66</span> is a Bedrock
            mobile release. For Java Edition on ZalithLauncher, keep{' '}
            <span className="font-mono text-slate-200">26.3</span> (or change this one variable to
            match your Fabric instance).
          </p>
        </div>
      </div>

      {/* Track Package Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(Object.values(packages) as PackageSummary[]).map((pkg) => {
          const isSelected = selectedTrack === pkg.id;
          const isFeatured = pkg.id === 'bedrock_addon';
          return (
            <div
              key={pkg.id}
              className={`flex min-w-0 flex-col justify-between rounded-lg border p-5 transition-colors ${
                isSelected
                  ? 'border-[#A78BFA]/60 bg-[#161322]'
                  : 'border-white/10 bg-[#0F0D15] border-[#A78BFA]/15'
              }`}
            >
              <div className={isFeatured ? 'flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center' : 'min-w-0'}>
                {isFeatured && (
                  <div className="h-28 w-28 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#0B1117]">
                    {!iconFailed ? (
                      <img
                        src={BTV_MOD_ICON_URL}
                        alt="Better Than Vanilla Minecraft vanilla-textured pack icon"
                        referrerPolicy="no-referrer"
                        onError={() => setIconFailed(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-emerald-950 font-display text-lg font-bold text-emerald-300">
                        BTV
                      </div>
                    )}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs text-slate-400">{pkg.trackLabel}</div>
                  <h3 className="mt-1 break-words text-base font-semibold text-white">{pkg.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-300">{pkg.description}</p>
                  <div className="mt-3 break-all font-mono text-xs text-slate-400 tabular-nums sm:break-normal">
                    {pkg.filename} · {pkg.files.length} files
                    {isFeatured ? ' · +1,315 block & 59 item/particle PBR sets (902 3D normals) + 5 combined repo mods (>= 5 MB total)' : ''}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDownloadTrack(pkg)}
                  disabled={downloadingId === pkg.id}
                  className="min-h-[40px] max-w-full rounded-xl bg-[#A78BFA] px-4 py-2 text-left text-xs font-semibold text-[#050508] transition-colors hover:bg-[#D08BFF] disabled:opacity-60 sm:whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1.5 break-all sm:break-normal">
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{downloadingId === pkg.id ? 'Packaging...' : `Download ${pkg.filename}`}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTrack(pkg.id)}
                  className="min-h-[40px] rounded-md border border-white/15 bg-[#0B1117] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-white/30 whitespace-nowrap shrink-0"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <FolderOpen className="h-4 w-4" aria-hidden="true" />
                    Inspect Files
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Audit Fixes & Graphics Engine Overhaul Summary */}
      <div className="min-w-0 rounded-lg border border-white/10 bg-[#0F0D15] border-[#A78BFA]/15 p-5">
        <div className="text-xs font-medium text-[#D08BFF]">
          Bedrock 1.26.66 Engine Refinement · 3D Normal Relief, Volumetric Water &amp; Mobile Presets
        </div>
        <div className="mt-2 grid grid-cols-1 gap-3 text-sm text-slate-300 md:grid-cols-3">
          <div>
            <div className="font-semibold text-white">902 3D Normals, 59 Item PBRs &amp; 113+ Lights</div>
            <p className="mt-1 text-xs text-slate-400">
              Preserves Mojang&apos;s vanilla textures while adding <span className="font-mono text-slate-200">902</span> DirectX (<span className="font-mono text-slate-200">Y-</span>) 32x32 beveled <span className="font-mono text-slate-200">_normal.tga</span> 3D relief maps, <span className="font-mono text-slate-200">59</span> item/particle PBRs, and leaf SSS from{' '}
              <a
                href="https://github.com/Cubeir/Vanilla-RTX"
                target="_blank"
                rel="noreferrer"
                className="text-emerald-300 underline hover:text-emerald-200"
              >
                Cubeir Vanilla-RTX 1.26.310
              </a>{' '}
              plus <span className="font-mono text-slate-200">113+</span> <span className="font-mono text-slate-200">local_lighting.json</span> blocks (incl. <span className="font-mono text-slate-200">light_block</span> &amp; <span className="font-mono text-slate-200">static_light</span> Jack O&apos;Lanterns).
            </p>
          </div>
          <div>
            <div className="font-semibold text-white">Volumetric Water, Subpack PBR &amp; Caves</div>
            <p className="mt-1 text-xs text-slate-400">
              Combines 4 <span className="font-mono text-slate-200">1.26.0</span> water profiles (<span className="font-mono text-slate-200">137.508°</span> waves) with <span className="font-mono text-slate-200">Water Normals V2</span> <span className="font-mono text-slate-200">volumetric.density.water</span> across 89 biome fogs, <span className="font-mono text-slate-200">reinhard_luminance</span> → ACES color grading, per-subpack <span className="font-mono text-slate-200">pbr/global.json</span> (<span className="font-mono text-slate-200">246..224</span>), dark caves (<span className="font-mono text-slate-200">[24,28,38]</span>), and <span className="font-mono text-slate-200">texel_size</span> 512–4096 shadows.
            </p>
          </div>
          <div>
            <div className="font-semibold text-white">Android Compatibility Audit &amp; Clean Licensing</div>
            <p className="mt-1 text-xs text-slate-400">
              Includes <span className="font-mono text-slate-200">btv-b</span> Performance / Balanced / High Quality / Ultra presets and Android Compatibility Audit. Cleanly adapts <span className="font-mono text-slate-200">Definitive VV</span> &amp; <span className="font-mono text-slate-200">Water Normals V2</span> while excluding <span className="font-mono text-slate-200">PrizmaRTX</span> (unlicensed/stylized) and <span className="font-mono text-slate-200">VulkanCore_P</span> (non-Vulkan/All Rights Reserved). See <span className="font-mono text-slate-200">btv-r/SOURCE_AUDIT_SOURCES_NEW.md</span>.
            </p>
          </div>
        </div>
      </div>

      {/* 1-Tap In-Browser MP4/Image Converter & /storage/emulated/0/btv folder/ Sync */}
      <div className="min-w-0 rounded-lg border border-white/10 bg-[#0F0D15] border-[#A78BFA]/15 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-3xl">
            <div className="text-xs font-medium text-[#D08BFF]">
              btv-homescreen Global Resource · 1-Tap MP4-to-Bedrock Converter &amp; External Storage Sync
            </div>
            <h2 className="mt-1 break-words text-base font-semibold text-white">
              Custom MP4, Static PNG &amp; Title Builder (/storage/emulated/0/btv folder/)
            </h2>
            <p className="mt-1.5 break-words text-sm text-slate-300">
              Minecraft Bedrock JSON UI cannot decode raw <span className="font-mono text-slate-100">.mp4</span> streams natively, so pick any <span className="font-mono text-slate-100">.mp4</span> or image below to auto-compile a GPU-safe <span className="text-white font-medium">Aseprite 2D grid</span> straight into your downloadable <span className="font-mono text-slate-100">.mcpack</span> / <span className="font-mono text-slate-100">.mcaddon</span>—or sync via Termux on Android External Storage.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadSyncScript}
              className="min-h-[38px] rounded-xl bg-[#A78BFA] px-3.5 py-1.5 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF] whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-1.5">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download sync_btv_settings.sh
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy(syncCommand, 'sync_cmd')}
              className="min-h-[38px] rounded-md border border-white/15 bg-[#0B1117] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-white/30 whitespace-nowrap shrink-0"
            >
              {copiedId === 'sync_cmd' ? 'Copied Termux Command' : 'Copy Sync Command'}
            </button>
          </div>
        </div>

        {/* Browser-side MP4 / Image / Title pickers */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-md border border-emerald-500/40 bg-[#0B1117] px-3 py-2 text-xs font-medium text-emerald-300 transition-colors hover:border-emerald-400">
            <Film className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{customMedia.sourceAnimatedName ? `MP4: ${customMedia.sourceAnimatedName}` : 'Pick Any .MP4 / .WebM Video'}</span>
            <input
              type="file"
              accept="video/*,.mp4,.webm,.mov,.mkv"
              disabled={converting}
              onChange={handleMp4Upload}
              className="sr-only"
            />
          </label>
          <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-md border border-white/15 bg-[#0B1117] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-white/30">
            <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{customMedia.sourceStaticName ? `Image: ${customMedia.sourceStaticName}` : 'Pick Static Wallpaper (PNG/JPG)'}</span>
            <input
              type="file"
              accept="image/*"
              disabled={converting}
              onChange={handleStaticImageUpload}
              className="sr-only"
            />
          </label>
          <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-md border border-white/15 bg-[#0B1117] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-white/30">
            <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{customMedia.sourceTitleName ? `Title: ${customMedia.sourceTitleName}` : 'Pick Custom Title Banner (PNG)'}</span>
            <input
              type="file"
              accept="image/*"
              disabled={converting}
              onChange={handleTitleUpload}
              className="sr-only"
            />
          </label>
        </div>

        <div className="mt-3 rounded-md border border-white/10 bg-[#0B1117] px-3 py-2 text-xs text-slate-300">
          {convertStatus}
          {convertError && <div className="mt-1 text-rose-400">{convertError}</div>}
        </div>

        <div className="mt-3 overflow-x-auto rounded-md border border-white/10 bg-[#0B1117] p-3 font-mono text-xs text-slate-300">
          <span className="whitespace-nowrap">{syncCommand}</span>
        </div>
      </div>

      {/* Live Source Code & Manifest Inspector */}
      <div className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-[#0F0D15] border-[#A78BFA]/15">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-white">
            <FileCode2 className="h-4 w-4 shrink-0 text-[#D08BFF]" aria-hidden="true" />
            <span className="break-all sm:break-normal">Package Contents: {activePackage.filename}</span>
          </div>
          {activeFile && (
            <button
              type="button"
              onClick={() => handleCopy(activeFile.content, activeFile.path)}
              className="min-h-[34px] rounded-md border border-white/15 bg-[#0B1117] px-3 py-1 text-xs font-medium text-slate-200 hover:border-white/30 whitespace-nowrap shrink-0"
            >
              {copiedId === activeFile.path ? 'Copied File' : 'Copy File'}
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="min-w-0 max-h-[380px] divide-y divide-white/5 overflow-y-auto border-b border-white/10 bg-[#0E151D] lg:col-span-4 lg:border-b-0 lg:border-r">
            {activePackage.files.map((file) => {
              const selected = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedFilePath(file.path)}
                  className={`block w-full break-all px-4 py-2.5 text-left font-mono text-xs transition-colors ${
                    selected
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {file.path}
                </button>
              );
            })}
          </div>
          <div className="min-w-0 max-h-[380px] overflow-auto bg-[#0B1117] p-4 lg:col-span-8">
            <pre className="font-mono text-xs leading-relaxed text-slate-200">
              <code>{activeFile?.content ?? ''}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
