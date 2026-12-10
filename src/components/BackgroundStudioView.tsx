import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Columns2,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  CustomHomescreenMedia,
  buildAsepriteFlipbookJson,
  convertImageFileToPng,
} from '../generators/homescreenMedia';
import { createPackageBlob, buildAllPackages, triggerBlobDownload } from '../generators/zipExporter';
import { BtvSettingsState, PresetId } from '../lib/btvConfig';
import { resolvePublicAssetUrl } from '../lib/assetUrl';
import {
  AspectRatioOption,
  BackgroundStudioConfig,
  DEFAULT_BACKGROUND_STUDIO_CONFIG,
  FitModeOption,
  FrameOrderOption,
  InspectedBackgroundAsset,
  MaxAtlasDimOption,
  PositionAlignOption,
  RESOLUTION_PRESETS,
  ResolutionPresetId,
  SpriteGridCandidate,
  TargetFpsOption,
  clearPersistedHomescreenState,
  computeAtlasPlan,
  inferSpriteGridCandidates,
  loadPersistedHomescreenState,
  parsePngDimensions,
  savePersistedHomescreenState,
} from '../lib/backgroundStudioEngine';
import { StudioExportOutput, runBackgroundStudioPipeline } from '../lib/backgroundVideoPipeline';

interface BackgroundStudioViewProps {
  preset: PresetId;
  settings: BtvSettingsState;
  customMedia: CustomHomescreenMedia;
  onApplyCustomMedia: (media: CustomHomescreenMedia, statusNote: string) => void;
  onRestoreOriginalMedia: () => void;
  activePackNote: string;
}

type StudioModeTab = 'mp4_creator' | 'homescreen_selector';

export const BackgroundStudioView: React.FC<BackgroundStudioViewProps> = ({
  preset,
  settings,
  customMedia,
  onApplyCustomMedia,
  onRestoreOriginalMedia,
  activePackNote,
}) => {
  const [studioTab, setStudioTab] = useState<StudioModeTab>('mp4_creator');

  // Video Creator State
  const [config, setConfig] = useState<BackgroundStudioConfig>(DEFAULT_BACKGROUND_STUDIO_CONFIG);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [videoName, setVideoName] = useState<string>('No MP4 selected yet');
  const [videoMeta, setVideoMeta] = useState<{ width: number; height: number; duration: number }>({
    width: 1280,
    height: 720,
    duration: 8,
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('Select an MP4 or load the built-in Purple Eyes wallpaper.');
  const [studioError, setStudioError] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<StudioExportOutput | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Interactive Live Preview Player
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentFrameIdx, setCurrentFrameIdx] = useState(0);
  const [splitCompare, setSplitCompare] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);
  const [showTitleOverlay, setShowTitleOverlay] = useState(true);

  // Homescreen Custom Selector State
  const [inspectorFile, setInspectorFile] = useState<InspectedBackgroundAsset | null>(null);
  const [customImageBytes, setCustomImageBytes] = useState<Uint8Array | null>(null);
  const [customImagePreviewUrl, setCustomImagePreviewUrl] = useState<string>('');
  const [customImageName, setCustomImageName] = useState<string>('');
  const [customCompanionJson, setCustomCompanionJson] = useState<string>('');
  const [manualMode, setManualMode] = useState<'static' | 'animated'>('static');
  const [manualCols, setManualCols] = useState<number>(8);
  const [manualRows, setManualRows] = useState<number>(8);
  const [manualFrameCount, setManualFrameCount] = useState<number>(64);
  const [manualDurationMs, setManualDurationMs] = useState<number>(120);
  const [customStatus, setCustomStatus] = useState<string>(
    'Inspect any custom PNG/JPG/WebP + optional companion JSON, or restore original BTV artwork.',
  );
  const [customError, setCustomError] = useState<string | null>(null);
  const [downloadingMcpack, setDownloadingMcpack] = useState(false);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const builtInSampleUrl = resolvePublicAssetUrl(
    'assets/aistudio/bVqSQaljH3-glowing-purple-eyes-live-wallpaper_c4652338.mp4',
  );
  const builtInTitleUrl = resolvePublicAssetUrl('assets/btv_homescreen/title.png');
  const builtInStaticUrl = resolvePublicAssetUrl('assets/btv_homescreen/btv_static_bg.png');

  // Hydrate persisted Homescreen custom image from localStorage on first mount
  useEffect(() => {
    const saved = loadPersistedHomescreenState();
    if (!saved) return;
    setCustomImageName(saved.sourceName);
    setManualMode(saved.mode);
    setManualCols(saved.cols);
    setManualRows(saved.rows);
    setManualFrameCount(saved.frameCount);
    setManualDurationMs(saved.frameDurationMs);
    if (saved.companionMetaJson) setCustomCompanionJson(saved.companionMetaJson);
    if (saved.imageBytes) {
      setCustomImageBytes(saved.imageBytes);
      const url = URL.createObjectURL(new Blob([new Uint8Array(saved.imageBytes)], { type: 'image/png' }));
      setCustomImagePreviewUrl(url);
      setInspectorFile(inferSpriteGridCandidates(saved.width, saved.height, saved.companionMetaJson));
      setCustomStatus(`Restored saved layout for "${saved.sourceName}" (${saved.width}×${saved.height}, ${saved.mode}).`);
    } else {
      setCustomStatus(
        `Saved metadata for "${saved.sourceName}" (${saved.width}×${saved.height}) loaded; re-pick file if binary exceeded localStorage cache limit.`,
      );
    }
  }, []);

  // Revoke transient object URLs safely
  useEffect(() => {
    return () => {
      if (videoUrl.startsWith('blob:')) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    return () => {
      if (customImagePreviewUrl.startsWith('blob:')) URL.revokeObjectURL(customImagePreviewUrl);
    };
  }, [customImagePreviewUrl]);

  const atlasPlan = useMemo(
    () => computeAtlasPlan(config, videoMeta.width, videoMeta.height),
    [config, videoMeta.width, videoMeta.height],
  );

  // Playback timer for animated preview frames
  useEffect(() => {
    if (!exportResult || exportResult.previewFramesUrls.length === 0 || !isPlaying) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const intervalMs = Math.max(16, exportResult.plan.frameDurationMs);
    const id = window.setInterval(() => {
      setCurrentFrameIdx((prev) => {
        const next = prev + 1;
        if (next >= exportResult.previewFramesUrls.length) {
          return config.loop ? 0 : prev;
        }
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [exportResult, isPlaying, config.loop]);

  // Custom Homescreen Selector animated grid ticker
  useEffect(() => {
    if (studioTab !== 'homescreen_selector' || manualMode !== 'animated' || !customImagePreviewUrl || !isPlaying) {
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const id = window.setInterval(() => {
      setCurrentFrameIdx((prev) => (prev + 1) % Math.max(1, manualFrameCount));
    }, Math.max(25, manualDurationMs));
    return () => window.clearInterval(id);
  }, [studioTab, manualMode, customImagePreviewUrl, isPlaying, manualFrameCount, manualDurationMs]);

  const probeVideoSource = (url: string, label: string) => {
    setStudioError(null);
    const probe = document.createElement('video');
    probe.muted = true;
    probe.playsInline = true;
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
      const dur = Number.isFinite(probe.duration) && probe.duration > 0.2 ? probe.duration : 6;
      setVideoMeta({
        width: probe.videoWidth || 1280,
        height: probe.videoHeight || 720,
        duration: dur,
      });
      setConfig((prev) => ({
        ...prev,
        trimStartSec: dur >= 5 ? 1.5 : 0,
        trimEndSec: Number(Math.min(dur, dur >= 5 ? 7.5 : dur).toFixed(2)),
      }));
      setVideoUrl(url);
      setVideoName(label);
      setExportResult(null);
      setProgressLabel(`Loaded "${label}" (${probe.videoWidth}×${probe.videoHeight}, ${dur.toFixed(1)}s). Adjust options and generate.`);
    };
    probe.onerror = () => {
      setStudioError(`Could not load video "${label}". Ensure it uses H.264/HEVC MP4 or WebM.`);
    };
  };

  const handleVideoFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    probeVideoSource(url, file.name);
    e.target.value = '';
  };

  const handleLoadBuiltInSample = () => {
    probeVideoSource(builtInSampleUrl, 'Glowing_Purple_Eyes_Wallpaper.mp4');
  };

  const handleGenerateAnimation = async () => {
    const source = videoUrl || builtInSampleUrl;
    const label = videoUrl ? videoName : 'Glowing_Purple_Eyes_Wallpaper.mp4';
    if (!videoUrl) {
      setVideoUrl(builtInSampleUrl);
      setVideoName(label);
    }

    setStudioError(null);
    setAppliedBanner(null);
    setIsProcessing(true);
    setProgressPct(2);
    setProgressLabel('Initializing background frame worker...');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const output = await runBackgroundStudioPipeline({
        sourceUrl: source,
        sourceName: label,
        config,
        onProgress: (pct, msg) => {
          setProgressPct(pct);
          setProgressLabel(msg);
        },
        signal: controller.signal,
      });
      setExportResult(output);
      setCurrentFrameIdx(0);
      setIsPlaying(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Animation conversion failed.';
      if (message.includes('Cancelled')) {
        setProgressLabel('Conversion cancelled.');
      } else {
        setStudioError(message);
      }
    } finally {
      abortRef.current = null;
      setIsProcessing(false);
    }
  };

  const handleCancelProcessing = () => {
    abortRef.current?.abort();
  };

  const handleApplyVideoExportToHomescreen = () => {
    if (!exportResult) return;
    onApplyCustomMedia(
      {
        ...customMedia,
        ...exportResult.homescreenMedia,
      },
      `Applied ${exportResult.plan.frameWidth}×${exportResult.plan.frameHeight} animated background (${exportResult.plan.outputFrameCount} frames, ${exportResult.atlases.length} atlas sheet${exportResult.atlases.length > 1 ? 's' : ''}) to btv-homescreen.`,
    );
    setAppliedBanner('Applied to btv-homescreen pack! Downloads below and on the Downloads page now embed your custom animation.');
  };

  const handleDownloadStandaloneZip = () => {
    if (!exportResult) return;
    const resTag = RESOLUTION_PRESETS[config.resolutionPreset].shortLabel.replace(/\s+/g, '_');
    triggerBlobDownload(
      exportResult.standaloneZipBlob,
      `BTV_Animated_BG_${resTag}_${config.fps}fps.zip`,
    );
  };

  const handleDownloadHomescreenMcpack = async () => {
    setDownloadingMcpack(true);
    try {
      const mediaForPack =
        studioTab === 'mp4_creator' && exportResult
          ? { ...customMedia, ...exportResult.homescreenMedia }
          : customMedia;
      const pkgs = buildAllPackages('26.3', preset, settings);
      const blob = await createPackageBlob(
        pkgs.bedrock_homescreen.files,
        'bedrock_homescreen',
        mediaForPack,
      );
      triggerBlobDownload(blob, 'btv-homescreen.mcpack');
    } finally {
      setDownloadingMcpack(false);
    }
  };

  // --- Mode 2: Custom Homescreen Background Selector handlers ---
  const handlePickCustomBackgroundImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomError(null);
    setAppliedBanner(null);
    try {
      const rawBytes = new Uint8Array(await file.arrayBuffer());
      const pngBytes =
        file.type === 'image/png' ? rawBytes : await convertImageFileToPng(file);
      const parsedDim = parsePngDimensions(pngBytes);
      let width = parsedDim?.width ?? 0;
      let height = parsedDim?.height ?? 0;

      if (!width || !height) {
        const imgUrl = URL.createObjectURL(new Blob([new Uint8Array(pngBytes)], { type: 'image/png' }));
        const imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error(`Unable to read image "${file.name}".`));
          el.src = imgUrl;
        });
        width = imgEl.naturalWidth;
        height = imgEl.naturalHeight;
        URL.revokeObjectURL(imgUrl);
      }

      const inspected = inferSpriteGridCandidates(width, height, customCompanionJson);
      setInspectorFile(inspected);
      setCustomImageBytes(pngBytes);
      setCustomImageName(file.name);

      if (customImagePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(customImagePreviewUrl);
      }
      setCustomImagePreviewUrl(URL.createObjectURL(new Blob([new Uint8Array(pngBytes)], { type: 'image/png' })));

      if (inspected.companionGrid) {
        setManualMode('animated');
        setManualCols(inspected.companionGrid.cols);
        setManualRows(inspected.companionGrid.rows);
        setManualFrameCount(inspected.companionGrid.frameCount);
        setManualDurationMs(inspected.companionGrid.frameDurationMs);
      } else if (!inspected.isLikelyStaticSingleImage && inspected.gridCandidates[0]) {
        const first = inspected.gridCandidates[0];
        setManualMode('animated');
        setManualCols(first.cols);
        setManualRows(first.rows);
        setManualFrameCount(first.frameCount);
        setManualDurationMs(first.frameDurationMs);
      } else {
        setManualMode('static');
      }

      setCustomStatus(
        `Inspected "${file.name}" (${width}×${height} px). Detected default layout: ${
          inspected.detectedMode === 'static' ? 'Static Single Wallpaper' : 'Animated Sprite Atlas'
        }. You can adjust layout controls manually below.`,
      );
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'Unsupported image file.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePickCompanionJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomError(null);
    try {
      const text = await file.text();
      setCustomCompanionJson(text);
      if (inspectorFile) {
        const updated = inferSpriteGridCandidates(inspectorFile.width, inspectorFile.height, text);
        setInspectorFile(updated);
        if (updated.companionGrid) {
          setManualMode('animated');
          setManualCols(updated.companionGrid.cols);
          setManualRows(updated.companionGrid.rows);
          setManualFrameCount(updated.companionGrid.frameCount);
          setManualDurationMs(updated.companionGrid.frameDurationMs);
          setCustomStatus(
            `Applied companion JSON "${file.name}": ${updated.companionGrid.cols}×${updated.companionGrid.rows} (${updated.companionGrid.frameCount} frames @ ${updated.companionGrid.frameDurationMs}ms).`,
          );
        }
      }
    } catch {
      setCustomError(`Could not read JSON file "${file.name}".`);
    } finally {
      e.target.value = '';
    }
  };

  const applyCandidateGrid = (cand: SpriteGridCandidate) => {
    setManualMode('animated');
    setManualCols(cand.cols);
    setManualRows(cand.rows);
    setManualFrameCount(cand.frameCount);
    setManualDurationMs(cand.frameDurationMs);
  };

  const handleApplySelectedHomescreenBackground = () => {
    if (!customImageBytes || !inspectorFile) {
      setCustomError('Pick an image file first before applying to btv-homescreen.');
      return;
    }

    if (manualMode === 'static') {
      const nextMedia: CustomHomescreenMedia = {
        ...customMedia,
        staticBgPng: customImageBytes,
        sourceStaticName: customImageName,
        mode: 'static',
      };
      savePersistedHomescreenState({
        mode: 'static',
        sourceName: customImageName,
        width: inspectorFile.width,
        height: inspectorFile.height,
        cols: 1,
        rows: 1,
        frameCount: 1,
        frameDurationMs: 100,
        imageBytes: customImageBytes,
      });
      onApplyCustomMedia(
        nextMedia,
        `Active Static Wallpaper: ${customImageName} (${inspectorFile.width}×${inspectorFile.height}).`,
      );
      setAppliedBanner('Static PNG wallpaper saved and linked to btv-homescreen (Static PNG subpack).');
      return;
    }

    const frameW = Math.max(16, Math.floor(inspectorFile.width / Math.max(1, manualCols)));
    const frameH = Math.max(16, Math.floor(inspectorFile.height / Math.max(1, manualRows)));
    const metaJson =
      customCompanionJson.trim().length > 0 && inspectorFile.companionGrid
        ? customCompanionJson
        : buildAsepriteFlipbookJson({
            frameWidth: frameW,
            frameHeight: frameH,
            cols: manualCols,
            frameCount: manualFrameCount,
            frameDurationMs: manualDurationMs,
            sheetWidth: inspectorFile.width,
            sheetHeight: inspectorFile.height,
          });

    const nextMedia: CustomHomescreenMedia = {
      ...customMedia,
      animatedSheetPng: customImageBytes,
      animatedMetaJson: metaJson,
      frameWidth: frameW,
      frameHeight: frameH,
      frameCount: manualFrameCount,
      cols: manualCols,
      rows: manualRows,
      frameDurationMs: manualDurationMs,
      sourceAnimatedName: customImageName,
      mode: 'animated',
    };

    savePersistedHomescreenState({
      mode: 'animated',
      sourceName: customImageName,
      width: inspectorFile.width,
      height: inspectorFile.height,
      cols: manualCols,
      rows: manualRows,
      frameCount: manualFrameCount,
      frameDurationMs: manualDurationMs,
      imageBytes: customImageBytes,
      companionMetaJson: metaJson,
    });

    onApplyCustomMedia(
      nextMedia,
      `Active Sprite Sheet: ${customImageName} (${manualCols}×${manualRows}, ${manualFrameCount} frames).`,
    );
    setAppliedBanner('Custom animated sprite sheet saved and linked to btv-homescreen!');
  };

  const handleRestoreOriginal = () => {
    clearPersistedHomescreenState();
    setCustomImageBytes(null);
    setCustomImagePreviewUrl('');
    setCustomImageName('');
    setInspectorFile(null);
    setCustomCompanionJson('');
    setExportResult(null);
    setAppliedBanner(null);
    onRestoreOriginalMedia();
    setCustomStatus('Restored built-in BTV Crimson Eye static PNG + 80-frame Glowing Purple Eyes animation + BETTER THEN VANILLA title.');
  };

  const handleTitleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const pngBytes = await convertImageFileToPng(file);
      onApplyCustomMedia(
        { ...customMedia, titlePng: pngBytes, sourceTitleName: file.name },
        `Updated menu title banner to "${file.name}".`,
      );
      setAppliedBanner(`Updated top title banner to "${file.name}".`);
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'Failed to load title PNG.');
    } finally {
      e.target.value = '';
    }
  };

  // Current preview media url
  const activeProcessedUrl = exportResult?.previewFramesUrls[currentFrameIdx] ?? '';
  const activeOriginalUrl = exportResult?.originalPreviewUrls[currentFrameIdx] ?? '';

  // For Custom Homescreen Sprite Sheet preview cell slicing
  const customCol = currentFrameIdx % Math.max(1, manualCols);
  const customRow = Math.floor(currentFrameIdx / Math.max(1, manualCols));

  return (
    <div className="space-y-6">
      {/* Studio Mode Switcher */}
      <div className="btv-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white [text-wrap:balance] sm:text-2xl">
              Animated Background Studio &amp; Custom Homescreen Builder
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Convert MP4/WebM wallpapers into multi-resolution sprite atlases (512p–4K UHD · 30–120 FPS) or inspect &amp; bind custom PNG backgrounds for <span className="font-mono text-[#A78BFA]">btv-homescreen</span>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStudioTab('mp4_creator')}
              aria-pressed={studioTab === 'mp4_creator'}
              className={`min-h-[42px] rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                studioTab === 'mp4_creator'
                  ? 'bg-[#A78BFA] text-[#050508]'
                  : 'border border-[#A78BFA]/20 bg-[#161322] text-slate-200 hover:border-[#A78BFA]/50'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Film className="h-4 w-4" aria-hidden="true" />
                MP4 → Animated Studio
              </span>
            </button>
            <button
              type="button"
              onClick={() => setStudioTab('homescreen_selector')}
              aria-pressed={studioTab === 'homescreen_selector'}
              className={`min-h-[42px] rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                studioTab === 'homescreen_selector'
                  ? 'bg-[#A78BFA] text-[#050508]'
                  : 'border border-[#A78BFA]/20 bg-[#161322] text-slate-200 hover:border-[#A78BFA]/50'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                Custom Homescreen Selector
              </span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#A78BFA]/15 bg-[#050508] px-4 py-3 text-xs text-slate-300">
          <span className="truncate">{activePackNote}</span>
          <button
            type="button"
            onClick={handleRestoreOriginal}
            className="min-h-[34px] rounded-lg border border-white/15 px-3 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-[#A78BFA]/50 hover:text-white whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restore Original BTV Background
            </span>
          </button>
        </div>
      </div>

      {appliedBanner && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#22D3EE]/35 bg-[#161322] px-5 py-3.5 text-sm text-cyan-200"
        >
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
            {appliedBanner}
          </span>
          <button
            type="button"
            onClick={handleDownloadHomescreenMcpack}
            disabled={downloadingMcpack}
            className="min-h-[38px] rounded-xl bg-[#A78BFA] px-4 py-1.5 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF] whitespace-nowrap shrink-0"
          >
            {downloadingMcpack ? 'Packaging .mcpack...' : 'Download btv-homescreen.mcpack'}
          </button>
        </div>
      )}

      {studioTab === 'mp4_creator' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Live Player & Export Preview */}
          <div className="space-y-4 lg:col-span-7">
            <div className="btv-card overflow-hidden">
              {/* Preview Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#A78BFA]/15 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="min-h-[38px] rounded-xl bg-[#161322] px-3.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-[#1E1A2E]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {isPlaying ? 'Pause' : 'Play'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, oledBlackPreview: !c.oledBlackPreview }))}
                    aria-pressed={config.oledBlackPreview}
                    className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                      config.oledBlackPreview
                        ? 'border-[#A78BFA]/60 bg-[#A78BFA]/15 text-[#D08BFF]'
                        : 'border-white/10 bg-[#0F0D15] text-slate-300'
                    }`}
                  >
                    OLED #000000
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTitleOverlay((t) => !t)}
                    aria-pressed={showTitleOverlay}
                    className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                      showTitleOverlay
                        ? 'border-[#60A5FA]/50 bg-[#60A5FA]/15 text-sky-200'
                        : 'border-white/10 bg-[#0F0D15] text-slate-300'
                    }`}
                  >
                    Menu Title Overlay
                  </button>
                  {exportResult && (
                    <button
                      type="button"
                      onClick={() => setSplitCompare((s) => !s)}
                      aria-pressed={splitCompare}
                      className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                        splitCompare
                          ? 'border-[#22D3EE]/50 bg-[#22D3EE]/15 text-cyan-200'
                          : 'border-white/10 bg-[#0F0D15] text-slate-300'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Columns2 className="h-3.5 w-3.5" />
                        Original vs Output
                      </span>
                    </button>
                  )}
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  {exportResult
                    ? `Frame ${currentFrameIdx + 1}/${exportResult.previewFramesUrls.length} · ${exportResult.plan.effectiveFps} FPS`
                    : `${atlasPlan.frameWidth}×${atlasPlan.frameHeight} · ${atlasPlan.outputFrameCount} frames`}
                </span>
              </div>

              {/* Viewport */}
              <div
                className={`relative flex aspect-video w-full items-center justify-center overflow-hidden ${
                  config.oledBlackPreview ? 'bg-[#000000]' : 'bg-[#0F0D15]'
                }`}
              >
                {exportResult && activeProcessedUrl ? (
                  <div className="relative h-full w-full">
                    {splitCompare && activeOriginalUrl ? (
                      <>
                        <img
                          src={activeOriginalUrl}
                          alt="Original MP4 frame"
                          className="h-full w-full object-contain"
                        />
                        <div
                          className="absolute inset-0 overflow-hidden"
                          style={{ clipPath: `inset(0 0 0 ${splitPercent}%)` }}
                        >
                          <img
                            src={activeProcessedUrl}
                            alt="Processed BTV output frame"
                            className={`h-full w-full ${
                              config.fitMode === 'cover' ? 'object-cover' : 'object-contain'
                            }`}
                          />
                        </div>
                        <div
                          className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#D08BFF]"
                          style={{ left: `${splitPercent}%` }}
                        />
                      </>
                    ) : (
                      <img
                        src={activeProcessedUrl}
                        alt="Generated animated frame preview"
                        className={`h-full w-full ${
                          config.fitMode === 'cover' ? 'object-cover' : 'object-contain'
                        } ${
                          config.position === 'top'
                            ? 'object-top'
                            : config.position === 'bottom'
                              ? 'object-bottom'
                              : 'object-center'
                        }`}
                      />
                    )}
                  </div>
                ) : videoUrl ? (
                  <video
                    src={videoUrl}
                    autoPlay={isPlaying}
                    loop={config.loop}
                    muted
                    playsInline
                    className={`h-full w-full ${
                      config.fitMode === 'cover' ? 'object-cover' : 'object-contain'
                    }`}
                  />
                ) : (
                  <img
                    src={builtInStaticUrl}
                    alt="Default BTV Crimson Eye homescreen artwork"
                    className="h-full w-full object-cover opacity-85"
                  />
                )}

                {showTitleOverlay && (
                  <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center px-6">
                    <img
                      src={builtInTitleUrl}
                      alt="BETTER THEN VANILLA menu banner"
                      className="max-h-12 w-auto drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)] sm:max-h-14"
                    />
                  </div>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 py-3 text-xs text-slate-200">
                  <span className="truncate font-medium">
                    {videoUrl ? videoName : 'Default BTV Wallpaper · Load MP4 or Built-In Sample'}
                  </span>
                  <span className="font-mono tabular-nums text-[#A78BFA]">
                    {atlasPlan.frameWidth}×{atlasPlan.frameHeight} · {atlasPlan.atlases.length} Atlas{atlasPlan.atlases.length > 1 ? 'es' : ''} · {atlasPlan.vramMb} MB VRAM
                  </span>
                </div>
              </div>

              {/* Scrubber or Split Controls */}
              {exportResult && exportResult.previewFramesUrls.length > 1 && (
                <div className="space-y-2 border-t border-[#A78BFA]/15 bg-[#161322] px-4 py-3">
                  <label className="flex items-center gap-3 text-xs text-slate-300">
                    <span className="w-20 shrink-0">Scrub Frame</span>
                    <input
                      type="range"
                      min={0}
                      max={exportResult.previewFramesUrls.length - 1}
                      value={currentFrameIdx}
                      onChange={(e) => {
                        setIsPlaying(false);
                        setCurrentFrameIdx(Number(e.target.value));
                      }}
                      aria-label="Scrub animated background frame"
                      className="w-full cursor-pointer"
                    />
                    <span className="w-16 text-right font-mono tabular-nums">
                      #{currentFrameIdx + 1}
                    </span>
                  </label>
                  {splitCompare && (
                    <label className="flex items-center gap-3 text-xs text-slate-300">
                      <span className="w-20 shrink-0">Split Position</span>
                      <input
                        type="range"
                        min={10}
                        max={90}
                        value={splitPercent}
                        onChange={(e) => setSplitPercent(Number(e.target.value))}
                        aria-label="Original vs processed comparison split"
                        className="w-full cursor-pointer"
                      />
                      <span className="w-16 text-right font-mono tabular-nums">{splitPercent}%</span>
                    </label>
                  )}
                </div>
              )}
            </div>

            {/* Bedrock Atlas Plan & Honest Warnings */}
            <div className="btv-card p-5 space-y-3">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-slate-400">Output Frame</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-white">
                    {atlasPlan.frameWidth}×{atlasPlan.frameHeight}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Target Rate</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#A78BFA]">
                    {atlasPlan.effectiveFps} FPS ({atlasPlan.frameDurationMs}ms)
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Atlas Sheets</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-white">
                    {atlasPlan.atlases.length} ({atlasPlan.colsPerAtlas}×{atlasPlan.rowsPerAtlas}/sheet)
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Estimated VRAM</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-sky-300">
                    {atlasPlan.vramMb} MB RGBA
                  </div>
                </div>
              </div>

              {atlasPlan.bedrockWarnings.length > 0 && (
                <div className="rounded-2xl border border-amber-400/35 bg-amber-950/25 p-3.5 text-xs leading-relaxed text-amber-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Minecraft Bedrock Mobile Technical Notice
                  </div>
                  {atlasPlan.bedrockWarnings.map((warn, i) => (
                    <p key={i}>{warn}</p>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: MP4 Studio Controls */}
          <div className="space-y-4 lg:col-span-5">
            <div className="btv-card p-5 space-y-4">
              <div className="flex flex-wrap gap-2.5">
                <label className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#A78BFA] px-4 py-2 text-xs font-semibold text-[#050508] transition-colors hover:bg-[#D08BFF]">
                  <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Pick MP4 / WebM</span>
                  <input
                    type="file"
                    accept="video/*,.mp4,.webm,.mov,.mkv"
                    onChange={handleVideoFilePick}
                    disabled={isProcessing}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleLoadBuiltInSample}
                  disabled={isProcessing}
                  className="min-h-[44px] rounded-xl border border-[#A78BFA]/30 bg-[#161322] px-4 py-2 text-xs font-medium text-slate-100 hover:border-[#A78BFA]/60 disabled:opacity-50"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#D08BFF]" aria-hidden="true" />
                    Load Purple Eyes MP4
                  </span>
                </button>
              </div>

              {/* Resolution & FPS */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs text-slate-300">
                  <span className="font-medium">Resolution Target</span>
                  <select
                    value={config.resolutionPreset}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, resolutionPreset: e.target.value as ResolutionPresetId }))
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white focus:border-[#A78BFA] focus:outline-none"
                  >
                    {Object.values(RESOLUTION_PRESETS).map((rp) => (
                      <option key={rp.id} value={rp.id}>
                        {rp.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs text-slate-300">
                  <span className="font-medium">Target Frame Rate</span>
                  <select
                    value={config.fps}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, fps: Number(e.target.value) as TargetFpsOption }))
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white focus:border-[#A78BFA] focus:outline-none"
                  >
                    <option value={30}>30 FPS (Balanced Mobile)</option>
                    <option value={60}>60 FPS (Smooth Bedrock)</option>
                    <option value={90}>90 FPS (High Export Metadata)</option>
                    <option value={120}>120 FPS (Max Frame Export)</option>
                  </select>
                </label>
              </div>

              {/* Aspect, Order, Fit, Position */}
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs text-slate-300">
                  <span className="font-medium">Aspect Ratio</span>
                  <select
                    value={config.aspectRatio}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, aspectRatio: e.target.value as AspectRatioOption }))
                    }
                    className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white focus:border-[#A78BFA] focus:outline-none"
                  >
                    <option value="original">Original ({videoMeta.width}:{videoMeta.height})</option>
                    <option value="16:9">16:9 Widescreen</option>
                    <option value="21:9">21:9 Ultrawide</option>
                    <option value="16:10">16:10 Tablet</option>
                    <option value="9:16">9:16 Portrait</option>
                  </select>
                </label>

                <label className="block text-xs text-slate-300">
                  <span className="font-medium">Frame Order</span>
                  <select
                    value={config.frameOrder}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, frameOrder: e.target.value as FrameOrderOption }))
                    }
                    className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white focus:border-[#A78BFA] focus:outline-none"
                  >
                    <option value="forward">Forward Loop</option>
                    <option value="reverse">Reverse</option>
                    <option value="pingpong">Ping-Pong Seamless</option>
                  </select>
                </label>

                <label className="block text-xs text-slate-300">
                  <span className="font-medium">Crop / Scale Fit</span>
                  <select
                    value={config.fitMode}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, fitMode: e.target.value as FitModeOption }))
                    }
                    className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white focus:border-[#A78BFA] focus:outline-none"
                  >
                    <option value="cover">Cover Fill (Full Screen)</option>
                    <option value="contain">Contain (No Crop)</option>
                  </select>
                </label>

                <label className="block text-xs text-slate-300">
                  <span className="font-medium">Atlas Size Limit</span>
                  <select
                    value={config.maxAtlasDim}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        maxAtlasDim: Number(e.target.value) as MaxAtlasDimOption,
                      }))
                    }
                    className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white focus:border-[#A78BFA] focus:outline-none"
                  >
                    <option value={4096}>4096 px (Android GPU Safe)</option>
                    <option value={8192}>8192 px (Desktop High VRAM)</option>
                  </select>
                </label>
              </div>

              {/* Numeric Sliders */}
              <div className="space-y-3 border-t border-white/10 pt-3">
                <label className="flex items-center justify-between gap-3 text-xs text-slate-300">
                  <span className="w-28 shrink-0">Keyframes: <strong className="font-mono tabular-nums text-white">{config.frameCount}</strong></span>
                  <input
                    type="range"
                    min={8}
                    max={96}
                    step={4}
                    value={config.frameCount}
                    onChange={(e) => setConfig((c) => ({ ...c, frameCount: Number(e.target.value) }))}
                    className="w-full cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 text-xs text-slate-300">
                  <span className="w-28 shrink-0">Speed: <strong className="font-mono tabular-nums text-white">{config.playbackSpeed.toFixed(2)}×</strong></span>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={config.playbackSpeed}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, playbackSpeed: Number(e.target.value) }))
                    }
                    className="w-full cursor-pointer"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs text-slate-300">
                    <span>Trim Start (s)</span>
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, videoMeta.duration - 0.5)}
                      step={0.1}
                      value={config.trimStartSec}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, trimStartSec: Math.max(0, Number(e.target.value)) }))
                      }
                      className="mt-1 min-h-[38px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 font-mono text-xs text-white"
                    />
                  </label>
                  <label className="block text-xs text-slate-300">
                    <span>Trim End (s)</span>
                    <input
                      type="number"
                      min={0.2}
                      max={videoMeta.duration}
                      step={0.1}
                      value={config.trimEndSec}
                      onChange={(e) =>
                        setConfig((c) => ({
                          ...c,
                          trimEndSec: Math.max(c.trimStartSec + 0.2, Number(e.target.value)),
                        }))
                      }
                      className="mt-1 min-h-[38px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 font-mono text-xs text-white"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.loop}
                      onChange={(e) => setConfig((c) => ({ ...c, loop: e.target.checked }))}
                      className="h-4 w-4 accent-[#A78BFA]"
                    />
                    <span>Seamless Loop</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.includeFrameSequence}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, includeFrameSequence: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#A78BFA]"
                    />
                    <span>Include Individual PNG Frames</span>
                  </label>
                </div>

                <label className="flex items-center justify-between gap-3 text-xs text-slate-300">
                  <span>Alignment</span>
                  <select
                    value={config.position}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, position: e.target.value as PositionAlignOption }))
                    }
                    className="min-h-[36px] rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white"
                  >
                    <option value="center">Center</option>
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                  </select>
                </label>
              </div>

              {/* Execute / Cancel */}
              <div className="space-y-3 border-t border-white/10 pt-3">
                {!isProcessing ? (
                  <button
                    type="button"
                    onClick={handleGenerateAnimation}
                    className="min-h-[46px] w-full rounded-xl bg-[#A78BFA] px-4 py-2.5 text-sm font-semibold text-[#050508] transition-colors hover:bg-[#D08BFF]"
                  >
                    Generate Animated Sprite Atlas &amp; Bundle
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 rounded-xl border border-[#A78BFA]/30 bg-[#050508] p-2.5">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full bg-[#A78BFA] transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <div className="mt-1.5 text-xs text-slate-300 tabular-nums">
                        {progressPct}% · {progressLabel}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelProcessing}
                      aria-label="Cancel background worker"
                      className="min-h-[44px] rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-900/40"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {!isProcessing && (
                  <p className="text-xs text-slate-400">{progressLabel}</p>
                )}

                {studioError && (
                  <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
                    {studioError}
                  </div>
                )}

                {exportResult && (
                  <div className="grid grid-cols-1 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleApplyVideoExportToHomescreen}
                      className="min-h-[42px] rounded-xl bg-[#60A5FA] px-4 py-2 text-xs font-semibold text-[#050508] hover:bg-sky-300"
                    >
                      Apply Output to BTV Homescreen Pack
                    </button>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={handleDownloadStandaloneZip}
                        className="min-h-[40px] rounded-xl border border-[#A78BFA]/30 bg-[#161322] px-3 py-2 text-xs font-medium text-white hover:border-[#A78BFA]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Download className="h-3.5 w-3.5" />
                          Studio Bundle (.zip)
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadHomescreenMcpack}
                        disabled={downloadingMcpack}
                        className="min-h-[40px] rounded-xl border border-[#A78BFA]/30 bg-[#161322] px-3 py-2 text-xs font-medium text-white hover:border-[#A78BFA]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5" />
                          {downloadingMcpack ? 'Building...' : 'btv-homescreen.mcpack'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Mode 2: BTV Global Resource Homescreen — Custom Background Selector */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="btv-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#A78BFA]/15 px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                  <Sliders className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                  <span>
                    {inspectorFile
                      ? `${customImageName} · ${inspectorFile.width}×${inspectorFile.height} px (${manualMode === 'static' ? 'Static Wallpaper' : `${manualCols}×${manualRows} Animated Grid`})`
                      : 'Built-In BTV Homescreen Preview'}
                  </span>
                </div>
                {manualMode === 'animated' && customImagePreviewUrl && (
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="min-h-[34px] rounded-lg border border-white/15 bg-[#161322] px-3 py-1 text-xs text-slate-100"
                  >
                    {isPlaying ? 'Pause Grid' : 'Play Grid'}
                  </button>
                )}
              </div>

              <div className="relative aspect-video w-full overflow-hidden bg-[#000000]">
                {customImagePreviewUrl ? (
                  manualMode === 'static' ? (
                    <img
                      src={customImagePreviewUrl}
                      alt={`Custom wallpaper preview: ${customImageName}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className="h-full w-full bg-no-repeat"
                      style={{
                        backgroundImage: `url("${customImagePreviewUrl}")`,
                        backgroundSize: `${Math.max(1, manualCols) * 100}% ${Math.max(1, manualRows) * 100}%`,
                        backgroundPosition: `${
                          manualCols > 1 ? (customCol / (manualCols - 1)) * 100 : 0
                        }% ${manualRows > 1 ? (customRow / (manualRows - 1)) * 100 : 0}%`,
                      }}
                    />
                  )
                ) : (
                  <img
                    src={builtInStaticUrl}
                    alt="Default BTV Crimson Eye static menu artwork"
                    className="h-full w-full object-cover"
                  />
                )}

                <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center px-6">
                  <img
                    src={builtInTitleUrl}
                    alt="BETTER THEN VANILLA title overlay"
                    className="max-h-12 w-auto drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)] sm:max-h-14"
                  />
                </div>
              </div>
            </div>

            {/* Android External Storage Honesty Box */}
            <div className="btv-card p-5 text-xs leading-relaxed text-slate-300 space-y-2">
              <div className="font-semibold text-white">
                How Android External Storage Sync &amp; Browser Sandboxing Work
              </div>
              <p>
                Web browsers cannot directly overwrite folders inside <span className="font-mono text-slate-100">/storage/emulated/0/Android/data/com.mojang.minecraftpe/</span> due to Android Scoped Storage security. Pick your PNG/JPG/WebP or sprite atlas here, inspect &amp; verify its layout, and export an updated <span className="font-mono text-[#A78BFA]">btv-homescreen.mcpack</span>—or run <span className="font-mono text-slate-100">sync_btv_settings.sh</span> in Termux from <span className="font-mono text-slate-100">/storage/emulated/0/btv folder/</span>.
              </p>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="btv-card p-5 space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#A78BFA] px-3 py-2 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF]">
                  <ImageIcon className="h-4 w-4 shrink-0" />
                  <span>Select Image / Atlas</span>
                  <input
                    type="file"
                    accept="image/*,.png,.jpg,.jpeg,.webp"
                    onChange={handlePickCustomBackgroundImage}
                    className="sr-only"
                  />
                </label>

                <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#A78BFA]/25 bg-[#161322] px-3 py-2 text-xs font-medium text-slate-100 hover:border-[#A78BFA]/60">
                  <Upload className="h-4 w-4 shrink-0" />
                  <span>Companion .json (Opt.)</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handlePickCompanionJson}
                    className="sr-only"
                  />
                </label>
              </div>

              <label className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#050508] px-3 py-2 text-xs font-medium text-slate-200 hover:border-[#A78BFA]/50">
                <Sparkles className="h-4 w-4 text-[#D08BFF]" />
                <span>{customMedia.sourceTitleName ? `Title: ${customMedia.sourceTitleName}` : 'Optional: Replace Menu Title Logo (PNG)'}</span>
                <input type="file" accept="image/*" onChange={handleTitleFilePick} className="sr-only" />
              </label>

              {/* Layout Selector */}
              <div className="space-y-3 border-t border-white/10 pt-3">
                <div className="text-xs font-semibold text-white">Layout Interpretation</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setManualMode('static')}
                    aria-pressed={manualMode === 'static'}
                    className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold ${
                      manualMode === 'static'
                        ? 'border-[#A78BFA] bg-[#A78BFA]/20 text-white'
                        : 'border-white/10 bg-[#050508] text-slate-300'
                    }`}
                  >
                    Static Wallpaper
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualMode('animated')}
                    aria-pressed={manualMode === 'animated'}
                    className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold ${
                      manualMode === 'animated'
                        ? 'border-[#A78BFA] bg-[#A78BFA]/20 text-white'
                        : 'border-white/10 bg-[#050508] text-slate-300'
                    }`}
                  >
                    Animated Sprite Grid
                  </button>
                </div>

                {inspectorFile && inspectorFile.gridCandidates.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-400">Detected Exact Divisor Layouts:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {inspectorFile.gridCandidates.slice(0, 4).map((cand, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => applyCandidateGrid(cand)}
                          className="min-h-[32px] rounded-lg border border-[#A78BFA]/25 bg-[#161322] px-2.5 py-1 font-mono text-xs text-slate-200 hover:border-[#A78BFA]"
                        >
                          {cand.cols}×{cand.rows} ({cand.frameWidth}×{cand.frameHeight})
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {manualMode === 'animated' && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <label className="block text-xs text-slate-300">
                      <span>Columns</span>
                      <input
                        type="number"
                        min={1}
                        max={32}
                        value={manualCols}
                        onChange={(e) => {
                          const v = Math.max(1, Number(e.target.value));
                          setManualCols(v);
                          setManualFrameCount(v * manualRows);
                        }}
                        className="mt-1 min-h-[38px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 font-mono text-xs text-white"
                      />
                    </label>
                    <label className="block text-xs text-slate-300">
                      <span>Rows</span>
                      <input
                        type="number"
                        min={1}
                        max={32}
                        value={manualRows}
                        onChange={(e) => {
                          const v = Math.max(1, Number(e.target.value));
                          setManualRows(v);
                          setManualFrameCount(manualCols * v);
                        }}
                        className="mt-1 min-h-[38px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 font-mono text-xs text-white"
                      />
                    </label>
                    <label className="block text-xs text-slate-300">
                      <span>Frame Count</span>
                      <input
                        type="number"
                        min={1}
                        max={manualCols * manualRows}
                        value={manualFrameCount}
                        onChange={(e) =>
                          setManualFrameCount(
                            Math.max(1, Math.min(manualCols * manualRows, Number(e.target.value))),
                          )
                        }
                        className="mt-1 min-h-[38px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 font-mono text-xs text-white"
                      />
                    </label>
                    <label className="block text-xs text-slate-300">
                      <span>Frame Delay (ms)</span>
                      <input
                        type="number"
                        min={20}
                        max={1000}
                        step={10}
                        value={manualDurationMs}
                        onChange={(e) =>
                          setManualDurationMs(Math.max(20, Number(e.target.value)))
                        }
                        className="mt-1 min-h-[38px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 font-mono text-xs text-white"
                      />
                    </label>
                  </div>
                )}

                {inspectorFile && inspectorFile.warnings.length > 0 && (
                  <div className="rounded-xl border border-amber-500/35 bg-amber-950/25 p-3 text-xs text-amber-200">
                    {inspectorFile.warnings.join(' ')}
                  </div>
                )}

                <div className="rounded-xl border border-white/10 bg-[#050508] p-3 text-xs text-slate-300">
                  {customStatus}
                </div>

                {customError && (
                  <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
                    {customError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleApplySelectedHomescreenBackground}
                    className="min-h-[42px] rounded-xl bg-[#A78BFA] px-4 py-2 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF]"
                  >
                    Apply to BTV Homescreen Pack
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadHomescreenMcpack}
                    disabled={downloadingMcpack}
                    className="min-h-[42px] rounded-xl border border-[#A78BFA]/30 bg-[#161322] px-4 py-2 text-xs font-medium text-white hover:border-[#A78BFA]"
                  >
                    {downloadingMcpack ? 'Packaging...' : 'Download btv-homescreen.mcpack'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
