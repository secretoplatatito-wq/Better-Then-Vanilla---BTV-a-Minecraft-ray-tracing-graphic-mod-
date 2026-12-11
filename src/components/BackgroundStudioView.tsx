import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Columns2,
  Download,
  FileJson,
  Film,
  FolderArchive,
  Image as ImageIcon,
  Layers,
  Paintbrush,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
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
import { generateBedrockBinaryAssets } from '../generators/bedrockTextures';
import {
  buildAllPackages,
  createPackageBlob,
  triggerBlobDownload,
} from '../generators/zipExporter';
import { generateBedrockHomescreenFiles } from '../generators/pcAndBedrockFiles';
import { BtvSettingsState, PresetId } from '../lib/btvConfig';
import { resolvePublicAssetUrl } from '../lib/assetUrl';
import {
  AspectRatioOption,
  BackgroundStudioConfig,
  DEFAULT_BACKGROUND_STUDIO_CONFIG,
  FitModeOption,
  FrameOrderOption,
  FrameSamplingOption,
  InspectedBackgroundAsset,
  MaxAtlasDimOption,
  PositionAlignOption,
  QualityPresetId,
  RESOLUTION_PRESETS,
  ResolutionPresetId,
  SpriteGridCandidate,
  TargetFpsOption,
  VIDEO_QUALITY_PRESETS,
  clearPersistedHomescreenState,
  computeAtlasPlan,
  inferSpriteGridCandidates,
  loadPersistedHomescreenState,
  parsePngDimensions,
  savePersistedHomescreenState,
} from '../lib/backgroundStudioEngine';
import { StudioExportOutput, runBackgroundStudioPipeline } from '../lib/backgroundVideoPipeline';
import {
  BACKGROUND_CATEGORIES,
  BTV_HOMESCREEN_CAPABILITY_MATRIX,
  BUILTIN_LIBRARY_CATALOG,
  BackgroundCategory,
  BtvHomescreenConfigV1,
  DEFAULT_UI_CUSTOMIZATION,
  HomescreenLibraryItem,
  PreviewViewportMode,
  UI_BUTTON_THEME_PRESETS,
  UiCustomizationConfig,
  formatBytesCompact,
  serializeBtvConfig,
  validateAndParseBtvConfig,
  validateHomescreenPackage,
  validateImportedMediaBytes,
} from '../lib/homescreenStudioTypes';
import {
  buildCustomButtonTexturesBundle,
  buildLiquidGlassPackExtras,
  importHomescreenArchive,
  rasterizeWatermarkToTitlePng,
  renderProceduralLibraryArtwork,
} from '../lib/homescreenLibraryRenderer';
import {
  LiquidGlassState,
  PreviewScreenTab,
  clearPersistedGlassState,
  createDefaultLiquidGlassState,
  loadPersistedGlassState,
  savePersistedGlassState,
} from '../lib/liquidGlassTypes';
import { GlassMaterialSelector } from './GlassMaterialSelector';
import { LiquidGlassSettingsPanel } from './LiquidGlassSettingsPanel';
import { WatermarkStudioPanel } from './WatermarkStudioPanel';
import { HomescreenMenuPreview } from './HomescreenMenuPreview';

interface BackgroundStudioViewProps {
  preset: PresetId;
  settings: BtvSettingsState;
  customMedia: CustomHomescreenMedia;
  onApplyCustomMedia: (media: CustomHomescreenMedia, statusNote: string) => void;
  onRestoreOriginalMedia: () => void;
  activePackNote: string;
}

type StudioSectionTab =
  | 'library'
  | 'glass_materials'
  | 'glass_settings'
  | 'watermark'
  | 'mp4_creator'
  | 'export_compat';

export const BackgroundStudioView: React.FC<BackgroundStudioViewProps> = ({
  preset,
  settings,
  customMedia,
  onApplyCustomMedia,
  onRestoreOriginalMedia,
  activePackNote,
}) => {
  const [studioTab, setStudioTab] = useState<StudioSectionTab>('library');
  const [categoryFilter, setCategoryFilter] = useState<'all' | BackgroundCategory>('all');
  const [previewMode, setPreviewMode] = useState<PreviewViewportMode>('menu');
  const [previewScreen, setPreviewScreen] = useState<PreviewScreenTab>('main_menu');
  const [glassState, setGlassState] = useState<LiquidGlassState>(() => loadPersistedGlassState());

  // Library catalog (built-in + procedural thumbnails + custom user imports)
  const [libraryItems, setLibraryItems] = useState<HomescreenLibraryItem[]>(BUILTIN_LIBRARY_CATALOG);
  const [selectedBgId, setSelectedBgId] = useState<string>('builtin_crimson_eye');
  const [uiConfig, setUiConfig] = useState<UiCustomizationConfig>(DEFAULT_UI_CUSTOMIZATION);

  // Pending config overwrite confirmation (replaces window.confirm)
  const [pendingConfigImport, setPendingConfigImport] = useState<{
    filename: string;
    config: BtvHomescreenConfigV1;
  } | null>(null);

  // Video Converter State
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
  const [progressLabel, setProgressLabel] = useState(
    'Select an MP4 or load the built-in Purple Eyes wallpaper.',
  );
  const [studioError, setStudioError] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<StudioExportOutput | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Playback & Comparison
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentFrameIdx, setCurrentFrameIdx] = useState(0);
  const [splitCompare, setSplitCompare] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);

  // Custom Homescreen Inspector & Manual Override State
  const [inspectorFile, setInspectorFile] = useState<InspectedBackgroundAsset | null>(null);
  const [customImagePreviewUrl, setCustomImagePreviewUrl] = useState<string>('');
  const [customCompanionJson, setCustomCompanionJson] = useState<string>('');
  const [manualMode, setManualMode] = useState<'static' | 'animated'>('static');
  const [manualCols, setManualCols] = useState<number>(8);
  const [manualRows, setManualRows] = useState<number>(8);
  const [manualFrameCount, setManualFrameCount] = useState<number>(64);
  const [manualDurationMs, setManualDurationMs] = useState<number>(120);
  const [customStatus, setCustomStatus] = useState<string>(
    'Select a library background or import PNG/JPG/WebP, MP4/WebM, .mcpack, or .json.',
  );
  const [customError, setCustomError] = useState<string | null>(null);
  const [customTitlePreviewUrl, setCustomTitlePreviewUrl] = useState<string>('');
  const [downloadingMcpack, setDownloadingMcpack] = useState(false);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const builtInSampleUrl = resolvePublicAssetUrl(
    'assets/aistudio/bVqSQaljH3-glowing-purple-eyes-live-wallpaper_c4652338.mp4',
  );
  const builtInTitleUrl = resolvePublicAssetUrl('assets/btv_homescreen/title.png');
  const builtInStaticUrl = resolvePublicAssetUrl('assets/btv_homescreen/btv_static_bg.png');
  const builtInAnimUrl = resolvePublicAssetUrl('assets/btv_homescreen/btv_animated_bg.png');

  // Hydrate built-in disk/procedural library thumbnails once on mount
  useEffect(() => {
    let cancelled = false;
    const createdBlobUrls: string[] = [];

    (async () => {
      const updated = await Promise.all(
        BUILTIN_LIBRARY_CATALOG.map(async (item) => {
          if (item.builtInKind === 'crimson_eye_static') {
            return { ...item, thumbnailUrl: builtInStaticUrl, previewUrl: builtInStaticUrl };
          }
          if (item.builtInKind === 'purple_eyes_animated') {
            return {
              ...item,
              thumbnailUrl: builtInAnimUrl,
              previewUrl: builtInAnimUrl,
              videoUrl: builtInSampleUrl,
            };
          }
          if (item.builtInKind) {
            try {
              const { pngBytes, previewUrl } = await renderProceduralLibraryArtwork(
                item.builtInKind,
                1280,
                720,
              );
              if (cancelled) {
                URL.revokeObjectURL(previewUrl);
                return item;
              }
              createdBlobUrls.push(previewUrl);
              return {
                ...item,
                thumbnailUrl: previewUrl,
                previewUrl,
                imageBytes: pngBytes,
                fileSizeBytes: pngBytes.byteLength,
              };
            } catch {
              return item;
            }
          }
          return item;
        }),
      );

      if (!cancelled) {
        setLibraryItems((prev) => {
          const customOnes = prev.filter((x) => !x.isBuiltIn);
          return [...updated, ...customOnes];
        });
      }
    })();

    return () => {
      cancelled = true;
      for (const u of createdBlobUrls) URL.revokeObjectURL(u);
    };
  }, [builtInAnimUrl, builtInSampleUrl, builtInStaticUrl]);

  // Restore saved custom homescreen layout from localStorage
  useEffect(() => {
    const saved = loadPersistedHomescreenState();
    if (!saved) return;
    setManualMode(saved.mode);
    setManualCols(saved.cols);
    setManualRows(saved.rows);
    setManualFrameCount(saved.frameCount);
    setManualDurationMs(saved.frameDurationMs);
    if (saved.companionMetaJson) setCustomCompanionJson(saved.companionMetaJson);
    if (saved.imageBytes) {
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(saved.imageBytes)], { type: 'image/png' }),
      );
      setCustomImagePreviewUrl(url);
      setInspectorFile(inferSpriteGridCandidates(saved.width, saved.height, saved.companionMetaJson));
      const restoredId = 'restored_custom_import';
      const restoredItem: HomescreenLibraryItem = {
        id: restoredId,
        name: saved.sourceName,
        category: 'custom_imports',
        description: 'Restored from local browser cache.',
        mediaKind: saved.mode === 'animated' ? 'animated_atlas' : 'image',
        width: saved.width,
        height: saved.height,
        fileSizeBytes: saved.imageBytes.byteLength,
        isBuiltIn: false,
        thumbnailUrl: url,
        previewUrl: url,
        imageBytes: saved.imageBytes,
        cols: saved.cols,
        rows: saved.rows,
        frameCount: saved.frameCount,
        frameDurationMs: saved.frameDurationMs,
        companionMetaJson: saved.companionMetaJson,
      };
      setLibraryItems((prev) => [
        ...prev.filter((i) => i.id !== restoredId),
        restoredItem,
      ]);
      setSelectedBgId(restoredId);
      setCustomStatus(
        `Restored saved background "${saved.sourceName}" (${saved.width}×${saved.height}, ${saved.mode}).`,
      );
    }
  }, []);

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

  useEffect(() => {
    savePersistedGlassState(glassState);
  }, [glassState]);

  useEffect(() => {
    return () => {
      if (customTitlePreviewUrl.startsWith('blob:')) URL.revokeObjectURL(customTitlePreviewUrl);
    };
  }, [customTitlePreviewUrl]);

  const selectedLibraryItem = useMemo(
    () => libraryItems.find((item) => item.id === selectedBgId) ?? libraryItems[0],
    [libraryItems, selectedBgId],
  );

  const atlasPlan = useMemo(
    () => computeAtlasPlan(config, videoMeta.width, videoMeta.height),
    [config, videoMeta.width, videoMeta.height],
  );

  // Animated frame ticker for converted MP4 output OR active animated sprite sheet
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !isPlaying) return;

    if (studioTab === 'mp4_creator' && exportResult && exportResult.previewFramesUrls.length > 0) {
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
    }

    if (selectedLibraryItem?.mediaKind === 'animated_atlas') {
      const count = Math.max(1, selectedLibraryItem.frameCount ?? manualFrameCount);
      const delay = Math.max(25, selectedLibraryItem.frameDurationMs ?? manualDurationMs);
      const id = window.setInterval(() => {
        setCurrentFrameIdx((prev) => (prev + 1) % count);
      }, delay);
      return () => window.clearInterval(id);
    }
  }, [
    studioTab,
    exportResult,
    isPlaying,
    config.loop,
    selectedLibraryItem,
    manualFrameCount,
    manualDurationMs,
  ]);

  const buildCurrentConfigPayload = (): BtvHomescreenConfigV1 => ({
    schema: 'btv_homescreen_config_v1',
    version: 1,
    exportedAt: new Date().toISOString(),
    selectedBackgroundId: selectedLibraryItem?.id ?? 'builtin_crimson_eye',
    selectedBackgroundName: selectedLibraryItem?.name ?? 'Crimson Cyber Eye',
    selectedMode:
      selectedLibraryItem?.mediaKind === 'image' ? 'static' : 'animated',
    previewMode,
    studioConfig: config,
    uiCustomization: uiConfig,
    liquidGlass: glassState,
  });

  const buildButtonExtrasForConfig = (
    ui: UiCustomizationConfig,
    glass: LiquidGlassState = glassState,
  ) => {
    if (ui.enableCustomButtons) {
      const bundle = buildCustomButtonTexturesBundle(ui);
      const metaBytes = new TextEncoder().encode(bundle.nineSliceMetaJson);
      return [
        { path: 'textures/ui/button_borderless_light.png', data: bundle.buttonDefaultPng },
        { path: 'textures/ui/button_borderless_light.json', data: metaBytes },
        { path: 'textures/ui/button_borderless_lighthover.png', data: bundle.buttonHoverPng },
        { path: 'textures/ui/button_borderless_lighthover.json', data: metaBytes },
        { path: 'textures/ui/button_borderless_lightpressed.png', data: bundle.buttonPressedPng },
        { path: 'textures/ui/button_borderless_lightpressed.json', data: metaBytes },
        { path: 'textures/ui/button_borderless_dark.png', data: bundle.buttonDarkDefaultPng },
        { path: 'textures/ui/button_borderless_dark.json', data: metaBytes },
        { path: 'textures/ui/button_borderless_darkhover.png', data: bundle.buttonDarkHoverPng },
        { path: 'textures/ui/button_borderless_darkhover.json', data: metaBytes },
        { path: 'textures/ui/button_borderless_darkpressed.png', data: bundle.buttonDarkPressedPng },
        { path: 'textures/ui/button_borderless_darkpressed.json', data: metaBytes },
      ];
    }
    return buildLiquidGlassPackExtras(glass);
  };

  const buildLiquidGlassUiOptions = (glass: LiquidGlassState = glassState) => ({
    interfaceMode: glass.interfaceMode,
    materialId: glass.selectedMaterialId,
    navLayout: glass.layout.navLayout,
    includeLegacyPlayScreen: glass.layout.includeLegacyPlayScreen,
  });

  // Real-time automated pack validation check
  const packValidation = useMemo(() => {
    const configJson = serializeBtvConfig(buildCurrentConfigPayload());
    const liquidGlassUiConfig = buildLiquidGlassUiOptions(glassState);
    const homeFiles = generateBedrockHomescreenFiles({
      animatedFrameWidth: customMedia.frameWidth,
      animatedFrameHeight: customMedia.frameHeight,
      animatedMetaJson: customMedia.animatedMetaJson,
      customSplashText: uiConfig.customSplashText,
      studioConfigJson: configJson,
      liquidGlassUiConfig,
    });
    const uiButtonExtras = buildButtonExtrasForConfig(uiConfig, glassState);
    const binaries = generateBedrockBinaryAssets('bedrock_homescreen', {
      ...customMedia,
      uiButtonExtras,
      extraFiles: [...(customMedia.extraFiles ?? []), ...(uiButtonExtras ?? [])],
    });
    return validateHomescreenPackage({ files: homeFiles, binaries });
  }, [customMedia, uiConfig, glassState, config, previewMode, selectedLibraryItem]);

  // --- Video Probe & Import ---
  const probeVideoSource = (
    url: string,
    label: string,
    fileSizeBytes?: number,
    addToLibrary = false,
  ) => {
    setStudioError(null);
    setCustomError(null);
    const probe = document.createElement('video');
    probe.muted = true;
    probe.playsInline = true;
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
      const vw = probe.videoWidth || 1280;
      const vh = probe.videoHeight || 720;
      const dur = Number.isFinite(probe.duration) && probe.duration > 0.2 ? probe.duration : 6;
      setVideoMeta({ width: vw, height: vh, duration: dur });
      setConfig((prev) => ({
        ...prev,
        trimStartSec: 0,
        trimEndSec: Number(Math.min(dur, 8).toFixed(2)),
      }));
      setVideoUrl(url);
      setVideoName(label);
      setExportResult(null);
      setProgressLabel(
        `Loaded "${label}" (${vw}×${vh}, ${dur.toFixed(1)}s). Adjust quality preset and convert.`,
      );

      if (addToLibrary) {
        const importId = `custom_video_${Date.now()}`;
        const newItem: HomescreenLibraryItem = {
          id: importId,
          name: label,
          category: 'custom_imports',
          description: `Imported video (${dur.toFixed(1)}s). Preview plays live; convert to Aseprite flipbook for Bedrock.`,
          mediaKind: 'video',
          width: vw,
          height: vh,
          fileSizeBytes,
          isBuiltIn: false,
          videoUrl: url,
        };
        setLibraryItems((prev) => [newItem, ...prev]);
        setSelectedBgId(importId);
        setCustomStatus(
          `Imported video "${label}" (${vw}×${vh}, ${formatBytesCompact(fileSizeBytes)}). Added to Custom Imports.`,
        );
      }
    };
    probe.onerror = () => {
      const msg = `Could not decode video "${label}". Ensure your browser supports its codec (H.264 MP4 / WebM).`;
      setStudioError(msg);
      setCustomError(msg);
    };
  };

  // Unified Real File Import Handler (Images + Videos + .mcpack/.zip + .json configs)
  const handleUniversalImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomError(null);
    setStudioError(null);
    setAppliedBanner(null);

    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.json')) {
        const text = await file.text();
        // Check if it is a BTV Homescreen config or an Aseprite companion JSON
        const parsedCfg = validateAndParseBtvConfig(text);
        if (parsedCfg.ok) {
          setPendingConfigImport({ filename: file.name, config: parsedCfg.config });
          setCustomStatus(`Validated BTV configuration "${file.name}". Confirm below to apply.`);
          return;
        }
        // Fallback: check companion JSON for sprite sheets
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
              `Applied companion sprite JSON "${file.name}": ${updated.companionGrid.cols}×${updated.companionGrid.rows} (${updated.companionGrid.frameCount} frames).`,
            );
            return;
          }
        }
        setCustomError(parsedCfg.ok === false ? parsedCfg.error : 'Unrecognized JSON file.');
        return;
      }

      const rawBytes = new Uint8Array(await file.arrayBuffer());
      const check = validateImportedMediaBytes(
        { name: file.name, type: file.type, size: file.size },
        rawBytes.subarray(0, 16),
      );
      if (!check.ok) {
        setCustomError(check.error);
        return;
      }

      if (check.kind === 'archive') {
        const imported = await importHomescreenArchive(rawBytes, file.name);
        const nextMedia: CustomHomescreenMedia = {
          ...customMedia,
          ...(imported.staticBgPng
            ? { staticBgPng: imported.staticBgPng, sourceStaticName: file.name, mode: 'static' as const }
            : {}),
          ...(imported.animatedSheetPng
            ? {
                animatedSheetPng: imported.animatedSheetPng,
                animatedMetaJson: imported.animatedMetaJson,
                sourceAnimatedName: file.name,
                mode: 'animated' as const,
              }
            : {}),
          ...(imported.titlePng ? { titlePng: imported.titlePng, sourceTitleName: file.name } : {}),
        };
        if (imported.staticBgPng && imported.staticWidth && imported.staticHeight) {
          const previewUrl = URL.createObjectURL(
            new Blob([new Uint8Array(imported.staticBgPng)], { type: 'image/png' }),
          );
          const itemId = `import_pack_${Date.now()}`;
          setLibraryItems((prev) => [
            {
              id: itemId,
              name: `${file.name} (Static)`,
              category: 'custom_imports',
              description: imported.summary,
              mediaKind: 'image',
              width: imported.staticWidth!,
              height: imported.staticHeight!,
              fileSizeBytes: imported.staticBgPng!.byteLength,
              isBuiltIn: false,
              thumbnailUrl: previewUrl,
              previewUrl,
              imageBytes: imported.staticBgPng,
            },
            ...prev,
          ]);
          setSelectedBgId(itemId);
        }
        if (imported.embeddedConfig) {
          setPendingConfigImport({ filename: file.name, config: imported.embeddedConfig });
        }
        onApplyCustomMedia(nextMedia, imported.summary);
        setCustomStatus(imported.summary);
        setAppliedBanner(imported.summary);
        return;
      }

      if (check.kind === 'video') {
        const url = URL.createObjectURL(file);
        probeVideoSource(url, file.name, file.size, true);
        return;
      }

      // Image import (PNG / JPG / JPEG / WebP)
      const pngBytes = check.format === 'png' ? rawBytes : await convertImageFileToPng(file);
      const dim = parsePngDimensions(pngBytes);
      let width = dim?.width ?? 0;
      let height = dim?.height ?? 0;

      const blobUrl = URL.createObjectURL(
        new Blob([new Uint8Array(pngBytes)], { type: 'image/png' }),
      );
      if (!width || !height) {
        const imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error(`Unable to decode image "${file.name}".`));
          el.src = blobUrl;
        });
        width = imgEl.naturalWidth;
        height = imgEl.naturalHeight;
      }

      const inspected = inferSpriteGridCandidates(width, height, customCompanionJson);
      setInspectorFile(inspected);
      if (customImagePreviewUrl.startsWith('blob:')) URL.revokeObjectURL(customImagePreviewUrl);
      setCustomImagePreviewUrl(blobUrl);

      const isAnim =
        Boolean(inspected.companionGrid) ||
        (!inspected.isLikelyStaticSingleImage && Boolean(inspected.gridCandidates[0]));
      const chosenGrid = inspected.companionGrid ?? inspected.gridCandidates[0];
      if (isAnim && chosenGrid) {
        setManualMode('animated');
        setManualCols(chosenGrid.cols);
        setManualRows(chosenGrid.rows);
        setManualFrameCount(chosenGrid.frameCount);
        setManualDurationMs(chosenGrid.frameDurationMs);
      } else {
        setManualMode('static');
      }

      const importId = `custom_img_${Date.now()}`;
      const importedItem: HomescreenLibraryItem = {
        id: importId,
        name: file.name,
        category: 'custom_imports',
        description: isAnim && chosenGrid
          ? `Imported ${chosenGrid.cols}×${chosenGrid.rows} animated sprite sheet (${chosenGrid.frameCount} frames).`
          : 'Imported custom wallpaper image (converted to true RGBA PNG).',
        mediaKind: isAnim ? 'animated_atlas' : 'image',
        width,
        height,
        fileSizeBytes: file.size,
        isBuiltIn: false,
        thumbnailUrl: blobUrl,
        previewUrl: blobUrl,
        imageBytes: pngBytes,
        cols: isAnim && chosenGrid ? chosenGrid.cols : 1,
        rows: isAnim && chosenGrid ? chosenGrid.rows : 1,
        frameCount: isAnim && chosenGrid ? chosenGrid.frameCount : 1,
        frameDurationMs: isAnim && chosenGrid ? chosenGrid.frameDurationMs : 120,
      };
      setLibraryItems((prev) => [importedItem, ...prev]);
      setSelectedBgId(importId);
      setCustomStatus(
        `Imported "${file.name}" (${width}×${height} px, ${formatBytesCompact(file.size)}). Added to Custom Imports.`,
      );
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : `Failed to import "${file.name}".`);
    } finally {
      e.target.value = '';
    }
  };

  const handleSelectLibraryItem = (item: HomescreenLibraryItem) => {
    setSelectedBgId(item.id);
    setCurrentFrameIdx(0);
    setAppliedBanner(null);
    setCustomError(null);

    if (item.mediaKind === 'video' && item.videoUrl) {
      probeVideoSource(item.videoUrl, item.name, item.fileSizeBytes, false);
      return;
    }

    if (item.imageBytes) {
      if (item.previewUrl) setCustomImagePreviewUrl(item.previewUrl);
      setInspectorFile(
        inferSpriteGridCandidates(item.width, item.height, item.companionMetaJson),
      );
    }

    if (item.mediaKind === 'animated_atlas') {
      setManualMode('animated');
      setManualCols(item.cols ?? 8);
      setManualRows(item.rows ?? 10);
      setManualFrameCount(item.frameCount ?? 80);
      setManualDurationMs(item.frameDurationMs ?? 140);
    } else {
      setManualMode('static');
    }

    setCustomStatus(`Selected "${item.name}" (${item.width}×${item.height}).`);
  };

  const handleApplySelectedToPack = (item: HomescreenLibraryItem = selectedLibraryItem) => {
    if (!item) return;
    setCustomError(null);
    const uiButtonExtras = buildButtonExtrasForConfig(uiConfig, glassState);
    const configJson = serializeBtvConfig(buildCurrentConfigPayload());
    const liquidGlassUiConfig = buildLiquidGlassUiOptions(glassState);

    if (item.mediaKind === 'video') {
      setStudioTab('mp4_creator');
      if (item.videoUrl) probeVideoSource(item.videoUrl, item.name, item.fileSizeBytes, false);
      setProgressLabel(
        `Video "${item.name}" loaded in MP4 Converter. Click Generate Animated Sprite Atlas to bake for Bedrock.`,
      );
      return;
    }

    if (item.builtInKind === 'crimson_eye_static' || item.builtInKind === 'purple_eyes_animated') {
      onApplyCustomMedia(
        {
          ...customMedia,
          uiButtonExtras,
          customSplashText: uiConfig.customSplashText,
          studioConfigJson: configJson,
          liquidGlassUiConfig,
        },
        `Applied ${item.name} with ${glassState.interfaceMode === 'completely_transparent' ? 'Completely Transparent' : glassState.selectedMaterialId} UI to btv-homescreen.`,
      );
      setAppliedBanner(`${item.name} synced to btv-homescreen pack.`);
      return;
    }

    const effectiveAsAnimated =
      item.isBuiltIn ? item.mediaKind === 'animated_atlas' : manualMode === 'animated';

    if (!effectiveAsAnimated && item.imageBytes) {
      savePersistedHomescreenState({
        mode: 'static',
        sourceName: item.name,
        width: item.width,
        height: item.height,
        cols: 1,
        rows: 1,
        frameCount: 1,
        frameDurationMs: 100,
        imageBytes: item.imageBytes,
      });
      onApplyCustomMedia(
        {
          ...customMedia,
          staticBgPng: item.imageBytes,
          sourceStaticName: item.name,
          mode: 'static',
          uiButtonExtras,
          customSplashText: uiConfig.customSplashText,
          studioConfigJson: configJson,
          liquidGlassUiConfig,
        },
        `Active Static Wallpaper: ${item.name} (${item.width}×${item.height}).`,
      );
      setAppliedBanner(`Applied "${item.name}" to btv-homescreen Static PNG mode!`);
      return;
    }

    if (effectiveAsAnimated && item.imageBytes) {
      const cols = manualCols;
      const rows = manualRows;
      const frameW = Math.max(16, Math.floor(item.width / Math.max(1, cols)));
      const frameH = Math.max(16, Math.floor(item.height / Math.max(1, rows)));
      const metaJson =
        item.companionMetaJson ??
        buildAsepriteFlipbookJson({
          frameWidth: frameW,
          frameHeight: frameH,
          cols,
          frameCount: manualFrameCount,
          frameDurationMs: manualDurationMs,
          sheetWidth: item.width,
          sheetHeight: item.height,
        });
      savePersistedHomescreenState({
        mode: 'animated',
        sourceName: item.name,
        width: item.width,
        height: item.height,
        cols,
        rows,
        frameCount: manualFrameCount,
        frameDurationMs: manualDurationMs,
        imageBytes: item.imageBytes,
        companionMetaJson: metaJson,
      });
      onApplyCustomMedia(
        {
          ...customMedia,
          animatedSheetPng: item.imageBytes,
          animatedMetaJson: metaJson,
          frameWidth: frameW,
          frameHeight: frameH,
          frameCount: manualFrameCount,
          cols,
          rows,
          frameDurationMs: manualDurationMs,
          sourceAnimatedName: item.name,
          mode: 'animated',
          uiButtonExtras,
          customSplashText: uiConfig.customSplashText,
          studioConfigJson: configJson,
          liquidGlassUiConfig,
        },
        `Active Sprite Atlas: ${item.name} (${cols}×${rows}, ${manualFrameCount} frames).`,
      );
      setAppliedBanner(`Applied "${item.name}" animated sprite sheet to btv-homescreen!`);
    }
  };

  // Video Converter Handlers
  const handleSelectQualityPreset = (qId: QualityPresetId) => {
    if (qId === 'custom') {
      setConfig((prev) => ({ ...prev, qualityPreset: 'custom' }));
      return;
    }
    const found = VIDEO_QUALITY_PRESETS.find((p) => p.id === qId);
    if (found) {
      setConfig((prev) => ({ ...prev, ...found.patch }));
    }
  };

  const handleLoadBuiltInSample = () => {
    probeVideoSource(builtInSampleUrl, 'Glowing_Purple_Eyes_Wallpaper.mp4', undefined, false);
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

      // Add generated atlas to Custom Imports library so user can pick it anytime
      const atlasUrl = URL.createObjectURL(
        new Blob([new Uint8Array(output.atlases[0].pngBytes)], { type: 'image/png' }),
      );
      const genId = `converted_atlas_${Date.now()}`;
      setLibraryItems((prev) => [
        {
          id: genId,
          name: `${label} (${output.plan.frameWidth}×${output.plan.frameHeight})`,
          category: 'custom_imports',
          description: `Converted ${output.plan.outputFrameCount} frames @ ${output.plan.effectiveFps} FPS across ${output.atlases.length} atlas sheet(s).`,
          mediaKind: 'animated_atlas',
          width: output.plan.atlases[0].width,
          height: output.plan.atlases[0].height,
          fileSizeBytes: output.atlases[0].pngBytes.byteLength,
          isBuiltIn: false,
          thumbnailUrl: output.previewFramesUrls[0] || atlasUrl,
          previewUrl: atlasUrl,
          imageBytes: output.atlases[0].pngBytes,
          cols: output.plan.atlases[0].cols,
          rows: output.plan.atlases[0].rows,
          frameCount: output.plan.atlases[0].frameCount,
          frameDurationMs: output.plan.frameDurationMs,
          companionMetaJson: output.atlases[0].metaJson,
        },
        ...prev,
      ]);
      setSelectedBgId(genId);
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
    const uiButtonExtras = buildButtonExtrasForConfig(uiConfig);
    const configJson = serializeBtvConfig(buildCurrentConfigPayload());
    onApplyCustomMedia(
      {
        ...customMedia,
        ...exportResult.homescreenMedia,
        uiButtonExtras,
        customSplashText: uiConfig.customSplashText,
        studioConfigJson: configJson,
      },
      `Applied ${exportResult.plan.frameWidth}×${exportResult.plan.frameHeight} animated background (${exportResult.plan.outputFrameCount} frames, ${exportResult.atlases.length} atlas sheet${exportResult.atlases.length > 1 ? 's' : ''}) to btv-homescreen.`,
    );
    setAppliedBanner(
      'Applied to btv-homescreen pack! Download btv-homescreen.mcpack or check Downloads anytime.',
    );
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
    if (!packValidation.valid) {
      setCustomError('Pack validation failed. Review the Validation Checklist before exporting.');
      return;
    }
    setDownloadingMcpack(true);
    try {
      const uiButtonExtras = buildButtonExtrasForConfig(uiConfig, glassState);
      const configJson = serializeBtvConfig(buildCurrentConfigPayload());
      const liquidGlassUiConfig = buildLiquidGlassUiOptions(glassState);
      const baseMedia =
        studioTab === 'mp4_creator' && exportResult
          ? { ...customMedia, ...exportResult.homescreenMedia }
          : customMedia;
      const mediaForPack: CustomHomescreenMedia = {
        ...baseMedia,
        uiButtonExtras,
        customSplashText: uiConfig.customSplashText,
        studioConfigJson: configJson,
        liquidGlassUiConfig,
      };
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

  const handleDownloadIndividualAsset = () => {
    if (exportResult && exportResult.atlases[0]) {
      const blob = new Blob([new Uint8Array(exportResult.atlases[0].pngBytes)], {
        type: 'image/png',
      });
      triggerBlobDownload(blob, exportResult.atlases[0].fileName);
      return;
    }
    if (selectedLibraryItem?.imageBytes) {
      const safeName = selectedLibraryItem.name.replace(/[^a-z0-9._-]+/gi, '_');
      const blob = new Blob([new Uint8Array(selectedLibraryItem.imageBytes)], {
        type: 'image/png',
      });
      triggerBlobDownload(blob, safeName.endsWith('.png') ? safeName : `${safeName}.png`);
      return;
    }
    setCustomError('Select a procedural, converted, or imported background to export its raw PNG.');
  };

  const handleExportBtvConfig = () => {
    const json = serializeBtvConfig(buildCurrentConfigPayload());
    const blob = new Blob([json], { type: 'application/json' });
    triggerBlobDownload(blob, 'btv-homescreen-config.v1.json');
    setAppliedBanner('Exported versioned configuration (btv-homescreen-config.v1.json).');
  };

  const confirmApplyImportedConfig = () => {
    if (!pendingConfigImport) return;
    const cfg = pendingConfigImport.config;
    setConfig(cfg.studioConfig);
    setUiConfig(cfg.uiCustomization);
    setPreviewMode(cfg.previewMode);
    if (cfg.liquidGlass) {
      setGlassState(cfg.liquidGlass);
    }
    if (libraryItems.some((item) => item.id === cfg.selectedBackgroundId)) {
      setSelectedBgId(cfg.selectedBackgroundId);
    }
    setAppliedBanner(`Applied configuration from "${pendingConfigImport.filename}".`);
    setPendingConfigImport(null);
  };

  const handleRestoreOriginal = () => {
    clearPersistedHomescreenState();
    clearPersistedGlassState();
    setCustomImagePreviewUrl('');
    setInspectorFile(null);
    setCustomCompanionJson('');
    setExportResult(null);
    setAppliedBanner(null);
    setUiConfig(DEFAULT_UI_CUSTOMIZATION);
    setGlassState(createDefaultLiquidGlassState());
    setConfig(DEFAULT_BACKGROUND_STUDIO_CONFIG);
    setSelectedBgId('builtin_crimson_eye');
    if (customTitlePreviewUrl.startsWith('blob:')) URL.revokeObjectURL(customTitlePreviewUrl);
    setCustomTitlePreviewUrl('');
    onRestoreOriginalMedia();
    setCustomStatus(
      'Restored built-in BTV Crimson Eye static PNG + 80-frame Glowing Purple Eyes animation + Crystal Glass defaults.',
    );
  };

  const handleBakeWatermarkLogo = async (logoPngBytes?: Uint8Array, logoName?: string) => {
    try {
      const bakedBytes =
        logoPngBytes ??
        (await rasterizeWatermarkToTitlePng(glassState.watermark, glassState.materialParams));
      if (!bakedBytes) {
        setCustomError('Could not rasterize watermark into title.png.');
        return;
      }
      const url = URL.createObjectURL(new Blob([new Uint8Array(bakedBytes)], { type: 'image/png' }));
      if (customTitlePreviewUrl.startsWith('blob:')) URL.revokeObjectURL(customTitlePreviewUrl);
      setCustomTitlePreviewUrl(url);
      onApplyCustomMedia(
        {
          ...customMedia,
          titlePng: bakedBytes,
          sourceTitleName: logoName ?? `${glassState.watermark.text}.png`,
          uiButtonExtras: buildButtonExtrasForConfig(uiConfig, glassState),
          liquidGlassUiConfig: buildLiquidGlassUiOptions(glassState),
          studioConfigJson: serializeBtvConfig(buildCurrentConfigPayload()),
        },
        `Baked custom watermark into textures/ui/title.png for btv-homescreen.mcpack.`,
      );
      setAppliedBanner('Baked custom watermark & Liquid Glass sprites to btv-homescreen.mcpack!');
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'Failed to bake title.png.');
    }
  };

  const handleButtonThemePresetSelect = (presetId: Exclude<UiCustomizationConfig['themeId'], 'custom'>) => {
    const found = UI_BUTTON_THEME_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setUiConfig((prev) => ({
      ...prev,
      themeId: found.id,
      enableCustomButtons: true,
      buttonFillColor: found.buttonFillColor,
      buttonHoverColor: found.buttonHoverColor,
      buttonPressedColor: found.buttonPressedColor,
      buttonBorderColor: found.buttonBorderColor,
      buttonTextColor: found.buttonTextColor,
    }));
  };

  const applyCandidateGrid = (cand: SpriteGridCandidate) => {
    setManualMode('animated');
    setManualCols(cand.cols);
    setManualRows(cand.rows);
    setManualFrameCount(cand.frameCount);
    setManualDurationMs(cand.frameDurationMs);
  };

  const filteredLibrary = useMemo(() => {
    if (categoryFilter === 'all') return libraryItems;
    return libraryItems.filter((item) => item.category === categoryFilter);
  }, [libraryItems, categoryFilter]);

  // Active preview source resolution
  const activeProcessedUrl = exportResult?.previewFramesUrls[currentFrameIdx] ?? '';
  const activeOriginalUrl = exportResult?.originalPreviewUrls[currentFrameIdx] ?? '';
  const effectiveTitleUrl = customTitlePreviewUrl || builtInTitleUrl;

  const effectiveSelectedKind: 'image' | 'animated_atlas' | 'video' =
    selectedLibraryItem?.mediaKind === 'video'
      ? 'video'
      : selectedLibraryItem && !selectedLibraryItem.isBuiltIn
        ? manualMode === 'animated'
          ? 'animated_atlas'
          : 'image'
        : selectedLibraryItem?.mediaKind ?? 'image';

  const previewMediaKind: 'image' | 'animated_atlas' | 'video' =
    studioTab === 'mp4_creator' && exportResult ? 'image' : effectiveSelectedKind;

  const previewImageUrl =
    studioTab === 'mp4_creator' && exportResult && activeProcessedUrl
      ? activeProcessedUrl
      : selectedLibraryItem?.previewUrl ?? builtInStaticUrl;

  const previewVideoUrl =
    studioTab === 'mp4_creator' && videoUrl
      ? videoUrl
      : selectedLibraryItem?.videoUrl;

  const previewCols =
    effectiveSelectedKind === 'animated_atlas'
      ? selectedLibraryItem?.isBuiltIn
        ? selectedLibraryItem.cols ?? manualCols
        : manualCols
      : 1;
  const previewRows =
    effectiveSelectedKind === 'animated_atlas'
      ? selectedLibraryItem?.isBuiltIn
        ? selectedLibraryItem.rows ?? manualRows
        : manualRows
      : 1;

  const currentFrameNumber =
    studioTab === 'mp4_creator' && exportResult
      ? currentFrameIdx + 1
      : currentFrameIdx + 1;

  return (
    <div className="space-y-6">
      {/* Studio Header & Top Navigation */}
      <div className="btv-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white [text-wrap:balance] sm:text-2xl">
              BTV HomeScreen Studio
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Browse themes, import Android photos or videos, customize Bedrock menu UI buttons, convert MP4s to Aseprite flipbooks, and export validated <span className="font-mono text-[#A78BFA]">btv-homescreen.mcpack</span> archives.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'library', label: 'Backgrounds', Icon: ImageIcon },
                { id: 'glass_materials', label: 'Glass Materials', Icon: Sparkles },
                { id: 'glass_settings', label: 'Glass Settings', Icon: Sliders },
                { id: 'watermark', label: 'Logo & Watermark', Icon: Paintbrush },
                { id: 'mp4_creator', label: 'MP4 → Flipbook', Icon: Film },
                { id: 'export_compat', label: 'Export & Compat', Icon: ShieldCheck },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = studioTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStudioTab(id)}
                  aria-pressed={active}
                  className={`min-h-[42px] rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#A78BFA] text-[#050508]'
                      : 'border border-[#A78BFA]/20 bg-[#161322] text-slate-200 hover:border-[#A78BFA]/50'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Pack Strip + Quick Import Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#A78BFA]/15 bg-[#050508] px-4 py-3 text-xs text-slate-300">
          <span className="truncate">{activePackNote}</span>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#A78BFA] px-3.5 py-1.5 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF] whitespace-nowrap shrink-0">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Import File (Image / Video / Pack / JSON)</span>
              <input
                type="file"
                accept="image/*,video/*,.png,.jpg,.jpeg,.webp,.mp4,.webm,.mov,.mcpack,.zip,.json"
                onChange={handleUniversalImport}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={handleRestoreOriginal}
              className="min-h-[38px] rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#A78BFA]/50 hover:text-white whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restore Defaults
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline Config Overwrite Confirmation (Zero native confirm()) */}
      {pendingConfigImport && (
        <div
          role="alertdialog"
          aria-label="Confirm configuration import"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-950/30 px-5 py-3.5 text-xs text-amber-100"
        >
          <span>
            Importing <strong>{pendingConfigImport.filename}</strong> will replace your current HomeScreen studio settings and UI theme colors.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={confirmApplyImportedConfig}
              className="min-h-[38px] rounded-xl bg-[#A78BFA] px-3.5 py-1.5 font-semibold text-[#050508] hover:bg-[#D08BFF]"
            >
              Apply Imported Config
            </button>
            <button
              type="button"
              onClick={() => setPendingConfigImport(null)}
              className="min-h-[38px] rounded-xl border border-white/20 px-3.5 py-1.5 font-medium text-slate-200 hover:text-white"
            >
              Keep Current Settings
            </button>
          </div>
        </div>
      )}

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
            className="min-h-[40px] rounded-xl bg-[#A78BFA] px-4 py-1.5 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF] whitespace-nowrap shrink-0"
          >
            {downloadingMcpack ? 'Packaging .mcpack...' : 'Download btv-homescreen.mcpack'}
          </button>
        </div>
      )}

      {customError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200"
        >
          <span>{customError}</span>
          <button
            type="button"
            onClick={() => setCustomError(null)}
            aria-label="Dismiss error"
            className="min-h-[32px] min-w-[32px] rounded-lg border border-rose-400/30 px-2"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Interactive Live Minecraft Menu Preview / Split Output */}
        <div className="space-y-4 lg:col-span-6 xl:col-span-7">
          {studioTab === 'mp4_creator' && exportResult && splitCompare && activeOriginalUrl && activeProcessedUrl ? (
            <div className="btv-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#A78BFA]/15 px-4 py-3">
                <span className="text-xs font-semibold text-white">
                  Original MP4 vs Converted Bedrock Frame ({splitPercent}%)
                </span>
                <button
                  type="button"
                  onClick={() => setSplitCompare(false)}
                  className="min-h-[36px] rounded-xl border border-[#22D3EE]/40 bg-[#161322] px-3 text-xs font-medium text-cyan-200"
                >
                  Return to Menu Preview
                </button>
              </div>
              <div className="relative aspect-video w-full overflow-hidden bg-[#000000]">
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
              </div>
            </div>
          ) : (
            <HomescreenMenuPreview
              previewMode={previewMode}
              onChangePreviewMode={setPreviewMode}
              previewScreen={previewScreen}
              onChangePreviewScreen={setPreviewScreen}
              titleImageUrl={effectiveTitleUrl}
              backgroundName={
                studioTab === 'mp4_creator' && exportResult
                  ? `${videoName} (Converted Output)`
                  : selectedLibraryItem?.name ?? 'Crimson Cyber Eye'
              }
              mediaKind={previewMediaKind}
              imageUrl={previewImageUrl}
              videoUrl={previewVideoUrl}
              spriteCols={previewCols}
              spriteRows={previewRows}
              spriteFrameIdx={currentFrameIdx}
              isPlaying={isPlaying}
              onTogglePlay={() => setIsPlaying((p) => !p)}
              fitMode={config.fitMode}
              position={config.position}
              oledBlackPreview={config.oledBlackPreview}
              uiConfig={uiConfig}
              glassState={glassState}
              onChangeInterfaceMode={(mode) =>
                setGlassState((prev) => ({ ...prev, interfaceMode: mode }))
              }
              onToggleBeforeAfter={() =>
                setGlassState((prev) => ({
                  ...prev,
                  layout: { ...prev.layout, showBeforeAfter: !prev.layout.showBeforeAfter },
                }))
              }
              statusMetricText={
                studioTab === 'mp4_creator' && exportResult
                  ? `Frame ${currentFrameNumber}/${exportResult.previewFramesUrls.length} · ${exportResult.plan.effectiveFps} FPS`
                  : `${selectedLibraryItem?.width ?? 1280}×${selectedLibraryItem?.height ?? 720} · ${
                      selectedLibraryItem?.mediaKind === 'animated_atlas'
                        ? `${previewCols}×${previewRows} Atlas`
                        : selectedLibraryItem?.mediaKind === 'video'
                          ? 'Live Video'
                          : 'Static PNG'
                    }`
              }
            />
          )}

          {/* Video Scrubber / Compare Bar when conversion output exists */}
          {studioTab === 'mp4_creator' && exportResult && exportResult.previewFramesUrls.length > 1 && (
            <div className="btv-card space-y-2.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSplitCompare((s) => !s)}
                  aria-pressed={splitCompare}
                  className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    splitCompare
                      ? 'border-[#22D3EE]/50 bg-[#22D3EE]/15 text-cyan-200'
                      : 'border-white/10 bg-[#050508] text-slate-300'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Original vs Output Split
                  </span>
                </button>
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  Frame #{currentFrameIdx + 1} / {exportResult.previewFramesUrls.length}
                </span>
              </div>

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
              </label>

              {splitCompare && (
                <label className="flex items-center gap-3 text-xs text-slate-300">
                  <span className="w-20 shrink-0">Split Line</span>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    value={splitPercent}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    aria-label="Original vs processed comparison split"
                    className="w-full cursor-pointer"
                  />
                  <span className="w-12 text-right font-mono tabular-nums">{splitPercent}%</span>
                </label>
              )}
            </div>
          )}

          {/* Quick Preview Scaling + Status Bar */}
          <div className="btv-card p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-white">
                  Active Selection: {selectedLibraryItem?.name ?? 'Crimson Cyber Eye'}
                </div>
                <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                  {selectedLibraryItem?.width ?? 1280}×{selectedLibraryItem?.height ?? 720} px ·{' '}
                  {selectedLibraryItem?.mediaKind === 'animated_atlas'
                    ? 'Animated Atlas'
                    : selectedLibraryItem?.mediaKind === 'video'
                      ? 'Video Source'
                      : 'Static Image'}{' '}
                  · {formatBytesCompact(selectedLibraryItem?.fileSizeBytes)}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleApplySelectedToPack()}
                  className="min-h-[42px] rounded-xl bg-[#A78BFA] px-4 py-2 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF] whitespace-nowrap shrink-0"
                >
                  Apply to Pack
                </button>
                <button
                  type="button"
                  onClick={handleDownloadHomescreenMcpack}
                  disabled={downloadingMcpack}
                  className="min-h-[42px] rounded-xl border border-[#A78BFA]/35 bg-[#161322] px-4 py-2 text-xs font-semibold text-white hover:border-[#A78BFA] whitespace-nowrap shrink-0"
                >
                  {downloadingMcpack ? 'Building...' : 'Export .mcpack'}
                </button>
              </div>
            </div>

            <div className="text-xs text-slate-400">{customStatus}</div>
          </div>
        </div>

        {/* Right Column: Active Studio Tool Panel */}
        <div className="space-y-4 lg:col-span-6 xl:col-span-5">
          {studioTab === 'library' && (
            <div className="btv-card p-5 space-y-4">
              {/* Direct Import Triggers */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#A78BFA] px-3 py-2 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF]">
                  <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Import Background Image</span>
                  <input
                    type="file"
                    accept="image/*,.png,.jpg,.jpeg,.webp"
                    onChange={handleUniversalImport}
                    className="sr-only"
                  />
                </label>
                <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#A78BFA]/30 bg-[#161322] px-3 py-2 text-xs font-semibold text-white hover:border-[#A78BFA]">
                  <Film className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Import Video (MP4 / WebM)</span>
                  <input
                    type="file"
                    accept="video/*,.mp4,.webm,.mov,.mkv"
                    onChange={handleUniversalImport}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Category Filter Tabs */}
              <div className="flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
                {BACKGROUND_CATEGORIES.map((cat) => {
                  const active = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      aria-pressed={active}
                      className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#A78BFA]/20 text-[#D08BFF] border border-[#A78BFA]/40'
                          : 'border border-white/10 bg-[#050508] text-slate-300 hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Library Cards */}
              <div className="max-h-[470px] space-y-3 overflow-y-auto pr-1">
                {filteredLibrary.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#050508] p-5 text-center text-xs text-slate-400">
                    No backgrounds in this category yet. Use Import Background Image or Import Video above to add your own media.
                  </div>
                ) : (
                  filteredLibrary.map((item) => {
                    const isSelected = item.id === selectedLibraryItem?.id;
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col gap-3 rounded-2xl border p-3 transition-colors sm:flex-row ${
                          isSelected
                            ? 'border-[#A78BFA]/70 bg-[#161322]'
                            : 'border-white/10 bg-[#050508] hover:border-white/25'
                        }`}
                      >
                        <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-[#0F0D15] sm:w-36">
                          {item.mediaKind === 'animated_atlas' &&
                          item.thumbnailUrl &&
                          item.thumbnailUrl === item.previewUrl &&
                          (item.cols ?? 1) > 1 ? (
                            <div
                              role="img"
                              aria-label={item.name}
                              className="h-full w-full bg-no-repeat"
                              style={{
                                backgroundImage: `url("${item.thumbnailUrl}")`,
                                backgroundSize: `${(item.cols ?? 8) * 100}% ${(item.rows ?? 10) * 100}%`,
                                backgroundPosition: '0% 0%',
                              }}
                            />
                          ) : item.thumbnailUrl ? (
                            <img
                              src={item.thumbnailUrl}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : item.videoUrl ? (
                            <video
                              src={item.videoUrl}
                              muted
                              playsInline
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[11px] text-slate-400">
                              {item.mediaKind === 'video' ? 'Video Ready' : 'Generating...'}
                            </div>
                          )}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                          <div>
                            <div className="truncate font-display text-sm font-bold text-white">
                              {item.name}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                              {item.width}×{item.height} ·{' '}
                              {item.mediaKind === 'video'
                                ? 'Video · Live Motion'
                                : item.mediaKind === 'animated_atlas'
                                  ? 'Image · Animated Atlas'
                                  : 'Image · Static'}
                              {item.fileSizeBytes ? ` · ${formatBytesCompact(item.fileSizeBytes)}` : ''}
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs text-slate-300">
                              {item.description}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleSelectLibraryItem(item)}
                              className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold ${
                                isSelected
                                  ? 'bg-[#A78BFA] text-[#050508]'
                                  : 'border border-[#A78BFA]/30 bg-[#161322] text-white hover:border-[#A78BFA]'
                              }`}
                            >
                              {isSelected ? 'Selected' : 'Select'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectLibraryItem(item);
                                setPreviewMode('menu');
                              }}
                              className="min-h-[36px] rounded-lg border border-white/15 px-3 py-1 text-xs font-medium text-slate-200 hover:border-white/40"
                            >
                              Preview
                            </button>
                            {item.mediaKind === 'video' && (
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectLibraryItem(item);
                                  setStudioTab('mp4_creator');
                                }}
                                className="min-h-[36px] rounded-lg border border-[#22D3EE]/35 px-3 py-1 text-xs font-medium text-cyan-200 hover:border-[#22D3EE]"
                              >
                                Convert to Flipbook
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Manual Sprite Grid Inspector when user selected a Sprite Sheet or Custom Image */}
              {inspectorFile && (
                <div className="space-y-3 border-t border-white/10 pt-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <Sliders className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                      Imported Asset Configuration
                    </span>
                    <label className="cursor-pointer text-[#A78BFA] hover:text-[#D08BFF]">
                      <span>Load Aseprite .json</span>
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={handleUniversalImport}
                        className="sr-only"
                      />
                    </label>
                  </div>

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

                  {inspectorFile.gridCandidates.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {inspectorFile.gridCandidates.slice(0, 4).map((cand, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => applyCandidateGrid(cand)}
                          className="min-h-[34px] rounded-lg border border-[#A78BFA]/25 bg-[#161322] px-2.5 py-1 font-mono text-xs text-slate-200 hover:border-[#A78BFA]"
                        >
                          {cand.cols}×{cand.rows} ({cand.frameWidth}×{cand.frameHeight})
                        </button>
                      ))}
                    </div>
                  )}

                  {manualMode === 'animated' && (
                    <div className="grid grid-cols-2 gap-2.5">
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
                          onChange={(e) => setManualDurationMs(Math.max(20, Number(e.target.value)))}
                          className="mt-1 min-h-[38px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 font-mono text-xs text-white"
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {studioTab === 'mp4_creator' && (
            <div className="btv-card p-5 space-y-4">
              <div className="flex flex-wrap gap-2.5">
                <label className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#A78BFA] px-4 py-2 text-xs font-semibold text-[#050508] transition-colors hover:bg-[#D08BFF]">
                  <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Pick MP4 / WebM</span>
                  <input
                    type="file"
                    accept="video/*,.mp4,.webm,.mov,.mkv"
                    onChange={handleUniversalImport}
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
                    Purple Eyes Sample
                  </span>
                </button>
              </div>

              {/* Quality Presets */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-white">Quality Preset</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ...VIDEO_QUALITY_PRESETS.map((p) => ({ id: p.id, label: p.label })),
                    { id: 'custom' as const, label: 'Custom' },
                  ].map((q) => {
                    const active = (config.qualityPreset ?? 'balanced') === q.id;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => handleSelectQualityPreset(q.id)}
                        aria-pressed={active}
                        className={`min-h-[40px] rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#A78BFA] bg-[#A78BFA]/20 text-white'
                            : 'border-white/10 bg-[#050508] text-slate-300 hover:text-white'
                        }`}
                      >
                        {q.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pre-conversion Output Size Estimate */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#A78BFA]/15 bg-[#050508] p-3.5 sm:grid-cols-4">
                <div>
                  <div className="text-[11px] text-slate-400">Output Frame</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-white">
                    {atlasPlan.frameWidth}×{atlasPlan.frameHeight}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Atlas Sheets</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-white">
                    {atlasPlan.atlases.length} ({atlasPlan.colsPerAtlas}×{atlasPlan.rowsPerAtlas})
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Est. VRAM</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-sky-300">
                    {atlasPlan.vramMb} MB
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Est. Bundle</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#A78BFA]">
                    ~{atlasPlan.estimatedZipMb} MB
                  </div>
                </div>
              </div>

              {/* Core Converter Selectors */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs text-slate-300">
                  <span className="font-medium">Resolution Target</span>
                  <select
                    value={config.resolutionPreset}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        qualityPreset: 'custom',
                        resolutionPreset: e.target.value as ResolutionPresetId,
                      }))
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
                      setConfig((c) => ({
                        ...c,
                        qualityPreset: 'custom',
                        fps: Number(e.target.value) as TargetFpsOption,
                      }))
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

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs text-slate-300">
                  <span className="font-medium">Frame Sampling</span>
                  <select
                    value={config.frameSampling ?? 'uniform'}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        qualityPreset: 'custom',
                        frameSampling: e.target.value as FrameSamplingOption,
                      }))
                    }
                    className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white"
                  >
                    <option value="uniform">Uniform Interval</option>
                    <option value="keyframe_dense">Keyframe Dense (Center Ease)</option>
                  </select>
                </label>

                <label className="block text-xs text-slate-300">
                  <span className="font-medium">Frame Order</span>
                  <select
                    value={config.frameOrder}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, frameOrder: e.target.value as FrameOrderOption }))
                    }
                    className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white"
                  >
                    <option value="forward">Forward Loop</option>
                    <option value="reverse">Reverse</option>
                    <option value="pingpong">Ping-Pong Seamless</option>
                  </select>
                </label>

                <label className="block text-xs text-slate-300">
                  <span className="font-medium">Aspect Ratio</span>
                  <select
                    value={config.aspectRatio}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, aspectRatio: e.target.value as AspectRatioOption }))
                    }
                    className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white"
                  >
                    <option value="original">Original ({videoMeta.width}:{videoMeta.height})</option>
                    <option value="16:9">16:9 Widescreen</option>
                    <option value="21:9">21:9 Ultrawide</option>
                    <option value="16:10">16:10 Tablet</option>
                    <option value="9:16">9:16 Portrait</option>
                  </select>
                </label>

                <label className="block text-xs text-slate-300">
                  <span className="font-medium">Atlas Limit</span>
                  <select
                    value={config.maxAtlasDim}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        maxAtlasDim: Number(e.target.value) as MaxAtlasDimOption,
                      }))
                    }
                    className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[#A78BFA]/20 bg-[#050508] px-3 text-xs text-white"
                  >
                    <option value={4096}>4096 px (Android GPU Safe)</option>
                    <option value={8192}>8192 px (Desktop High VRAM)</option>
                  </select>
                </label>
              </div>

              {/* Numeric Sliders */}
              <div className="space-y-3 border-t border-white/10 pt-3">
                <label className="flex items-center justify-between gap-3 text-xs text-slate-300">
                  <span className="w-32 shrink-0">
                    Max Frames: <strong className="font-mono tabular-nums text-white">{config.frameCount}</strong>
                  </span>
                  <input
                    type="range"
                    min={8}
                    max={96}
                    step={4}
                    value={config.frameCount}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        qualityPreset: 'custom',
                        frameCount: Number(e.target.value),
                      }))
                    }
                    className="w-full cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 text-xs text-slate-300">
                  <span className="w-32 shrink-0">
                    Quality: <strong className="font-mono tabular-nums text-white">{config.compressionQuality ?? 90}%</strong>
                  </span>
                  <input
                    type="range"
                    min={55}
                    max={100}
                    step={5}
                    value={config.compressionQuality ?? 90}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        qualityPreset: 'custom',
                        compressionQuality: Number(e.target.value),
                      }))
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
              </div>

              {atlasPlan.bedrockWarnings.length > 0 && (
                <div className="rounded-2xl border border-amber-400/35 bg-amber-950/25 p-3 text-xs text-amber-200 space-y-1">
                  <div className="flex items-center gap-2 font-semibold text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Bedrock Mobile Memory &amp; Tick Notice
                  </div>
                  {atlasPlan.bedrockWarnings.map((warn, i) => (
                    <p key={i}>{warn}</p>
                  ))}
                </div>
              )}

              {/* Convert / Cancel Controls */}
              <div className="space-y-3 border-t border-white/10 pt-3">
                {!isProcessing ? (
                  <button
                    type="button"
                    onClick={handleGenerateAnimation}
                    className="min-h-[46px] w-full rounded-xl bg-[#A78BFA] px-4 py-2.5 text-sm font-semibold text-[#050508] transition-colors hover:bg-[#D08BFF]"
                  >
                    Convert Video to Bedrock Sprite Atlas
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
                      aria-label="Cancel background conversion"
                      className="min-h-[44px] rounded-xl border border-rose-500/40 bg-rose-950/30 px-3.5 text-xs font-semibold text-rose-300 hover:bg-rose-900/40"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {!isProcessing && <p className="text-xs text-slate-400">{progressLabel}</p>}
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
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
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
                          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                          {downloadingMcpack ? 'Building...' : 'btv-homescreen.mcpack'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {studioTab === 'glass_materials' && (
            <GlassMaterialSelector
              glassState={glassState}
              onChangeGlassState={setGlassState}
              onTriggerLivePreview={() => setPreviewMode('menu')}
              onStatusMessage={(msg) => setCustomStatus(msg)}
            />
          )}

          {studioTab === 'glass_settings' && (
            <div className="space-y-4">
              <LiquidGlassSettingsPanel
                glassState={glassState}
                onChangeGlassState={setGlassState}
                onSyncGlassToPack={() => handleApplySelectedToPack()}
              />

              {/* Optional Legacy Solid Button Override */}
              <div className="btv-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-display text-sm font-bold text-white">
                      Solid Color Theme Override (Classic 9-Slice)
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Optional solid opaque buttons instead of Liquid Glass sprites.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-white">
                    <input
                      type="checkbox"
                      checked={uiConfig.enableCustomButtons}
                      onChange={(e) =>
                        setUiConfig((u) => ({ ...u, enableCustomButtons: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#A78BFA]"
                    />
                    <span>Use Solid Buttons</span>
                  </label>
                </div>

                {uiConfig.enableCustomButtons && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {UI_BUTTON_THEME_PRESETS.map((theme) => {
                      const active = uiConfig.themeId === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => handleButtonThemePresetSelect(theme.id)}
                          className={`flex items-center gap-2.5 rounded-xl border p-2 text-left text-xs ${
                            active ? 'border-[#A78BFA] bg-[#161322]' : 'border-white/10 bg-[#050508]'
                          }`}
                        >
                          <span
                            className="h-5 w-5 shrink-0 rounded border-2"
                            style={{
                              backgroundColor: theme.buttonFillColor,
                              borderColor: theme.buttonBorderColor,
                            }}
                          />
                          <span className="truncate font-semibold text-white">{theme.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {studioTab === 'watermark' && (
            <WatermarkStudioPanel
              glassState={glassState}
              customSplashText={uiConfig.customSplashText}
              onChangeGlassState={setGlassState}
              onChangeSplashText={(txt) =>
                setUiConfig((u) => ({ ...u, customSplashText: txt }))
              }
              onBakeTitleToPack={handleBakeWatermarkLogo}
            />
          )}

          {studioTab === 'export_compat' && (
            <div className="space-y-4">
              {/* Validation Gate & Export Actions */}
              <div className="btv-card p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Pre-Export Pack Validation
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Verifies manifest schema, PBR unlock capability, JSON UI references, and PNG integrity.
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      packValidation.valid ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {packValidation.valid ? 'PASSED' : 'CHECK FAILED'}
                  </span>
                </div>

                <div className="space-y-2">
                  {packValidation.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#050508] p-3 text-xs"
                    >
                      {chk.passed ? (
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                      )}
                      <div>
                        <div className="font-semibold text-white">{chk.label}</div>
                        <div className="mt-0.5 text-slate-400">{chk.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {packValidation.warnings.length > 0 && (
                  <div className="rounded-xl border border-amber-400/35 bg-amber-950/25 p-3 text-xs text-amber-200 space-y-1">
                    {packValidation.warnings.map((w, i) => (
                      <div key={i}>{w}</div>
                    ))}
                  </div>
                )}

                {/* Export Buttons */}
                <div className="grid grid-cols-1 gap-2.5 border-t border-white/10 pt-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleDownloadHomescreenMcpack}
                    disabled={downloadingMcpack || !packValidation.valid}
                    className="min-h-[44px] rounded-xl bg-[#A78BFA] px-4 py-2 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF] disabled:opacity-50 sm:col-span-2"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Layers className="h-4 w-4" aria-hidden="true" />
                      {downloadingMcpack
                        ? 'Packaging btv-homescreen.mcpack...'
                        : 'Download Validated btv-homescreen.mcpack'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportBtvConfig}
                    className="min-h-[42px] rounded-xl border border-[#A78BFA]/30 bg-[#161322] px-3 py-2 text-xs font-medium text-white hover:border-[#A78BFA]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                      Export Config (.json)
                    </span>
                  </button>

                  <label className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#A78BFA]/30 bg-[#161322] px-3 py-2 text-xs font-medium text-white hover:border-[#A78BFA]">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Import Config / .mcpack</span>
                    <input
                      type="file"
                      accept=".json,.mcpack,.zip,application/json"
                      onChange={handleUniversalImport}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleDownloadIndividualAsset}
                    className="min-h-[42px] rounded-xl border border-white/15 bg-[#050508] px-3 py-2 text-xs font-medium text-slate-200 hover:border-white/40 sm:col-span-2"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <FolderArchive className="h-3.5 w-3.5" aria-hidden="true" />
                      Download Raw Background PNG / Atlas
                    </span>
                  </button>
                </div>
              </div>

              {/* 4-Layer Compatibility & Technical Honesty Matrix */}
              <div className="btv-card p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-white">
                  Technical Honesty &amp; Android Bedrock Limits
                </h3>
                <div className="space-y-2.5">
                  {BTV_HOMESCREEN_CAPABILITY_MATRIX.map((row) => (
                    <div
                      key={row.scope}
                      className="rounded-xl border border-white/10 bg-[#050508] p-3 text-xs space-y-1"
                    >
                      <div className="font-semibold text-white">{row.layer}</div>
                      <div className="text-[#A78BFA]">{row.summary}</div>
                      <ul className="list-disc pl-4 text-slate-300 space-y-0.5 pt-0.5">
                        {row.details.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
