import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import {
  Check,
  Columns2,
  Edit3,
  Globe,
  Maximize2,
  Monitor,
  Pause,
  Play,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { FitModeOption, PositionAlignOption } from '../lib/backgroundStudioEngine';
import { PreviewViewportMode, UiCustomizationConfig } from '../lib/homescreenStudioTypes';
import {
  AndroidQualityTier,
  InterfaceMode,
  LiquidGlassState,
  PreviewScreenTab,
  getGlassMaterialDefinition,
} from '../lib/liquidGlassTypes';
import { GlassPanelRect } from '../lib/liquidGlassShader';
import { LiquidGlassWebGLCanvas } from './LiquidGlassWebGLCanvas';

interface WorldPreviewEntry {
  id: string;
  name: string;
  subtitle: string;
  sizeLabel: string;
  thumbGradient: string;
  accentColor: string;
}

const SAMPLE_WORLDS: WorldPreviewEntry[] = [
  {
    id: 'btv_rtx',
    name: 'Better Than Vanilla RTX',
    subtitle: 'Survival · Vibrant Visuals 1.26.66 · Ray Traced',
    sizeLabel: '148 MB',
    thumbGradient: 'linear-gradient(135deg, #1E1B4B 0%, #7C3AED 45%, #F59E0B 100%)',
    accentColor: '#A78BFA',
  },
  {
    id: 'aurora_smp',
    name: 'Aurora Fjord Realm',
    subtitle: 'Creative · Volumetric Caustics & Soft Shadows',
    sizeLabel: '92 MB',
    thumbGradient: 'linear-gradient(135deg, #064E3B 0%, #06B6D4 55%, #3B82F6 100%)',
    accentColor: '#22D3EE',
  },
  {
    id: 'deep_dark',
    name: 'Crimson Bastion Hardcore',
    subtitle: 'Hardcore · Directional Jack O Lanterns',
    sizeLabel: '214 MB',
    thumbGradient: 'linear-gradient(135deg, #450A0A 0%, #DC2626 50%, #FB923C 100%)',
    accentColor: '#F43F5E',
  },
];

interface HomescreenMenuPreviewProps {
  previewMode: PreviewViewportMode;
  onChangePreviewMode: (mode: PreviewViewportMode) => void;
  previewScreen: PreviewScreenTab;
  onChangePreviewScreen: (screen: PreviewScreenTab) => void;
  titleImageUrl: string;
  backgroundName: string;
  mediaKind: 'image' | 'animated_atlas' | 'video';
  imageUrl?: string;
  videoUrl?: string;
  spriteCols?: number;
  spriteRows?: number;
  spriteFrameIdx?: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  fitMode: FitModeOption;
  position: PositionAlignOption;
  oledBlackPreview: boolean;
  uiConfig: UiCustomizationConfig;
  glassState: LiquidGlassState;
  onChangeInterfaceMode: (mode: InterfaceMode) => void;
  onToggleBeforeAfter: () => void;
  statusMetricText: string;
}

function fontCssForFamily(f: 'system' | 'display' | 'mono' | 'serif'): string {
  switch (f) {
    case 'mono':
      return 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    case 'serif':
      return 'Georgia, Cambria, "Times New Roman", Times, serif';
    case 'system':
      return 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    case 'display':
    default:
      return '"Space Grotesk", system-ui, -apple-system, sans-serif';
  }
}

export const HomescreenMenuPreview: React.FC<HomescreenMenuPreviewProps> = ({
  previewMode,
  onChangePreviewMode,
  previewScreen,
  onChangePreviewScreen,
  titleImageUrl,
  backgroundName,
  mediaKind,
  imageUrl,
  videoUrl,
  spriteCols = 1,
  spriteRows = 1,
  spriteFrameIdx = 0,
  isPlaying,
  onTogglePlay,
  fitMode,
  position,
  oledBlackPreview,
  uiConfig,
  glassState,
  onChangeInterfaceMode,
  onToggleBeforeAfter,
  statusMetricText,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const wmMeasureRef = useRef<HTMLDivElement | null>(null);
  const panelNodeMapRef = useRef<Map<string, { el: HTMLElement; radius: number; primary?: boolean }>>(
    new Map(),
  );

  const [clickedMenuAction, setClickedMenuAction] = useState<string | null>(null);
  const [hoveredBtn, setHoveredBtn] = useState<string | null>(null);
  const [selectedWorldId, setSelectedWorldId] = useState<string>('btv_rtx');
  const [worldDialog, setWorldDialog] = useState<{ mode: 'edit' | 'create'; worldName: string } | null>(
    null,
  );
  const [measuredPanels, setMeasuredPanels] = useState<GlassPanelRect[]>([]);
  const [measuredWmRect, setMeasuredWmRect] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
    fontSizePx: number;
  } | null>(null);
  const [webglStatus, setWebglStatus] = useState<{
    backend: 'webgl' | 'canvas2d';
    quality: Exclude<AndroidQualityTier, 'auto'>;
  }>({ backend: 'webgl', quality: 'balanced' });

  const registerGlassRef = useCallback(
    (key: string, radius: number, primary = false) =>
      (el: HTMLElement | null) => {
        if (el) {
          panelNodeMapRef.current.set(key, { el, radius, primary });
        } else {
          panelNodeMapRef.current.delete(key);
        }
      },
    [],
  );

  const measureGeometry = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const stageRect = stage.getBoundingClientRect();
    if (stageRect.width < 10 || stageRect.height < 10) return;

    const rects: GlassPanelRect[] = [];
    for (const [key, entry] of panelNodeMapRef.current.entries()) {
      const r = entry.el.getBoundingClientRect();
      if (r.width > 4 && r.height > 4) {
        rects.push({
          x: r.left - stageRect.left,
          y: r.top - stageRect.top,
          w: r.width,
          h: r.height,
          radius: entry.radius,
          hovered: hoveredBtn === key,
          primary: entry.primary,
        });
      }
    }
    setMeasuredPanels(rects);

    if (wmMeasureRef.current) {
      const wr = wmMeasureRef.current.getBoundingClientRect();
      const computedSize = parseFloat(window.getComputedStyle(wmMeasureRef.current).fontSize) || 20;
      setMeasuredWmRect({
        x: wr.left - stageRect.left,
        y: wr.top - stageRect.top,
        w: wr.width,
        h: wr.height,
        fontSizePx: computedSize,
      });
    } else {
      setMeasuredWmRect(null);
    }
  }, [hoveredBtn]);

  useLayoutEffect(() => {
    measureGeometry();
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measureGeometry());
    ro.observe(stage);
    return () => ro.disconnect();
  }, [
    measureGeometry,
    previewMode,
    previewScreen,
    glassState.interfaceMode,
    glassState.layout.navLayout,
    glassState.layout.navPosition,
    glassState.layout.buttonSpacingPx,
    glassState.layout.panelHeightPx,
    glassState.layout.cornerRadiusPx,
    glassState.watermark.enabled,
    glassState.watermark.mode,
    glassState.watermark.text,
    glassState.watermark.fontSizePx,
    glassState.watermark.anchor,
    glassState.watermark.offsetX,
    glassState.watermark.offsetY,
    worldDialog,
  ]);

  const frameWrapperClass =
    previewMode === 'mobile'
      ? 'mx-auto aspect-[9/16] min-h-[430px] w-full max-w-[300px] rounded-[28px] border-2 border-[#A78BFA]/35'
      : previewMode === 'fullscreen'
        ? 'aspect-[16/9] w-full rounded-xl'
        : previewMode === 'landscape'
          ? 'aspect-[20/9] min-h-[300px] w-full rounded-2xl border border-[#A78BFA]/30'
          : 'aspect-video min-h-[330px] w-full rounded-xl';

  const isCompactMode = previewMode === 'landscape' || previewMode === 'mobile';
  const isTransparentMode = glassState.interfaceMode === 'completely_transparent';
  const isLiquidGlassMode = glassState.interfaceMode === 'liquid_glass';
  const activeMaterial = getGlassMaterialDefinition(glassState.selectedMaterialId);
  const wm = glassState.watermark;
  const tm = glassState.transparentMode;
  const lay = glassState.layout;

  const isWebGLWatermark =
    isLiquidGlassMode &&
    wm.enabled &&
    wm.mode === 'liquid_glass_text' &&
    webglStatus.backend === 'webgl' &&
    !lay.showBeforeAfter;

  const getGlassButtonTextStyle = (key: string): React.CSSProperties => {
    if (isTransparentMode) {
      const hov = hoveredBtn === key;
      return {
        fontFamily: fontCssForFamily(tm.fontFamily),
        fontWeight: tm.fontWeight,
        fontSize: `${isCompactMode ? Math.max(11, tm.fontSizePx - 2) : tm.fontSizePx}px`,
        letterSpacing: `${tm.letterSpacingPx}px`,
        color: hov ? tm.hoverColor : tm.textColor,
        textShadow: tm.textGlow
          ? `0 0 14px ${hov ? tm.hoverColor : tm.textColor}88, 0 2px 6px rgba(0,0,0,0.85)`
          : tm.textShadow
            ? '0 2px 6px rgba(0,0,0,0.9)'
            : 'none',
        transition: `all ${lay.transitionMs}ms ease`,
      };
    }

    const fallback2dBg =
      webglStatus.backend === 'canvas2d'
        ? `rgba(255,255,255,${(1 - glassState.materialParams.transparency) * 0.45})`
        : 'transparent';

    return {
      borderRadius: `${lay.cornerRadiusPx}px`,
      minHeight: `${isCompactMode ? Math.max(30, lay.panelHeightPx - 8) : lay.panelHeightPx}px`,
      fontSize: `${isCompactMode ? Math.max(11, lay.typographySizePx - 1) : lay.typographySizePx}px`,
      backgroundColor: fallback2dBg,
      backdropFilter: webglStatus.backend === 'canvas2d' ? `blur(${Math.round(glassState.materialParams.blur * 14)}px)` : undefined,
      color: '#F8FAFC',
      textShadow: '0 1px 4px rgba(0,0,0,0.85)',
      transition: `transform ${lay.transitionMs}ms ease, color ${lay.transitionMs}ms ease`,
    };
  };

  const navContainerPositionClass =
    lay.navPosition === 'left'
      ? 'items-start'
      : 'items-center';

  const watermarkJustifyClass =
    wm.anchor === 'top_left'
      ? 'items-start'
      : wm.anchor === 'top_right'
        ? 'items-end'
        : 'items-center';

  const renderMainMenuContent = (forceClassicBefore = false) => {
    const buttons = [
      { id: 'play', label: 'Play', primary: true, Icon: Play },
      { id: 'settings', label: 'Settings', primary: false, Icon: SlidersHorizontal },
      { id: 'store', label: 'Marketplace', primary: false, Icon: ShoppingBag },
      { id: 'dressing', label: 'Dressing Room', primary: false, Icon: User },
      { id: 'global_res', label: 'Global Packs', primary: false, Icon: Sparkles },
    ];

    const stackHorizontal = lay.navLayout === 'horizontal' && previewMode !== 'mobile';

    return (
      <div
        className={`relative z-10 flex h-full flex-col justify-between ${
          isCompactMode ? 'p-2.5 sm:p-4' : 'p-3.5 sm:p-5'
        }`}
      >
        {/* Top / Independent Watermark + Splash */}
        <div
          className={`flex flex-col ${watermarkJustifyClass}`}
          style={{
            transform: `translate(${wm.offsetX}px, ${wm.offsetY}px)`,
            opacity: wm.opacity,
          }}
        >
          {wm.enabled && (
            <div className="relative flex flex-col items-center">
              {wm.mode === 'image' ? (
                <img
                  src={wm.imageUrl || titleImageUrl}
                  alt="Custom BTV Logo"
                  referrerPolicy="no-referrer"
                  className={`${
                    isCompactMode ? 'max-h-9' : 'max-h-14'
                  } w-auto ${wm.imageFit === 'cover' ? 'object-cover' : 'object-contain'} ${
                    wm.clipMask ? 'rounded-xl border border-white/25' : ''
                  }`}
                  style={{
                    transform: `scale(${wm.imageScale})`,
                    filter: wm.shadow ? 'drop-shadow(0 6px 18px rgba(0,0,0,0.88))' : undefined,
                  }}
                />
              ) : (
                <div
                  ref={forceClassicBefore ? undefined : wmMeasureRef}
                  className="max-w-full select-none overflow-hidden text-ellipsis px-3 py-1 text-center uppercase whitespace-nowrap"
                  style={{
                    fontFamily: fontCssForFamily(wm.fontFamily),
                    fontSize: `clamp(13px, 3.6vw, ${isCompactMode ? Math.max(13, Math.round(wm.fontSizePx * 0.72)) : wm.fontSizePx}px)`,
                    fontWeight: wm.fontWeight,
                    letterSpacing: `${Math.min(wm.letterSpacingPx, 1.8)}px`,
                    color:
                      !forceClassicBefore && isWebGLWatermark
                        ? 'transparent'
                        : wm.color,
                    textShadow:
                      !forceClassicBefore && isWebGLWatermark
                        ? 'none'
                        : wm.glow
                          ? `0 0 18px ${glassState.materialParams.tintColor}, 0 2px 10px rgba(0,0,0,0.92)`
                          : wm.shadow
                            ? '0 3px 10px rgba(0,0,0,0.95)'
                            : 'none',
                  }}
                >
                  {wm.text.trim() || 'BETTER THEN VANILLA'}
                </div>
              )}

              {uiConfig.customSplashText.trim().length > 0 && (
                <div className="-mt-0.5 rotate-[-3deg] font-mono text-[10px] font-bold text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] sm:text-xs">
                  {uiConfig.customSplashText}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Interactive Main Menu Buttons */}
        <div
          className={`flex flex-col ${navContainerPositionClass} ${
            lay.navPosition === 'bottom' ? 'mt-auto mb-2' : ''
          }`}
        >
          <div
            className={
              stackHorizontal
                ? 'flex flex-wrap items-center justify-center'
                : `flex w-full flex-col ${
                    previewMode === 'mobile'
                      ? 'max-w-[215px]'
                      : 'max-w-[248px] sm:max-w-[272px]'
                  }`
            }
            style={{
              gap: `${isTransparentMode ? tm.buttonSpacingPx : lay.buttonSpacingPx}px`,
              alignItems:
                isTransparentMode && tm.alignment === 'left'
                  ? 'flex-start'
                  : undefined,
            }}
          >
            {buttons.map(({ id, label, primary, Icon }) => {
              const matchedHeight = isCompactMode
                ? Math.max(30, lay.panelHeightPx - 8)
                : lay.panelHeightPx;
              const matchedFont = isCompactMode
                ? Math.max(11, lay.typographySizePx - 1)
                : lay.typographySizePx;
              const classicStyle: React.CSSProperties = forceClassicBefore
                ? {
                    backgroundColor: primary ? '#2f6c1e' : '#2d2f36',
                    borderColor: primary ? '#86efac' : '#64748b',
                    borderWidth: '1px',
                    borderRadius: `${lay.cornerRadiusPx}px`,
                    color: '#ffffff',
                    minHeight: `${matchedHeight}px`,
                    fontSize: `${matchedFont}px`,
                  }
                : getGlassButtonTextStyle(id);

              return (
                <button
                  key={id}
                  ref={
                    forceClassicBefore
                      ? undefined
                      : isLiquidGlassMode
                        ? registerGlassRef(id, lay.cornerRadiusPx, primary)
                        : undefined
                  }
                  type="button"
                  data-testid={forceClassicBefore ? undefined : `preview-menu-btn-${id}`}
                  onMouseEnter={() => setHoveredBtn(id)}
                  onMouseLeave={() => setHoveredBtn(null)}
                  onClick={() =>
                    setClickedMenuAction(
                      id === 'play'
                        ? 'Opening World Selection preview...'
                        : `${label} action preserves native Bedrock start_screen.json binding.`,
                    )
                  }
                  onDoubleClick={() => {
                    if (id === 'play') onChangePreviewScreen('world_selection');
                  }}
                  style={classicStyle}
                  className={`flex items-center justify-center font-semibold tracking-wide ${
                    stackHorizontal ? 'px-4 py-1.5' : 'w-full px-3 py-1'
                  } ${
                    isTransparentMode && !forceClassicBefore
                      ? 'border-0 bg-transparent hover:scale-[1.03]'
                      : forceClassicBefore
                        ? 'border'
                        : 'border border-transparent hover:scale-[1.01]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {(isTransparentMode ? tm.showIcons : id !== 'play') && (
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className={isTransparentMode ? 'uppercase' : ''}>{label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-200/90 drop-shadow sm:text-xs">
          <span>
            {forceClassicBefore
              ? 'Vanilla Classic Baseline'
              : isTransparentMode
                ? 'Completely Transparent · Pure Text UI'
                : `${activeMaterial.name} · WebGL Refraction`}
          </span>
          <span className="font-mono tabular-nums">v1.26.66</span>
        </div>
      </div>
    );
  };

  const renderWorldSelectionContent = (forceClassicBefore = false) => {
    const selectedWorld =
      SAMPLE_WORLDS.find((w) => w.id === selectedWorldId) ?? SAMPLE_WORLDS[0];

    return (
      <div
        className={`relative z-10 flex h-full flex-col justify-between ${
          isCompactMode ? 'p-2.5 sm:p-3.5' : 'p-3.5 sm:p-4'
        }`}
      >
        {/* Top Navigation Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
            <span className="font-display text-xs font-bold uppercase tracking-wider text-white sm:text-sm drop-shadow">
              Worlds
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              ref={
                forceClassicBefore
                  ? undefined
                  : isLiquidGlassMode
                    ? registerGlassRef('world_create', Math.min(12, lay.cornerRadiusPx), true)
                    : undefined
              }
              onMouseEnter={() => setHoveredBtn('world_create')}
              onMouseLeave={() => setHoveredBtn(null)}
              onClick={() =>
                setWorldDialog({ mode: 'create', worldName: 'New BTV Vibrant World' })
              }
              style={
                forceClassicBefore
                  ? {
                      backgroundColor: '#2f6c1e',
                      borderColor: '#86efac',
                      borderWidth: '2px',
                      borderRadius: '4px',
                      color: '#fff',
                    }
                  : getGlassButtonTextStyle('world_create')
              }
              className={`min-h-[32px] px-3 py-1 text-[11px] font-semibold ${
                isTransparentMode && !forceClassicBefore ? 'bg-transparent' : ''
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <Plus className="h-3 w-3" aria-hidden="true" />
                Create New World
              </span>
            </button>
          </div>
        </div>

        {/* World Cards List with Visible Thumbnails Behind Glass */}
        <div
          className="my-auto grid grid-cols-1 gap-2 py-2"
          data-testid={forceClassicBefore ? undefined : 'world-selection-list'}
        >
          {SAMPLE_WORLDS.map((w) => {
            const isSelected = w.id === selectedWorldId;
            const panelKey = `world_card_${w.id}`;
            return (
              <div
                key={w.id}
                ref={
                  forceClassicBefore
                    ? undefined
                    : isLiquidGlassMode
                      ? registerGlassRef(panelKey, lay.cornerRadiusPx, isSelected)
                      : undefined
                }
                onMouseEnter={() => setHoveredBtn(panelKey)}
                onMouseLeave={() => setHoveredBtn(null)}
                onClick={() => setSelectedWorldId(w.id)}
                style={
                  forceClassicBefore
                    ? {
                        backgroundColor: isSelected ? '#3f4149' : '#262830',
                        borderColor: isSelected ? '#86efac' : '#475569',
                        borderWidth: '2px',
                        borderRadius: '4px',
                      }
                    : {
                        borderRadius: `${lay.cornerRadiusPx}px`,
                        borderColor:
                          isTransparentMode
                            ? 'transparent'
                            : isSelected
                              ? w.accentColor
                              : 'transparent',
                        borderWidth: isSelected && !isTransparentMode ? '1.5px' : '1px',
                        backgroundColor:
                          isTransparentMode
                            ? 'transparent'
                            : webglStatus.backend === 'canvas2d'
                              ? `rgba(255,255,255,${(1 - glassState.materialParams.transparency) * 0.4})`
                              : 'transparent',
                      }
                }
                className="flex cursor-pointer items-center justify-between gap-2.5 p-2 transition-all"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className="h-9 w-14 shrink-0 rounded-lg border border-white/25 shadow-inner sm:h-10 sm:w-16"
                    style={{ background: w.thumbGradient }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="truncate font-display text-xs font-bold drop-shadow"
                        style={{
                          color: isTransparentMode && isSelected ? tm.hoverColor : '#FFFFFF',
                          textShadow:
                            isTransparentMode && tm.textGlow
                              ? `0 0 12px ${isSelected ? tm.hoverColor : tm.textColor}88, 0 2px 6px rgba(0,0,0,0.9)`
                              : undefined,
                        }}
                      >
                        {w.name}
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="truncate text-[10px] text-slate-200/85 drop-shadow">
                      {w.subtitle} · {w.sizeLabel}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      setSelectedWorldId(w.id);
                      setClickedMenuAction(`Launching "${w.name}" with Vibrant Visuals...`);
                    }}
                    className={`min-h-[28px] rounded-lg px-2.5 text-[10px] font-semibold text-white transition-colors ${
                      isTransparentMode && !forceClassicBefore
                        ? 'border-0 bg-transparent hover:text-[#22D3EE]'
                        : 'border border-white/25 bg-white/10 hover:bg-white/20'
                    }`}
                  >
                    Play
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit ${w.name}`}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      setSelectedWorldId(w.id);
                      setWorldDialog({ mode: 'edit', worldName: w.name });
                    }}
                    className={`min-h-[28px] min-w-[28px] rounded-lg px-1.5 text-slate-100 transition-colors ${
                      isTransparentMode && !forceClassicBefore
                        ? 'border-0 bg-transparent hover:text-[#22D3EE]'
                        : 'border border-white/20 bg-white/10 hover:bg-white/20'
                    }`}
                  >
                    <Edit3 className="mx-auto h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Inline World Edit / Create Glass Dialog */}
        {worldDialog && !forceClassicBefore && (
          <div
            role="dialog"
            aria-label={worldDialog.mode === 'create' ? 'Create New World' : 'Edit World Settings'}
            className="absolute inset-x-4 bottom-8 z-20 rounded-2xl border border-[#A78BFA]/60 bg-[#0F0D15]/85 p-3 text-xs text-white backdrop-blur-md shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="font-display">
                {worldDialog.mode === 'create'
                  ? `Create World · ${worldDialog.worldName}`
                  : `World Settings · ${worldDialog.worldName}`}
              </strong>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setWorldDialog(null)}
                className="rounded-lg border border-white/15 p-1 text-slate-300 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-300">
              Previewing translucent glass modal panel. In Bedrock 1.26.66, legacy JSON UI styles dialog_background_opaque.png while Ore UI Play screens are locked by Mojang.
            </p>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-200/90 drop-shadow">
          <span>Selected: {selectedWorld.name}</span>
          <span className="font-mono text-[#22D3EE]">
            WebGL Preview · Legacy Play JSON + Ore UI Note
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="btv-card overflow-hidden">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#A78BFA]/15 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'main_menu', label: 'Main Menu' },
              { id: 'world_selection', label: 'World Selection' },
            ] as const
          ).map(({ id, label }) => {
            const active = previewScreen === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangePreviewScreen(id)}
                aria-pressed={active}
                className={`min-h-[36px] rounded-xl px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#22D3EE] text-[#050508]'
                    : 'border border-white/10 bg-[#0F0D15] text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}

          <span className="mx-0.5 h-5 w-px bg-white/10 hidden sm:inline-block" aria-hidden="true" />

          {(
            [
              { id: 'menu', label: '16:9', Icon: Monitor },
              { id: 'mobile', label: 'Mobile', Icon: Smartphone },
              { id: 'landscape', label: 'Wide', Icon: Monitor },
              { id: 'fullscreen', label: 'Clean', Icon: Maximize2 },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = previewMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangePreviewMode(id)}
                aria-pressed={active}
                className={`min-h-[36px] rounded-xl px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#A78BFA] text-[#050508]'
                    : 'border border-white/10 bg-[#0F0D15] text-slate-300 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onChangeInterfaceMode(
                isTransparentMode ? 'liquid_glass' : 'completely_transparent',
              )
            }
            className="min-h-[34px] rounded-xl border border-[#A78BFA]/35 bg-[#161322] px-2.5 py-1 text-[11px] font-semibold text-white hover:border-[#A78BFA] whitespace-nowrap shrink-0"
          >
            {isTransparentMode ? 'Transparent UI' : activeMaterial.name}
          </button>

          <button
            type="button"
            onClick={onToggleBeforeAfter}
            aria-pressed={lay.showBeforeAfter}
            className={`min-h-[34px] rounded-xl border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 ${
              lay.showBeforeAfter
                ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]'
                : 'border-white/10 bg-[#0F0D15] text-slate-300 hover:text-white'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <Columns2 className="h-3 w-3" aria-hidden="true" />
              Compare
            </span>
          </button>

          {(mediaKind === 'video' || mediaKind === 'animated_atlas') && (
            <button
              type="button"
              onClick={onTogglePlay}
              className="min-h-[34px] rounded-xl border border-white/10 bg-[#161322] px-2.5 py-1 text-[11px] font-medium text-slate-100 hover:border-[#A78BFA]/50 whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-1">
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {isPlaying ? 'Pause' : 'Play'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive WebGL Optical Preview Stage */}
      <div
        className={`p-3 sm:p-4 ${oledBlackPreview ? 'bg-[#000000]' : 'bg-[#0F0D15]'}`}
        data-testid="homescreen-live-preview"
      >
        <div
          ref={stageRef}
          className={`relative overflow-hidden ${
            oledBlackPreview ? 'bg-[#000000]' : 'bg-[#0F0D15]'
          } ${frameWrapperClass}`}
        >
          {/* Real-Time WebGL Shader Layer */}
          <LiquidGlassWebGLCanvas
            mediaKind={mediaKind}
            imageUrl={imageUrl}
            videoUrl={videoUrl}
            spriteCols={spriteCols}
            spriteRows={spriteRows}
            spriteFrameIdx={spriteFrameIdx}
            isPlaying={isPlaying}
            fitMode={fitMode}
            position={position}
            materialId={glassState.selectedMaterialId}
            params={glassState.materialParams}
            interfaceMode={glassState.interfaceMode}
            panels={previewMode === 'fullscreen' ? [] : measuredPanels}
            watermark={wm}
            watermarkRect={measuredWmRect}
            animatedReflections={lay.animatedReflections}
            backgroundMotion={lay.backgroundMotion}
            animationSpeed={lay.animationSpeed}
            androidQuality={lay.androidQuality}
            reducedMotion={lay.reducedMotion}
            beforeAfterActive={lay.showBeforeAfter}
            beforeAfterSplitPct={lay.beforeAfterSplitPct}
            onWebGLStatusChange={setWebglStatus}
          />

          {/* Optional Contrast Vignette */}
          {uiConfig.previewVignette && (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/40" />
          )}

          {/* Classic Vanilla Left-Half Overlay when Before/After Comparison is Active */}
          {previewMode !== 'fullscreen' && lay.showBeforeAfter && (
            <div
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - lay.beforeAfterSplitPct}% 0 0)` }}
            >
              {previewScreen === 'world_selection'
                ? renderWorldSelectionContent(true)
                : renderMainMenuContent(true)}
            </div>
          )}

          {/* Active Interactive UI Layer (Main Menu or World Selection) */}
          {previewMode !== 'fullscreen' &&
            (lay.showBeforeAfter ? (
              <div
                className="absolute inset-0 z-10 overflow-hidden"
                style={{ clipPath: `inset(0 0 0 ${lay.beforeAfterSplitPct}%)` }}
              >
                {previewScreen === 'world_selection'
                  ? renderWorldSelectionContent(false)
                  : renderMainMenuContent(false)}
              </div>
            ) : previewScreen === 'world_selection' ? (
              renderWorldSelectionContent(false)
            ) : (
              renderMainMenuContent(false)
            ))}

          {/* Split Divider Handle */}
          {previewMode !== 'fullscreen' && lay.showBeforeAfter && (
            <div
              className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-[#22D3EE]"
              style={{ left: `${lay.beforeAfterSplitPct}%` }}
            >
              <span className="absolute bottom-7 -translate-x-1/2 rounded-md bg-[#050508]/90 px-2 py-0.5 font-mono text-[10px] text-[#22D3EE] whitespace-nowrap">
                Vanilla | Glass
              </span>
            </div>
          )}

          {/* Bottom Bar inside Fullscreen Mode */}
          {previewMode === 'fullscreen' && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 py-3 text-xs text-slate-200">
              <span className="truncate font-medium">{backgroundName}</span>
              <span className="font-mono text-[#A78BFA] tabular-nums">{statusMetricText}</span>
            </div>
          )}
        </div>
      </div>

      {/* Honest Simulation vs Bedrock Export Strip */}
      <div className="border-t border-[#A78BFA]/15 bg-[#050508] px-4 py-3 text-xs text-slate-300 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-slate-200">
            {clickedMenuAction ??
              `${previewScreen === 'world_selection' ? 'World Selection' : 'Main Menu'} · ${
                isTransparentMode ? 'Completely Transparent' : activeMaterial.name
              } (${webglStatus.backend === 'webgl' ? `WebGL Optical · ${webglStatus.quality}` : '2D Fallback'})`}
          </span>
          <span className="font-mono text-[11px] text-[#22D3EE]">
            WebGL Refraction = Website Sim · Translucent 9-Slice Sprites + title.png = .mcpack
          </span>
        </div>
      </div>
    </div>
  );
};
