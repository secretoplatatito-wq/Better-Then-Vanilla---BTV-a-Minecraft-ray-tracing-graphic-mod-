import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { buildPresetSettings } from '../lib/btvConfig';
import { buildAllPackages, createPackageBlob } from './zipExporter';
import { BTV_CHAT_SEQUENCE_MESSAGES, BTV_RTX_WARNING_TEXT } from './pcAndBedrockFiles';

function assertPngSignature(bytes: Uint8Array, label: string): void {
  assert.ok(bytes.length > 8, `${label} must be non-empty`);
  assert.equal(bytes[0], 0x89, `${label} byte 0 must be 0x89 PNG magic`);
  assert.equal(bytes[1], 0x50, `${label} byte 1 must be 'P'`);
  assert.equal(bytes[2], 0x4e, `${label} byte 2 must be 'N'`);
  assert.equal(bytes[3], 0x47, `${label} byte 3 must be 'G'`);
}

test('Bedrock v3.0 .mcaddon >= 5 MB, untouched terrain/sky, Cubeir glow PBR, local_lighting, golden-angle water, 1200% Warning mode & combined repo addons', async () => {
  assert.ok(
    BTV_RTX_WARNING_TEXT.length >= 500,
    `Warning text must be >= 500 chars, got ${BTV_RTX_WARNING_TEXT.length}`,
  );
  assert.equal(BTV_CHAT_SEQUENCE_MESSAGES.length, 10);

  const warning = buildPresetSettings('warning');
  const pkgs = buildAllPackages('26.3', 'warning', warning);
  const addonFiles = pkgs.bedrock_addon.files;

  // Verify no duplicate paths across generated text files
  const seenPaths = new Set<string>();
  for (const f of addonFiles) {
    assert.ok(!seenPaths.has(f.path), `Duplicate file path detected: ${f.path}`);
    seenPaths.add(f.path);
  }

  const bpManifestFile = addonFiles.find((f) => f.path === 'btv-b/manifest.json');
  const rpManifestFile = addonFiles.find((f) => f.path === 'btv-r/manifest.json');
  const homeManifestFile = addonFiles.find((f) => f.path === 'btv-homescreen/manifest.json');
  const recipeFile = addonFiles.find((f) => f.path === 'btv-b/recipes/btv_rtx_core.json');
  const itemFile = addonFiles.find((f) => f.path === 'btv-b/items/btv_rtx_core.json');
  const bpScriptFile = addonFiles.find((f) => f.path === 'btv-b/scripts/main.js');
  const syncScript = addonFiles.find((f) => f.path === 'btv-homescreen/sync_btv_settings.sh');
  const waterFile = addonFiles.find((f) => f.path === 'btv-r/water/water.json');
  const calmWaterFile = addonFiles.find((f) => f.path === 'btv-r/water/calm.json');
  const deepOceanWaterFile = addonFiles.find((f) => f.path === 'btv-r/water/deep_ocean.json');
  const swampWaterFile = addonFiles.find((f) => f.path === 'btv-r/water/swamp_water.json');
  const warnWaterFile = addonFiles.find((f) => f.path === 'btv-r/subpacks/warning/water/water.json');
  const warnAtmoFile = addonFiles.find((f) => f.path === 'btv-r/subpacks/warning/atmospherics/atmosphere.json');
  const warnLightFile = addonFiles.find((f) => f.path === 'btv-r/subpacks/warning/lighting/global.json');
  const localLightingFile = addonFiles.find((f) => f.path === 'btv-r/local_lighting/local_lighting.json');
  const atmoFile = addonFiles.find((f) => f.path === 'btv-r/atmospherics/atmosphere.json');
  const lightFile = addonFiles.find((f) => f.path === 'btv-r/lighting/global.json');
  const colorGradingFile = addonFiles.find((f) => f.path === 'btv-r/color_grading/color_grading.json');
  const warnFogFile = addonFiles.find((f) => f.path === 'btv-r/fogs/btv_overworld_warning.fog.json');
  const overworldFogFile = addonFiles.find((f) => f.path === 'btv-r/fogs/btv_overworld_fog.fog.json');
  const oceanFogFile = addonFiles.find((f) => f.path === 'btv-r/fogs/ocean.fog.json');
  const swampFogFile = addonFiles.find((f) => f.path === 'btv-r/fogs/swampland.fog.json');
  const pbrGlobalFile = addonFiles.find((f) => f.path === 'btv-r/pbr/global.json');
  const potatoPbrFile = addonFiles.find((f) => f.path === 'btv-r/subpacks/potato/pbr/global.json');
  const lowPbrFile = addonFiles.find((f) => f.path === 'btv-r/subpacks/low/pbr/global.json');
  const ultraPbrFile = addonFiles.find((f) => f.path === 'btv-r/subpacks/ultra/pbr/global.json');
  const potatoCgFile = addonFiles.find((f) => f.path === 'btv-r/subpacks/potato/color_grading/color_grading.json');
  const lowCgFile = addonFiles.find((f) => f.path === 'btv-r/subpacks/low/color_grading/color_grading.json');
  const ultraCgFile = addonFiles.find((f) => f.path === 'btv-r/subpacks/ultra/color_grading/color_grading.json');
  const lowAtmoFile = addonFiles.find((f) => f.path === 'btv-r/subpacks/low/atmospherics/atmosphere.json');
  const perfFnFile = addonFiles.find((f) => f.path === 'btv-b/functions/btv/apply_performance.mcfunction');
  const highFnFile = addonFiles.find((f) => f.path === 'btv-b/functions/btv/apply_high_quality.mcfunction');
  const shadowsGlobalFile = addonFiles.find((f) => f.path === 'btv-r/shadows/global.json');
  const potatoShadowsFile = addonFiles.find((f) => f.path === 'btv-r/subpacks/potato/shadows/global.json');
  const jackParticleFile = addonFiles.find((f) => f.path === 'btv-r/particles/btv_jack_o_lantern_beam.particle.json');
  const riverBiomeFile = addonFiles.find((f) => f.path === 'btv-r/biomes/river.client_biome.json');
  const deepOceanBiomeFile = addonFiles.find((f) => f.path === 'btv-r/biomes/deep_ocean.client_biome.json');
  const swampBiomeFile = addonFiles.find((f) => f.path === 'btv-r/biomes/swampland.client_biome.json');
  const deepDarkBiomeFile = addonFiles.find((f) => f.path === 'btv-r/biomes/deep_dark.client_biome.json');
  const paleGardenBiomeFile = addonFiles.find((f) => f.path === 'btv-r/biomes/pale_garden.client_biome.json');
  const sculkColorGradingFile = addonFiles.find((f) => f.path === 'btv-r/color_grading/sculk_color_grading.json');
  const deepDarkLightingFile = addonFiles.find((f) => f.path === 'btv-r/lighting/deep_dark_lighting.json');
  const sourceAuditFile = addonFiles.find((f) => f.path === 'btv-r/SOURCE_AUDIT_SOURCES_NEW.md');
  const animMetaFile = addonFiles.find((f) => f.path === 'btv-homescreen/subpacks/animated/textures/ui/btv_animated_bg.json');
  const animUiFile = addonFiles.find((f) => f.path === 'btv-homescreen/subpacks/animated/ui/start_screen.json');
  const pngUiFile = addonFiles.find((f) => f.path === 'btv-homescreen/subpacks/png/ui/start_screen.json');
  const panoUiFile = addonFiles.find((f) => f.path === 'btv-homescreen/subpacks/panorama/ui/start_screen.json');

  assert.ok(bpManifestFile && rpManifestFile && homeManifestFile);
  assert.ok(recipeFile && itemFile && bpScriptFile && syncScript);
  assert.ok(waterFile && calmWaterFile && deepOceanWaterFile && swampWaterFile && warnWaterFile);
  assert.ok(warnAtmoFile && warnLightFile && localLightingFile && jackParticleFile);
  assert.ok(atmoFile && lightFile && colorGradingFile && warnFogFile && overworldFogFile && oceanFogFile && swampFogFile);
  assert.ok(pbrGlobalFile && potatoPbrFile && lowPbrFile && ultraPbrFile && potatoCgFile && lowCgFile && ultraCgFile && lowAtmoFile);
  assert.ok(perfFnFile && highFnFile);
  assert.ok(shadowsGlobalFile && potatoShadowsFile);
  assert.ok(
    riverBiomeFile &&
      deepOceanBiomeFile &&
      swampBiomeFile &&
      deepDarkBiomeFile &&
      paleGardenBiomeFile &&
      sculkColorGradingFile &&
      deepDarkLightingFile &&
      sourceAuditFile,
  );
  assert.ok(animMetaFile && animUiFile && pngUiFile && panoUiFile);

  const bpManifest = JSON.parse(bpManifestFile.content);
  const rpManifest = JSON.parse(rpManifestFile.content);
  const homeManifest = JSON.parse(homeManifestFile.content);
  const recipe = JSON.parse(recipeFile.content);
  const waterJson = JSON.parse(waterFile.content);
  const calmWaterJson = JSON.parse(calmWaterFile.content);
  const deepOceanWaterJson = JSON.parse(deepOceanWaterFile.content);
  const swampWaterJson = JSON.parse(swampWaterFile.content);
  const warnWaterJson = JSON.parse(warnWaterFile.content);
  const atmoJson = JSON.parse(atmoFile.content);
  const lightJson = JSON.parse(lightFile.content);
  const colorGradingJson = JSON.parse(colorGradingFile.content);
  const localLightingJson = JSON.parse(localLightingFile.content);
  const pbrGlobal = JSON.parse(pbrGlobalFile.content);
  const shadowsGlobal = JSON.parse(shadowsGlobalFile.content);
  const potatoShadows = JSON.parse(potatoShadowsFile.content);
  const riverBiome = JSON.parse(riverBiomeFile.content);
  const deepOceanBiome = JSON.parse(deepOceanBiomeFile.content);
  const swampBiome = JSON.parse(swampBiomeFile.content);
  const animMeta = JSON.parse(animMetaFile.content);
  const animUi = JSON.parse(animUiFile.content);
  const pngUi = JSON.parse(pngUiFile.content);
  const panoUi = JSON.parse(panoUiFile.content);

  assert.equal(bpManifest.header.name, 'btv-b');
  assert.equal(rpManifest.header.name, 'btv-r');
  assert.equal(homeManifest.header.name, 'btv-homescreen');
  assert.deepEqual(bpManifest.header.version, [3, 0, 0]);
  assert.deepEqual(rpManifest.header.version, [3, 0, 0]);
  assert.deepEqual(bpManifest.header.min_engine_version, [1, 21, 120]);
  assert.deepEqual(rpManifest.header.min_engine_version, [1, 21, 120]);
  assert.deepEqual(homeManifest.header.min_engine_version, [1, 21, 120]);
  assert.equal(bpManifest.dependencies[0].uuid, rpManifest.header.uuid);

  // Cubeir Vanilla-RTX attribution & license URL preserved in btv-r manifest
  assert.ok(rpManifestFile.content.includes('https://github.com/Cubeir/Vanilla-RTX'));
  assert.ok(rpManifestFile.content.includes('curseforge.com/minecraft-bedrock/texture-packs/vanilla-rtx'));

  // Verify subpacks include 'warning' overdrive tier
  const rpSubpacks = rpManifest.subpacks.map((s: { folder_name: string }) => s.folder_name);
  assert.deepEqual(rpSubpacks, ['potato', 'low', 'medium', 'high', 'ultra', 'max', 'warning']);

  // Script API GA 2.0.0 dependencies
  const serverDep = bpManifest.dependencies.find(
    (d: { module_name?: string }) => d.module_name === '@minecraft/server',
  );
  const serverUiDep = bpManifest.dependencies.find(
    (d: { module_name?: string }) => d.module_name === '@minecraft/server-ui',
  );
  assert.equal(serverDep?.version, '2.0.0');
  assert.equal(serverUiDep?.version, '2.0.0');

  // Verify ModalFormData uses @minecraft/server-ui 2.0.0 options, 1200% upscale, WARNING mode & directional Jack O'Lantern script logic
  assert.ok(bpScriptFile.content.includes('{ defaultValue: activeConfig.shadersEnabled }'));
  assert.ok(bpScriptFile.content.includes('{ defaultValueIndex: activeConfig.presetIndex }'));
  assert.ok(bpScriptFile.content.includes('50, 1200'));
  assert.ok(bpScriptFile.content.includes('WARNING Mode (2x Beyond All Limits)'));
  assert.ok(bpScriptFile.content.includes('btv:overworld_warning'));
  assert.ok(bpScriptFile.content.includes('res.formValues ?? res.values'));
  assert.ok(bpScriptFile.content.includes('__BTV_SCRIPT_INITIALIZED__'));
  assert.ok(bpScriptFile.content.includes('playerPlaceBlock'));
  assert.ok(bpScriptFile.content.includes('playerBreakBlock'));
  assert.ok(bpScriptFile.content.includes('btv:jack_o_lantern_beam'));
  assert.ok(bpScriptFile.content.includes('runCompatibilityAudit'));
  assert.ok(bpScriptFile.content.includes('scriptErrorsCount'));
  assert.ok(bpScriptFile.content.includes('apply_performance'));
  assert.ok(bpScriptFile.content.includes('apply_high_quality'));

  // Shader pack includes profile.WARNING at renderScale=12.00
  const shaderProps = pkgs.shader.files.find((f) => f.path === 'shaders/shaders.properties');
  assert.ok(shaderProps?.content.includes('profile.WARNING='));
  assert.ok(shaderProps?.content.includes('renderScale=12.00'));

  // PC guide includes BetterRTX Windows DXR notes
  assert.ok(pkgs.pc.files.some((f) => f.path === 'BETTERRTX_WINDOWS_NOTES.md'));

  // CRITICAL: Both btv-r and btv-homescreen MUST declare "pbr" (never "raytraced") so Android Vibrant Visuals is never locked!
  assert.deepEqual(rpManifest.capabilities, ['pbr']);
  assert.deepEqual(homeManifest.capabilities, ['pbr']);

  // Verify 4 biome-linked 1.26.0 water configs with golden-angle waves & biome_water_color_contribution
  for (const [label, wJson] of [
    ['water.json', waterJson],
    ['calm.json', calmWaterJson],
    ['deep_ocean.json', deepOceanWaterJson],
    ['swamp_water.json', swampWaterJson],
  ] as const) {
    assert.equal(wJson.format_version, '1.26.0', `${label} must use format_version 1.26.0`);
    assert.equal(wJson['minecraft:water_settings'].waves.direction_increment, 137.508);
    assert.ok(wJson['minecraft:water_settings'].biome_water_color_contribution > 0);
  }
  assert.ok(swampWaterJson['minecraft:water_settings'].particle_concentrations.cdom > waterJson['minecraft:water_settings'].particle_concentrations.cdom);
  assert.ok(deepOceanWaterJson['minecraft:water_settings'].waves.depth > calmWaterJson['minecraft:water_settings'].waves.depth);
  assert.equal(warnWaterJson['minecraft:water_settings'].waves.octaves, 36);
  assert.equal(riverBiome['minecraft:client_biome'].components['minecraft:water_identifier'].water_identifier, 'btv:calm_water');
  assert.equal(deepOceanBiome['minecraft:client_biome'].components['minecraft:water_identifier'].water_identifier, 'btv:deep_ocean_water');
  assert.equal(swampBiome['minecraft:client_biome'].components['minecraft:water_identifier'].water_identifier, 'btv:swamp_water');

  // Verify documented 1.21.120 local_lighting schema & static_light directional pumpkin fix (112+ emissives)
  assert.equal(localLightingJson.format_version, '1.21.120');
  const localLights = localLightingJson['minecraft:local_light_settings'];
  assert.ok(Object.keys(localLights).length >= 110, `Expected >= 110 local_lighting blocks, got ${Object.keys(localLights).length}`);
  assert.ok(!localLightingFile.content.includes('static_light_only'));
  assert.ok(!localLightingFile.content.includes('point_light_radius'));
  assert.ok(!localLightingFile.content.includes('minecraft:jack_o_lantern'));
  assert.equal(localLights['minecraft:torch'].light_type, 'point_light');
  assert.ok(Array.isArray(localLights['minecraft:torch'].light_color));
  assert.equal(localLights['minecraft:lit_pumpkin'].light_type, 'static_light');
  assert.equal(localLights['minecraft:lit_furnace'].light_type, 'static_light');
  assert.equal(localLights['minecraft:creaking_heart'].light_type, 'static_light');
  assert.equal(localLights['minecraft:waxed_copper_bulb'].light_type, 'static_light');
  assert.equal(localLights['minecraft:candle_cake'].light_type, 'point_light');
  assert.equal(localLights['minecraft:firefly_bush'].light_type, 'point_light');
  assert.equal(localLights['minecraft:light_block'].light_type, 'point_light');

  // Verify fixed sky / dark cave lighting (14-stop curves) / deep_dark & pale_garden biomes / shadow texel_size / color_grading
  const atmoSettings = atmoJson['minecraft:atmosphere_settings'];
  assert.ok(atmoSettings.sun_glare_shape['0.000000'] >= 2.0);
  assert.ok(atmoSettings.rayleigh_strength['0.000000'] <= 2.5);
  assert.ok(atmoSettings.horizon_blend_stops.min['0.000000'] <= atmoSettings.horizon_blend_stops.max['0.000000']);
  const sunCurve = lightJson['minecraft:lighting_settings'].directional_lights.orbital.sun;
  assert.ok(sunCurve.illuminance['0.000000'] >= 200);
  assert.ok('0.150000' in sunCurve.illuminance && '0.235000' in sunCurve.illuminance && '0.840000' in sunCurve.illuminance);
  assert.ok('0.150000' in sunCurve.color && '0.235000' in sunCurve.color && '0.840000' in sunCurve.color);
  assert.deepEqual(lightJson['minecraft:lighting_settings'].ambient.color, [24, 28, 38]);
  assert.ok(lightJson['minecraft:lighting_settings'].ambient.illuminance <= 0.24);
  assert.ok(colorGradingJson['minecraft:color_grading_settings'].color_grading.shadows.enabled);
  assert.ok(colorGradingJson['minecraft:color_grading_settings'].color_grading.highlights.enabled);

  const deepDarkBiome = JSON.parse(deepDarkBiomeFile.content);
  const paleGardenBiome = JSON.parse(paleGardenBiomeFile.content);
  assert.equal(
    deepDarkBiome['minecraft:client_biome'].components['minecraft:color_grading_identifier'].color_grading_identifier,
    'btv:sculk_color_grading',
  );
  assert.equal(
    deepDarkBiome['minecraft:client_biome'].components['minecraft:lighting_identifier'].lighting_identifier,
    'btv:deep_dark_lighting',
  );
  assert.equal(paleGardenBiome['minecraft:client_biome'].components['minecraft:foliage_appearance'].color, '#5c6557');
  assert.equal(paleGardenBiome['minecraft:client_biome'].components['minecraft:grass_appearance'].color, '#5c6557');

  for (const packName of [
    'Vanilla-RTX-1.26.310.mcpack',
    'VulkanCore_P.mcpack',
    'Enhanced Vibrant Visuals',
    'Definitive-Vibrant-Visuals-Default',
    'Water Normals V2',
    'PrizmaRTX',
  ]) {
    assert.ok(
      sourceAuditFile.content.includes(packName),
      `SOURCE_AUDIT_SOURCES_NEW.md must document ${packName}`,
    );
  }

  // Verify official 1.21.40 pbr_fallback_settings, per-subpack PBR/color grading, volumetric water fogs, & 1.21.80 shadow_settings schemas
  assert.equal(pbrGlobal.format_version, '1.21.40');
  assert.deepEqual(
    pbrGlobal['minecraft:pbr_fallback_settings'].blocks.global_metalness_emissive_roughness_subsurface,
    [0, 0, 232, 0],
  );
  assert.equal(
    JSON.parse(potatoPbrFile.content)['minecraft:pbr_fallback_settings'].blocks.global_metalness_emissive_roughness_subsurface[2],
    246,
  );
  assert.equal(
    JSON.parse(lowPbrFile.content)['minecraft:pbr_fallback_settings'].blocks.global_metalness_emissive_roughness_subsurface[2],
    244,
  );
  assert.equal(
    JSON.parse(ultraPbrFile.content)['minecraft:pbr_fallback_settings'].blocks.global_metalness_emissive_roughness_subsurface[2],
    224,
  );
  assert.equal(
    JSON.parse(potatoCgFile.content)['minecraft:color_grading_settings'].tone_mapping.operator,
    'reinhard_luminance',
  );
  assert.equal(
    JSON.parse(lowCgFile.content)['minecraft:color_grading_settings'].tone_mapping.operator,
    'reinhard_luminance',
  );
  assert.equal(
    JSON.parse(ultraCgFile.content)['minecraft:color_grading_settings'].tone_mapping.operator,
    'aces',
  );
  assert.equal(
    JSON.parse(overworldFogFile.content)['minecraft:fog_settings'].volumetric.density.water.max_density,
    0.14,
  );
  assert.equal(
    JSON.parse(oceanFogFile.content)['minecraft:fog_settings'].volumetric.density.water.max_density,
    0.11,
  );
  assert.equal(
    JSON.parse(swampFogFile.content)['minecraft:fog_settings'].volumetric.density.water.max_density,
    0.24,
  );
  assert.equal(shadowsGlobal.format_version, '1.21.80');
  assert.equal(shadowsGlobal['minecraft:shadow_settings'].shadow_style, 'soft_shadows');
  assert.ok(shadowsGlobal['minecraft:shadow_settings'].texel_size >= 1024);
  assert.equal(potatoShadows['minecraft:shadow_settings'].shadow_style, 'blocky_shadows');
  assert.equal(potatoShadows['minecraft:shadow_settings'].texel_size, 512);

  // Verify Aseprite Array flipbook & safezone_screen_matrix_layer in all 3 subpacks
  assert.equal(animMeta.frames.length, 80);
  assert.deepEqual(animMeta.meta.size, { w: 4096, h: 3500 });
  assert.equal(animUi.btv_bg_flipbook.anim_type, 'aseprite_flip_book');
  assert.deepEqual(animUi.btv_animated_bg.uv_size, [512, 350]);
  assert.equal(animUi['start_screen@common.base_screen']['$safezone_screen_matrix_layer'], 5);
  assert.equal(pngUi['start_screen@common.base_screen']['$safezone_screen_matrix_layer'], 5);
  assert.equal(panoUi['start_screen@common.base_screen']['$safezone_screen_matrix_layer'], 5);

  // Verify btv-homescreen has 3 selectable subpack modes and ZERO world/block/item files
  const homeSubpacks = homeManifest.subpacks.map((s: { folder_name: string }) => s.folder_name);
  assert.deepEqual(homeSubpacks, ['panorama', 'animated', 'png']);
  const homeFiles = addonFiles.filter((f) => f.path.startsWith('btv-homescreen/'));
  assert.ok(
    !homeFiles.some((f) => /\/(blocks|items|biomes|fogs|lighting|water|textures\/blocks|textures\/items)\//.test(f.path)),
    'btv-homescreen must never touch world/block/item files',
  );

  // Verify /storage/emulated/0/btv folder/ sync preserves original filenames across animated/image/paranoia
  assert.ok(syncScript.content.includes('/storage/emulated/0/btv folder'));
  assert.ok(syncScript.content.includes('btv_animated_bg.json'));

  // Verify 1 Torch + 1 Dirt + 1 Glass recipe + unlock hints
  const recipeKeys = recipe['minecraft:recipe_shaped'].key;
  assert.equal(recipeKeys.T.item, 'minecraft:torch');
  assert.equal(recipeKeys.D.item, 'minecraft:dirt');
  assert.equal(recipeKeys.G.item, 'minecraft:glass');

  // Verify full biome + volumetric fog counts
  const biomeFiles = addonFiles.filter((f) => f.path.startsWith('btv-r/biomes/') && f.path.endsWith('.client_biome.json'));
  const biomeFogFiles = addonFiles.filter((f) => f.path.startsWith('btv-r/fogs/') && !f.path.includes('/btv_') && f.path.endsWith('.fog.json'));
  assert.equal(biomeFiles.length, 89);
  assert.equal(biomeFogFiles.length, 89);

  for (const file of addonFiles) {
    if (file.path.endsWith('.json')) {
      assert.doesNotThrow(() => JSON.parse(file.content), `Invalid JSON in ${file.path}`);
    }
  }

  // CRITICAL: Compressed .mcaddon blob MUST be >= 5 MB (5 * 1024 * 1024 bytes)
  const mcaddonBlob = await createPackageBlob(addonFiles, 'bedrock_addon');
  assert.ok(
    mcaddonBlob.size >= 5 * 1024 * 1024,
    `Expected .mcaddon >= 5 MB (5242880 bytes), got ${mcaddonBlob.size} bytes`,
  );

  // Inspect actual .mcaddon archive contents
  const archive = await JSZip.loadAsync(await mcaddonBlob.arrayBuffer());

  // MUST NOT contain glowing concrete (E=255), unlicensed Definitive PNGs, or synthetic broken sky overrides
  assert.equal(archive.file('btv-r/textures/blocks/concrete_white.texture_set.json'), null);
  assert.equal(archive.file('btv-r/textures/blocks/concrete_red.texture_set.json'), null);
  assert.equal(archive.file('btv-r/textures/environment/end_sky.png'), null);
  assert.equal(archive.file('btv-r/textures/environment/moon_phases.png'), null);
  assert.equal(archive.file('btv-r/textures/environment/weather.png'), null);
  assert.equal(archive.file('btv-r/textures/environment/clouds.png'), null);
  assert.equal(archive.file('btv-r/textures/environment/sun.png'), null);
  assert.equal(archive.file('btv-r/textures/environment/sun_vv.png'), null);

  // MUST contain calibrated BTV PBR maps, Vanilla-RTX license, leaf SSS, candles, copper lanterns, carved-face Jack O'Lantern PBR, glass, clear water, and weather.tga
  assert.ok(archive.file('btv-r/VANILLA_RTX_LICENSE.txt'));
  assert.ok(archive.file('btv-r/SOURCE_AUDIT_SOURCES_NEW.md'));
  assert.ok(archive.file('btv-r/textures/environment/weather.tga'));
  assert.ok(archive.file('btv-r/textures/blocks/pumpkin_face_lit.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/pumpkin_face_lit_mers.tga'));
  assert.ok(archive.file('btv-r/textures/blocks/pumpkin_side.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/pumpkin_side_lit.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/leaves_oak.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/cherry_leaves.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/copper_lantern.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/candles/candle_lit.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/iron_block.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/glowstone.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/deepslate/deepslate_diamond_ore.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/glass.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/water_still.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/blocks/water_still_grey.tga'));
  assert.ok(archive.file('btv-r/textures/blocks/water_still_grey.texture_set.json'));
  // Part 2: 32x32 DirectX (Y-) 3D _normal.tga relief maps + item/particle PBR sets
  assert.ok(archive.file('btv-r/textures/blocks/stonebrick_normal.tga'));
  const stonebrickSet = JSON.parse(
    await archive.file('btv-r/textures/blocks/stonebrick.texture_set.json')!.async('string'),
  );
  assert.equal(stonebrickSet['minecraft:texture_set'].normal, 'stonebrick_normal');
  assert.equal(stonebrickSet['minecraft:texture_set'].heightmap, undefined);
  assert.ok(archive.file('btv-r/textures/items/copper_lantern.texture_set.json'));
  assert.ok(archive.file('btv-r/textures/particle/shelf_mushroom_particle.texture_set.json'));

  // MUST contain all 7 combined Sourcess repo addon folders with RPs patched for "pbr"
  const expectedAddons = [
    'addons/mace_combat_bp/manifest.json',
    'addons/bedrock_essentials_bp/manifest.json',
    'addons/bedrock_essentials_rp/manifest.json',
    'addons/backpacks_bp/manifest.json',
    'addons/backpacks_rp/manifest.json',
    'addons/origin_animations_rp/manifest.json',
    'addons/star_fps_counter_rp/manifest.json',
  ];
  for (const manifestPath of expectedAddons) {
    const entry = archive.file(manifestPath);
    assert.ok(entry, `Missing combined addon manifest: ${manifestPath}`);
    const parsedManifest = JSON.parse(await entry.async('string'));
    if (manifestPath.endsWith('_rp/manifest.json')) {
      assert.ok(
        Array.isArray(parsedManifest.capabilities) && parsedManifest.capabilities.includes('pbr'),
        `${manifestPath} must include "pbr" capability so Vibrant Visuals stays unlocked`,
      );
    }
  }

  // Verify the embedded title, static wallpaper, and 80-frame MP4 sprite sheet are valid PNGs
  const packedTitle = await archive.file('btv-homescreen/textures/ui/title.png')?.async('uint8array');
  const packedStatic = await archive.file('btv-homescreen/subpacks/png/textures/ui/btv_static_bg.png')?.async('uint8array');
  const packedAnim = await archive.file('btv-homescreen/subpacks/animated/textures/ui/btv_animated_bg.png')?.async('uint8array');
  assert.ok(packedTitle && packedStatic && packedAnim);
  assertPngSignature(packedTitle, 'packed title.png');
  assertPngSignature(packedStatic, 'packed btv_static_bg.png');
  assertPngSignature(packedAnim, 'packed btv_animated_bg.png');

  const diskTitle = fs.readFileSync(path.join(process.cwd(), 'public/assets/btv_homescreen/title.png'));
  const diskStatic = fs.readFileSync(path.join(process.cwd(), 'public/assets/btv_homescreen/btv_static_bg.png'));
  assert.equal(packedTitle.length, diskTitle.length);
  assert.equal(packedStatic.length, diskStatic.length);
});
