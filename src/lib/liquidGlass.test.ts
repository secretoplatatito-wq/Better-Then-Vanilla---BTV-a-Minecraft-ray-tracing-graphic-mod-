import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import {
  GLASS_MATERIAL_CATALOG,
  applyCustomGlassPreset,
  createDefaultLiquidGlassState,
  deleteCustomGlassPreset,
  duplicateCustomGlassPreset,
  exportGlassPresetJson,
  getGlassMaterialDefinition,
  importGlassPresetJson,
  normalizeLiquidGlassState,
  renameCustomGlassPreset,
  restoreDefaultGlassState,
  saveCustomGlassPreset,
} from './liquidGlassTypes';
import {
  MAX_WEBGL_GLASS_PANELS,
  computeBgFitTransform,
  computeSafeWebGLSourceSize,
  packGlassUniforms,
  resolveEffectiveAndroidQuality,
} from './liquidGlassShader';
import {
  buildLiquidGlassPackExtras,
  renderLiquidGlassNineSlicePng,
} from './homescreenLibraryRenderer';
import {
  validateAndParseBtvConfig,
  validateHomescreenPackage,
} from './homescreenStudioTypes';
import { DEFAULT_BACKGROUND_STUDIO_CONFIG } from './backgroundStudioEngine';
import { DEFAULT_UI_CUSTOMIZATION } from './homescreenStudioTypes';
import { generateBedrockHomescreenFiles } from '../generators/pcAndBedrockFiles';
import { generateBedrockBinaryAssets } from '../generators/bedrockTextures';
import { createPackageBlob } from '../generators/zipExporter';

test('Liquid Glass material catalog provides all 8 required optical materials with adaptive params', () => {
  assert.equal(GLASS_MATERIAL_CATALOG.length, 8);
  const names = GLASS_MATERIAL_CATALOG.map((m) => m.name);
  for (const required of [
    'Crystal Glass',
    'Smoked Glass',
    'Iridescent Glass',
    'Frosted Glass',
    'Tinted Glass',
    'Liquid Crystal',
    'Water Glass',
    'Invisible Glass',
  ]) {
    assert.ok(names.includes(required), `Missing required glass preset: ${required}`);
  }

  assert.ok(getGlassMaterialDefinition('frosted').emphasizedParams.includes('blur'));
  assert.ok(getGlassMaterialDefinition('crystal').emphasizedParams.includes('refraction'));
  assert.ok(getGlassMaterialDefinition('iridescent').emphasizedParams.includes('chromaticAberration'));
  assert.ok(getGlassMaterialDefinition('water').emphasizedParams.includes('distortion'));
  assert.ok(getGlassMaterialDefinition('smoked').defaults.transparency < 0.7);
  assert.ok(getGlassMaterialDefinition('invisible').defaults.transparency >= 0.94);
});

test('WebGL uniform packing, Android quality tiering, and texture size ceilings work cleanly', () => {
  assert.equal(resolveEffectiveAndroidQuality('auto', 2, 4), 'low');
  assert.equal(resolveEffectiveAndroidQuality('auto', 8, 8), 'high');
  assert.equal(resolveEffectiveAndroidQuality('balanced', 16, 16), 'balanced');

  const safe4k = computeSafeWebGLSourceSize(4096, 3500, 'low', 4096);
  assert.ok(safe4k.width <= 960 && safe4k.height <= 960 && safe4k.scaled);

  const fit = computeBgFitTransform(400, 700, 1280, 720, 'cover', 'center');
  assert.ok(fit.uvScale[0] < 1 && fit.uvScale[1] === 1);

  const state = createDefaultLiquidGlassState();
  const packedGlass = packGlassUniforms({
    materialId: 'iridescent',
    params: getGlassMaterialDefinition('iridescent').defaults,
    interfaceMode: 'liquid_glass',
    panels: Array.from({ length: 16 }, (_, idx) => ({
      x: 10,
      y: idx * 40,
      w: 220,
      h: 36,
      radius: 12,
      hovered: idx === 0,
      primary: idx === 0,
    })),
    quality: 'balanced',
    reducedMotion: false,
  });
  assert.equal(packedGlass.panelCount, MAX_WEBGL_GLASS_PANELS);
  assert.equal(packedGlass.blurSamples, 4);
  assert.equal(packedGlass.iridescenceStrength, 1);

  // Completely Transparent mode disables glass box panels in WebGL shader
  const packedTransparent = packGlassUniforms({
    materialId: state.selectedMaterialId,
    params: state.materialParams,
    interfaceMode: 'completely_transparent',
    panels: [{ x: 10, y: 10, w: 200, h: 40, radius: 12 }],
    quality: 'high',
    reducedMotion: true,
  });
  assert.equal(packedTransparent.panelCount, 0);
  assert.equal(packedTransparent.animationIntensity, 0);
});

test('Custom Glass Preset CRUD, JSON import/export, and restore defaults preserve valid state', () => {
  let state = createDefaultLiquidGlassState();
  state.selectedMaterialId = 'water';
  state.materialParams = { ...getGlassMaterialDefinition('water').defaults, distortion: 0.92 };

  state = saveCustomGlassPreset(state, 'Deep Ocean Glass');
  assert.equal(state.customPresets.length, 1);
  const savedId = state.customPresets[0].id;

  state = renameCustomGlassPreset(state, savedId, 'Arctic Ripple');
  assert.equal(state.customPresets[0].name, 'Arctic Ripple');

  state = duplicateCustomGlassPreset(state, savedId);
  assert.equal(state.customPresets.length, 2);
  assert.ok(state.customPresets[0].name.includes('Copy'));

  const exportedJson = exportGlassPresetJson(state.customPresets[0]);
  const imported = importGlassPresetJson(state, exportedJson);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.state.customPresets.length, 3);
    assert.equal(imported.state.materialParams.distortion, 0.92);
    state = imported.state;
  }

  state = applyCustomGlassPreset(state, savedId);
  assert.equal(state.activePresetId, savedId);

  state = deleteCustomGlassPreset(state, savedId);
  assert.equal(state.customPresets.length, 2);

  const restored = restoreDefaultGlassState(true, state.customPresets);
  assert.equal(restored.selectedMaterialId, 'crystal');
  assert.equal(restored.customPresets.length, 2);

  // Config v1 round-trip with liquidGlass block
  const cfgPayload = {
    schema: 'btv_homescreen_config_v1' as const,
    version: 1 as const,
    exportedAt: new Date().toISOString(),
    selectedBackgroundId: 'builtin_aurora_fjord',
    selectedBackgroundName: 'Aurora Borealis Fjord',
    selectedMode: 'static' as const,
    previewMode: 'menu' as const,
    studioConfig: DEFAULT_BACKGROUND_STUDIO_CONFIG,
    uiCustomization: DEFAULT_UI_CUSTOMIZATION,
    liquidGlass: state,
  };
  const parsedCfg = validateAndParseBtvConfig(JSON.stringify(cfgPayload));
  assert.equal(parsedCfg.ok, true);
  if (parsedCfg.ok) {
    assert.equal(parsedCfg.config.liquidGlass?.selectedMaterialId, 'water');
    assert.equal(parsedCfg.config.liquidGlass?.customPresets.length, 2);
  }

  // Malformed glass state recovers safely without crashing
  const recovered = normalizeLiquidGlassState({ selectedMaterialId: 'unknown', materialParams: { transparency: 99 } });
  assert.equal(recovered.selectedMaterialId, 'crystal');
  assert.ok(recovered.materialParams.transparency <= 0.99);
});

test('Bedrock Liquid Glass & Completely Transparent 9-slice PNGs + btv-homescreen.mcpack bundle cleanly', async () => {
  const glassPng = renderLiquidGlassNineSlicePng({
    transparentOnly: false,
    tintColor: '#22D3EE',
    transparency: 0.78,
    edgeHighlight: 0.85,
    reflection: 0.7,
    stateVariant: 'default',
  });
  assert.equal(glassPng[0], 0x89);
  assert.equal(glassPng[1], 0x50);

  const transparentPng = renderLiquidGlassNineSlicePng({
    transparentOnly: true,
    tintColor: '#FFFFFF',
    transparency: 0.95,
    edgeHighlight: 0.5,
    reflection: 0.5,
    stateVariant: 'default',
  });
  assert.equal(transparentPng[0], 0x89);

  const glassState = createDefaultLiquidGlassState();
  glassState.selectedMaterialId = 'iridescent';
  const extras = buildLiquidGlassPackExtras(glassState);
  assert.ok(extras.some((f) => f.path === 'textures/ui/button_borderless_light.png'));
  assert.ok(extras.some((f) => f.path === 'textures/ui/mainbanners.png'));
  assert.ok(extras.some((f) => f.path === 'textures/ui/dialog_background_opaque.png'));

  const liquidGlassUiConfig = {
    interfaceMode: 'liquid_glass' as const,
    materialId: 'iridescent',
    navLayout: 'horizontal' as const,
    includeLegacyPlayScreen: true,
  };
  const homeFiles = generateBedrockHomescreenFiles({ liquidGlassUiConfig });
  assert.ok(homeFiles.some((f) => f.path === 'ui/play_screen.json'));
  assert.ok(homeFiles.some((f) => f.path === 'ui/_global_variables.json'));

  const binaries = generateBedrockBinaryAssets('bedrock_homescreen', {
    uiButtonExtras: extras,
    extraFiles: extras,
  });
  const validation = validateHomescreenPackage({ files: homeFiles, binaries });
  assert.equal(validation.valid, true);

  const blob = await createPackageBlob(homeFiles, 'bedrock_homescreen', {
    uiButtonExtras: extras,
    liquidGlassUiConfig,
  });
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  assert.ok(zip.file('ui/play_screen.json'));
  assert.ok(zip.file('ui/_global_variables.json'));
  assert.ok(zip.file('textures/ui/button_borderless_light.png'));
  assert.ok(zip.file('textures/ui/BannersLight.png'));
});
