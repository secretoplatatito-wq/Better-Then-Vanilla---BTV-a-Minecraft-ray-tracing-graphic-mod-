import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildPresetSettings } from './btvConfig';
import { DEFAULT_BACKGROUND_STUDIO_CONFIG } from './backgroundStudioEngine';
import {
  DEFAULT_UI_CUSTOMIZATION,
  serializeBtvConfig,
  validateAndParseBtvConfig,
  validateHomescreenPackage,
  validateImportedMediaBytes,
} from './homescreenStudioTypes';
import {
  buildCustomButtonTexturesBundle,
  importHomescreenArchive,
} from './homescreenLibraryRenderer';
import { encodeRgbaPng, generateBedrockBinaryAssets } from '../generators/bedrockTextures';
import { generateBedrockHomescreenFiles } from '../generators/pcAndBedrockFiles';
import { buildAllPackages, createPackageBlob } from '../generators/zipExporter';

function assertPng(bytes: Uint8Array, label: string): void {
  assert.ok(bytes.length > 24, `${label} must be > 24 bytes`);
  assert.equal(bytes[0], 0x89, `${label} byte 0 must be 0x89`);
  assert.equal(bytes[1], 0x50, `${label} byte 1 must be 'P'`);
  assert.equal(bytes[2], 0x4e, `${label} byte 2 must be 'N'`);
  assert.equal(bytes[3], 0x47, `${label} byte 3 must be 'G'`);
}

test('BTV config serialize and validateAndParseBtvConfig round-trip + invalid rejection', () => {
  const raw = serializeBtvConfig({
    schema: 'btv_homescreen_config_v1',
    version: 1,
    exportedAt: '2026-12-10T00:00:00.000Z',
    selectedBackgroundId: 'builtin_aurora_fjord',
    selectedBackgroundName: 'Aurora Borealis Fjord',
    selectedMode: 'animated',
    previewMode: 'mobile',
    studioConfig: {
      ...DEFAULT_BACKGROUND_STUDIO_CONFIG,
      fps: 60,
      qualityPreset: 'high_quality',
    },
    uiCustomization: {
      ...DEFAULT_UI_CUSTOMIZATION,
      enableCustomButtons: true,
      customSplashText: 'Custom BTV Splash!',
    },
  });

  const parsed = validateAndParseBtvConfig(raw);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.config.selectedBackgroundId, 'builtin_aurora_fjord');
    assert.equal(parsed.config.previewMode, 'mobile');
    assert.equal(parsed.config.studioConfig.fps, 60);
    assert.equal(parsed.config.uiCustomization.enableCustomButtons, true);
    assert.equal(parsed.config.uiCustomization.customSplashText, 'Custom BTV Splash!');
  }

  assert.equal(validateAndParseBtvConfig('{bad json').ok, false);
  assert.equal(
    validateAndParseBtvConfig(JSON.stringify({ schema: 'other', version: 2 })).ok,
    false,
  );
  assert.equal(
    validateAndParseBtvConfig(JSON.stringify({ schema: 'btv_homescreen_config_v1', version: 1 })).ok,
    false,
  );

  // Unknown resolutionPreset from legacy/external config normalizes safely to bedrock_512
  const legacyRes = validateAndParseBtvConfig(
    JSON.stringify({
      schema: 'btv_homescreen_config_v1',
      version: 1,
      studioConfig: { resolutionPreset: 'legacy_512', fps: 999 },
    }),
  );
  assert.equal(legacyRes.ok, true);
  if (legacyRes.ok) {
    assert.equal(legacyRes.config.studioConfig.resolutionPreset, 'bedrock_512');
    assert.equal(legacyRes.config.studioConfig.fps, 60);
  }
});

test('validateImportedMediaBytes verifies binary magic bytes across PNG, JPEG, WebP, MP4, WebM, ZIP, and invalid files', () => {
  const pngCheck = validateImportedMediaBytes(
    { name: 'bg.png', type: 'image/png', size: 120 },
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  );
  assert.deepEqual(pngCheck, { ok: true, format: 'png', kind: 'image' });

  const jpgCheck = validateImportedMediaBytes(
    { name: 'photo.jpg', type: 'image/jpeg', size: 120 },
    new Uint8Array([0xff, 0xd8, 0xff, 0xe0]),
  );
  assert.deepEqual(jpgCheck, { ok: true, format: 'jpeg', kind: 'image' });

  const webpHeader = new Uint8Array(12);
  webpHeader.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  webpHeader.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  assert.deepEqual(
    validateImportedMediaBytes({ name: 'art.webp', type: 'image/webp', size: 120 }, webpHeader),
    { ok: true, format: 'webp', kind: 'image' },
  );

  const mp4Header = new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]); // ....ftyp
  assert.deepEqual(
    validateImportedMediaBytes({ name: 'loop.mp4', type: 'video/mp4', size: 5000 }, mp4Header),
    { ok: true, format: 'mp4', kind: 'video' },
  );

  const webmHeader = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x9f]);
  assert.deepEqual(
    validateImportedMediaBytes({ name: 'loop.webm', type: 'video/webm', size: 5000 }, webmHeader),
    { ok: true, format: 'webm', kind: 'video' },
  );

  const zipHeader = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
  assert.deepEqual(
    validateImportedMediaBytes({ name: 'pack.mcpack', type: '', size: 5000 }, zipHeader),
    { ok: true, format: 'zip', kind: 'archive' },
  );

  assert.equal(
    validateImportedMediaBytes({ name: 'empty.png', type: 'image/png', size: 0 }, new Uint8Array())
      .ok,
    false,
  );
  assert.equal(
    validateImportedMediaBytes(
      { name: 'fake.png', type: 'image/png', size: 100 },
      new Uint8Array([0x00, 0x01, 0x02, 0x03]),
    ).ok,
    false,
  );
});

test('buildCustomButtonTexturesBundle emits 6 valid 16x16 RGBA PNGs + 9-slice metadata', () => {
  const bundle = buildCustomButtonTexturesBundle({
    ...DEFAULT_UI_CUSTOMIZATION,
    enableCustomButtons: true,
    buttonBorderWidthPx: 2,
  });

  assertPng(bundle.buttonDefaultPng, 'buttonDefaultPng');
  assertPng(bundle.buttonHoverPng, 'buttonHoverPng');
  assertPng(bundle.buttonPressedPng, 'buttonPressedPng');
  assertPng(bundle.buttonDarkDefaultPng, 'buttonDarkDefaultPng');
  assertPng(bundle.buttonDarkHoverPng, 'buttonDarkHoverPng');
  assertPng(bundle.buttonDarkPressedPng, 'buttonDarkPressedPng');

  const meta = JSON.parse(bundle.nineSliceMetaJson) as {
    nineslice_size: number;
    base_size: [number, number];
  };
  assert.equal(meta.nineslice_size, 2);
  assert.deepEqual(meta.base_size, [16, 16]);
});

test('createPackageBlob + validateHomescreenPackage + importHomescreenArchive round-trip cleanly', async () => {
  const ui = {
    ...DEFAULT_UI_CUSTOMIZATION,
    enableCustomButtons: true,
    customSplashText: 'Custom Studio Test Splash!',
  };
  const bundle = buildCustomButtonTexturesBundle(ui);
  const metaBytes = new TextEncoder().encode(bundle.nineSliceMetaJson);
  const uiButtonExtras = [
    { path: 'textures/ui/button_borderless_light.png', data: bundle.buttonDefaultPng },
    { path: 'textures/ui/button_borderless_light.json', data: metaBytes },
    { path: 'textures/ui/button_borderless_dark.png', data: bundle.buttonDarkDefaultPng },
    { path: 'textures/ui/button_borderless_dark.json', data: metaBytes },
  ];
  const studioConfigJson = serializeBtvConfig({
    schema: 'btv_homescreen_config_v1',
    version: 1,
    exportedAt: '2026-12-10T00:00:00.000Z',
    selectedBackgroundId: 'builtin_nebula_horizon',
    selectedBackgroundName: 'Andromeda Starlight Drift',
    selectedMode: 'static',
    previewMode: 'menu',
    studioConfig: DEFAULT_BACKGROUND_STUDIO_CONFIG,
    uiCustomization: ui,
  });

  const customStaticPng = encodeRgbaPng(16, 9, new Uint8Array(16 * 9 * 4).fill(90));
  const settings = buildPresetSettings('medium');
  const homeFiles = generateBedrockHomescreenFiles({
    customSplashText: ui.customSplashText,
    studioConfigJson,
  });
  const customMedia = {
    staticBgPng: customStaticPng,
    uiButtonExtras,
    extraFiles: uiButtonExtras,
    customSplashText: ui.customSplashText,
    studioConfigJson,
  };
  const binaries = generateBedrockBinaryAssets('bedrock_homescreen', customMedia);
  const report = validateHomescreenPackage({ files: homeFiles, binaries });
  assert.equal(report.valid, true, `Validation failed: ${JSON.stringify(report.checks)}`);

  const pkgs = buildAllPackages('26.3', 'medium', settings);
  const blob = await createPackageBlob(pkgs.bedrock_homescreen.files, 'bedrock_homescreen', customMedia);
  const zipBytes = new Uint8Array(await blob.arrayBuffer());
  const zip = await JSZip.loadAsync(zipBytes);

  assert.ok(zip.file('textures/ui/button_borderless_light.png'));
  assert.ok(zip.file('textures/ui/button_borderless_dark.json'));
  assert.ok(zip.file('btv_homescreen_config.json'));
  const splashesRaw = await zip.file('splashes.json')!.async('string');
  const splashes = JSON.parse(splashesRaw) as { splashes: string[] };
  assert.equal(splashes.splashes[0], 'Custom Studio Test Splash!');

  const reimported = await importHomescreenArchive(zipBytes, 'btv-homescreen.mcpack');
  assert.equal(reimported.staticWidth, 16);
  assert.equal(reimported.staticHeight, 9);
  assert.equal(reimported.embeddedConfig?.selectedBackgroundId, 'builtin_nebula_horizon');
  assert.equal(reimported.embeddedConfig?.uiCustomization.enableCustomButtons, true);
});
