import { BtvSettingsState, PresetId } from '../lib/btvConfig';
import { GeneratedFile } from './fabricModFiles';
import {
  buildLocalLightingJson,
  buildSubpackColorGradingJson,
  buildVibrantAtmosphericsJson,
  buildVibrantColorGradingJson,
  buildVibrantLightingJson,
  generateBedrockFogTiers,
  generateBedrockMcfunctions,
  generateBedrockParticleFiles,
} from './bedrockExtras';
import { generateFullBiomeAndPbrFiles } from './bedrockBiomesAndPbr';
import { DEFAULT_ANIMATED_GRID, buildAsepriteFlipbookJson } from './homescreenMedia';

export const BEDROCK_RP_HEADER_UUID = '7b8f9104-6e3a-4b18-9d21-01b704000001';
export const BEDROCK_RP_MODULE_UUID = '7b8f9104-6e3a-4b18-9d21-01b704000002';
export const BEDROCK_BP_HEADER_UUID = '7b8f9104-6e3a-4b18-9d21-01b704000101';
export const BEDROCK_BP_SCRIPT_UUID = '7b8f9104-6e3a-4b18-9d21-01b704000102';
export const BEDROCK_BP_DATA_UUID = '7b8f9104-6e3a-4b18-9d21-01b704000103';
export const BEDROCK_HOME_HEADER_UUID = '7b8f9104-6e3a-4b18-9d21-01b704000201';
export const BEDROCK_HOME_MODULE_UUID = '7b8f9104-6e3a-4b18-9d21-01b704000202';

export const BTV_RTX_WARNING_TEXT =
  'MANUAL & DEVICE CONSEQUENCES: Turning on Better Than Vanilla RTX-style Vibrant Visuals graphics places heavy load on your mobile GPU and CPU. Expected consequences include noticeably lower FPS (lag), sudden frame drops in dense forests or rainstorms, faster battery drain, and noticeable phone heating that can trigger Android thermal throttling. Do not enable High/Ultra/Max on low-RAM phones. Requires Android 9+, GLES 3.1+, and Vibrant Visuals enabled in Video Settings. You can turn graphics OFF anytime by holding the BTV RTX Switcher item and selecting Turn OFF, or typing !btv in chat.';

export const BTV_CHAT_SEQUENCE_MESSAGES: string[] = [
  '§e[BTV Manual 1/5]§r Hold the §aBTV RTX Switcher§r item and tap/use it anytime to adjust Intensity (up to 200%), Upscale (up to 1200%), Fog, and Particle sliders.',
  '§e[BTV Manual 2/5]§r If you lose or drop your §aBTV RTX Switcher§r, custom graphics turn OFF automatically until you hold one again.',
  '§e[BTV Manual 3/5]§r For animated PBR water waves & caustics, open §bSettings -> Video -> Graphics Mode§r and select §bVibrant Visuals§r.',
  '§e[BTV Manual 4/5]§r Choose §aPotato/Low (Performance)§r subpacks if your phone lags, or §cWARNING Mode (2x)§r to push Upscale to 1200% and 2x all limits.',
  '§e[BTV Manual 5/5]§r Keep §bbtv-homescreen§r above §bbtv-r§r in Global Resources so only the menu panorama & logo change.',
  '§6[BTV Info 1/5]§r Consequence: 1200% Upscale, 36-octave golden-angle tide waves, and 2x Fog/Particles cause heavy mobile GPU heat and lag.',
  '§6[BTV Info 2/5]§r Consequence: If frame times spike above target, BTV Auto-Optimizer drops fog to §bbtv:potato_light§r and throttles particles.',
  '§6[BTV Info 3/5]§r Info: Vanilla block art & skies stay authentic! Independent PBR roughness/height maps, carved-face Jack O Lantern glow, and 4 biome water profiles run natively.',
  '§6[BTV Info 4/5]§r Info: Windows PC RTX players can pair Cubeir Vanilla-RTX + BetterRTX (bedrock.graphics); Android phones get Software PBR + Vibrant Visuals.',
  '§6[BTV Info 5/5]§r Info: Combined addons included: Mace Combat, Bedrock Essentials, Backpacks, Origin Animations, and Star FPS Counter!',
];

export function generatePcReshadeFiles(settings: BtvSettingsState): GeneratedFile[] {
  const cas = Number(settings.casSharpening ?? 0.45).toFixed(2);
  const sat = Number(settings.saturation ?? 1.05).toFixed(2);
  const fogDensity = Number(settings.fogDensity ?? 1.0).toFixed(2);

  return [
    {
      path: 'BTV_RTX_Look.ini',
      content: `# Better Than Vanilla - Windows PC ReShade Preset
# Target: Minecraft Java Edition (Windows OpenGL / Vulkan)
# Uses permissively licensed ReShade FX shaders only.
PreprocessorDefinitions=RESHADE_DEPTH_LINEARIZATION_FAR_PLANE=1000.0,RESHADE_DEPTH_INPUT_IS_UPSIDE_DOWN=0,RESHADE_DEPTH_INPUT_IS_REVERSED=0,RESHADE_DEPTH_INPUT_IS_LOGARITHMIC=0
Techniques=DisplayDepth@DisplayDepth.fx,MXAO@qUINT_mxao.fx,DepthFog@SimpleFog.fx,CAS@CAS.fx,ACES@Tonemap.fx,Vibrance@Vibrance.fx

[CAS.fx]
Contrast=0.250000
Sharpening=${cas}

[qUINT_mxao.fx]
MXAO_SAMPLE_RADIUS=2.400000
MXAO_SSAO_AMOUNT=0.850000
MXAO_GLOBAL_RENDER_SCALE=0.750000

[SimpleFog.fx]
FogDensity=${fogDensity}
FogStart=0.180000
FogEnd=0.920000

[Vibrance.fx]
Vibrance=${(Number(sat) - 1.0).toFixed(3)}
`,
    },
    {
      path: 'install_reshade_btv.bat',
      content: `@echo off
echo ======================================================
echo  Better Than Vanilla - Windows ReShade Preset Helper
echo ======================================================
echo.
echo 1. Download official ReShade from https://reshade.me/
echo 2. Point ReShade Setup at javaw.exe (OpenGL mode).
echo 3. Select SweetFX + qUINT + Standard Effects during setup.
set /p MC_DIR="Paste your .minecraft or Prism/Modrinth instance path: "
copy /Y "%~dp0BTV_RTX_Look.ini" "%MC_DIR%\\BTV_RTX_Look.ini"
echo Copied BTV_RTX_Look.ini! Press Home in Minecraft to load it.
pause
`,
    },
    {
      path: 'SHADER_LICENSES.md',
      content: `# Included ReShade Preset Shader Licenses

- **ReShade Core (crosire/reshade)**: BSD-3-Clause License
- **AMD FidelityFX CAS (CAS.fx)**: MIT License
- **qUINT MXAO (qUINT_mxao.fx by MartyMcFly)**: MIT License (check ReShade installer bundle)
- **SweetFX Vibrance / Tonemap**: Unlicense / CC0 / MIT depending on SweetFX package

Note: ReShade hooks Windows D3D9/10/11/12, WGL OpenGL, and desktop Vulkan. It has NO Android target and cannot be injected into Minecraft Bedrock on Android.
`,
    },
    {
      path: 'DLSS5_VISUAL_ENHANCER_NOTES.md',
      content: `# Merserk/dlss5-visual-enhancer & NVIDIA DLSS Honesty Note

- **What \`Merserk/dlss5-visual-enhancer\` actually is**: An open-source Windows desktop application (including headless \`VE_CLI.exe\`) that applies NVIDIA DLSS 5 neural pipelines (Frame Generation, RTX Video Super Resolution, Denoising, Ray Reconstruction, HDR) to **imported images and recorded video files**.
- **Hardware / OS requirements**: Requires Windows + a compatible **NVIDIA RTX GPU**.
- **Can it run on Android or Minecraft Bedrock mobile?** **No.** Android phones do not have NVIDIA RTX Tensor Cores or Windows DLSS drivers.
- **How to combine it with Minecraft on Windows PC**:
  1. Record Minecraft Java gameplay with BTV shaders on Windows.
  2. Run \`VE_CLI.exe\` from \`Merserk/dlss5-visual-enhancer\` to upscale and enhance your captured video or screenshots.
  3. On mobile phones, use **BTV Upscaler** (Render Scale + TAA + CAS Sharpening) inside Track A instead.
`,
    },
    {
      path: 'BETTERRTX_WINDOWS_NOTES.md',
      content: `# BetterRTX & Cubeir Vanilla-RTX (Windows DXR Guide)

- **BetterRTX (\`https://bedrock.graphics/\` & \`https://github.com/BetterRTX/BetterRTX-Installer\`)**:
  Replaces Windows Minecraft Bedrock RenderDragon DXR shader binaries (\`RTXStub.material.bin\` / \`RTXPostProcess.material.bin\`) with physically accurate global illumination, volumetric fog, emissive shadows, and water reflections.
- **How to use on Windows 10/11 NVIDIA/AMD RTX GPUs**:
  1. Download and run \`BetterRTX-Installer\` from \`https://github.com/BetterRTX/BetterRTX-Installer\` (pick a preset from \`https://bedrock.graphics/\`).
  2. Activate **btv-r** (which integrates glowing ore, clear water, clear glass, perfect mirror, and emissive PBR assets by **Cubeir Vanilla-RTX** — \`https://github.com/Cubeir/Vanilla-RTX\`).
  3. Toggle **Ray Traced** ON in Minecraft Video Settings.
- **Android Hardware Reality**: \`BetterRTX\` modifies desktop Windows DXR binaries and does not run on Android Mali/Adreno GPUs. On Android Bedrock \`1.21.120–1.26.66\`, **btv-r** activates Mojang's **Vibrant Visuals** PBR + \`local_lighting\` + golden-angle water waves natively.
`,
    },
  ];
}

interface WaterProfileSpec {
  file: string;
  identifier: string;
  cdom: number;
  chlorophyll: number;
  sediment: number;
  depthScale: number;
  octaveScale: number;
  freq: number;
  freqScale: number;
  mix: number;
  pull: number;
  sampleWidth: number;
  shape: number;
  speed: number;
  speedScale: number;
  causticPower: number;
  causticScale: number;
  biomeContribution: number;
}

const WATER_PROFILES: WaterProfileSpec[] = [
  {
    file: 'water.json',
    identifier: 'btv:default_water',
    cdom: 0.032,
    chlorophyll: 0.068,
    sediment: 0.018,
    depthScale: 1.0,
    octaveScale: 1.0,
    freq: 1.18,
    freqScale: 1.24,
    mix: 0.22,
    pull: 0.36,
    sampleWidth: 0.016,
    shape: 1.75,
    speed: 1.48,
    speedScale: 1.08,
    causticPower: 3.0,
    causticScale: 0.36,
    biomeContribution: 0.25,
  },
  {
    file: 'calm.json',
    identifier: 'btv:calm_water',
    cdom: 0.024,
    chlorophyll: 0.052,
    sediment: 0.014,
    depthScale: 0.46,
    octaveScale: 0.78,
    freq: 1.02,
    freqScale: 1.16,
    mix: 0.18,
    pull: 0.24,
    sampleWidth: 0.026,
    shape: 1.36,
    speed: 1.16,
    speedScale: 1.04,
    causticPower: 3.4,
    causticScale: 0.42,
    biomeContribution: 0.28,
  },
  {
    file: 'deep_ocean.json',
    identifier: 'btv:deep_ocean_water',
    cdom: 0.022,
    chlorophyll: 0.044,
    sediment: 0.01,
    depthScale: 1.48,
    octaveScale: 1.08,
    freq: 1.24,
    freqScale: 1.26,
    mix: 0.26,
    pull: 0.45,
    sampleWidth: 0.013,
    shape: 1.95,
    speed: 1.65,
    speedScale: 1.07,
    causticPower: 2.2,
    causticScale: 0.34,
    biomeContribution: 0.22,
  },
  {
    file: 'swamp_water.json',
    identifier: 'btv:swamp_water',
    cdom: 0.28,
    chlorophyll: 0.36,
    sediment: 0.22,
    depthScale: 0.34,
    octaveScale: 0.68,
    freq: 0.94,
    freqScale: 1.12,
    mix: 0.15,
    pull: 0.18,
    sampleWidth: 0.028,
    shape: 1.25,
    speed: 0.88,
    speedScale: 1.02,
    causticPower: 1.5,
    causticScale: 0.45,
    biomeContribution: 0.38,
  },
];

function buildWaterJson(
  profile: WaterProfileSpec,
  wavesEnabled: boolean,
  baseOctaves: number,
  causticsEnabled: boolean,
  depthMul = 1.0,
): string {
  const octaves = Math.max(2, Math.min(36, Math.round(baseOctaves * profile.octaveScale)));
  return JSON.stringify(
    {
      format_version: '1.26.0',
      'minecraft:water_settings': {
        description: {
          identifier: profile.identifier,
        },
        particle_concentrations: {
          cdom: profile.cdom,
          chlorophyll: profile.chlorophyll,
          suspended_sediment: profile.sediment,
        },
        waves: {
          enabled: wavesEnabled,
          depth: Number((0.85 * profile.depthScale * depthMul).toFixed(3)),
          direction_increment: 137.508,
          frequency: profile.freq,
          frequency_scaling: profile.freqScale,
          mix: profile.mix,
          octaves,
          pull: profile.pull,
          sampleWidth: profile.sampleWidth,
          shape: profile.shape,
          speed: profile.speed,
          speed_scaling: profile.speedScale,
        },
        caustics: {
          enabled: causticsEnabled,
          frame_length: 0.05,
          power: profile.causticPower,
          scale: profile.causticScale,
        },
        biome_water_color_contribution: profile.biomeContribution,
      },
    },
    null,
    2,
  );
}

function generateWaterSet(
  prefix: string,
  wavesEnabled: boolean,
  octaves: number,
  causticsEnabled: boolean,
  depthMul: number,
): GeneratedFile[] {
  return WATER_PROFILES.map((profile) => ({
    path: `${prefix}water/${profile.file}`,
    content: buildWaterJson(profile, wavesEnabled, octaves, causticsEnabled, depthMul),
  }));
}

function buildPbrGlobalJson(blocksRoughness = 232): string {
  // Official Mojang 1.21.40 pbr_fallback_settings schema (blocks/actors/particles/items)
  return JSON.stringify(
    {
      format_version: '1.21.40',
      'minecraft:pbr_fallback_settings': {
        blocks: { global_metalness_emissive_roughness_subsurface: [0, 0, blocksRoughness, 0] },
        actors: { global_metalness_emissive_roughness_subsurface: [0, 0, Math.min(248, blocksRoughness), 4] },
        particles: { global_metalness_emissive_roughness_subsurface: [0, 0, 240, 0] },
        items: { global_metalness_emissive_roughness_subsurface: [0, 0, Math.max(216, blocksRoughness - 8), 0] },
      },
    },
    null,
    2,
  );
}

function buildShadowsGlobalJson(style: 'soft_shadows' | 'blocky_shadows', texelSize: number): string {
  // Official Mojang 1.21.80 shadow_settings schema with texel_size control
  return JSON.stringify(
    {
      format_version: '1.21.80',
      'minecraft:shadow_settings': {
        shadow_style: style,
        texel_size: texelSize,
      },
    },
    null,
    2,
  );
}

export function generateBedrockAtmosphereFiles(settings?: BtvSettingsState): GeneratedFile[] {
  const fogDensityMul = Number(settings?.fogDensity ?? 1.0);
  const fogFalloff = Number(settings?.fogHeightFalloff ?? 1.0);
  const renderScale = Number(settings?.renderScale ?? 100);
  const isOverdrive = renderScale >= 300;
  const wavesOn = settings ? Boolean(settings.waterWaves) : true;
  const ssrTier = Number(settings?.ssrQuality ?? 1);
  const mainOctaves = isOverdrive ? 36 : ssrTier >= 3 ? 28 : ssrTier >= 2 ? 20 : ssrTier >= 1 ? 12 : 6;
  const causticsOn = wavesOn && (ssrTier >= 1 || isOverdrive);
  const airDensity = Number(Math.min(0.65, Math.max(0.06, 0.16 * fogDensityMul)).toFixed(3));
  const zeroHeight = Math.round(Math.max(110, Math.min(280, 210 / Math.max(0.5, fogFalloff))));

  return [
    {
      path: 'manifest.json',
      content: `{
  "format_version": 2,
  "header": {
    "name": "btv-r",
    "description": "Better Than Vanilla World Resource Pack (1.21.120-1.26.66): Vanilla-faithful PBR material maps + Cubeir Vanilla-RTX glow, clear glass & clear water (https://github.com/Cubeir/Vanilla-RTX | http://curseforge.com/minecraft-bedrock/texture-packs/vanilla-rtx), dark-cave calibrated lighting, static_light directional Jack O Lanterns, 4 biome water profiles with golden-angle waves, 89 client biomes/fogs & 7 quality subpacks.",
    "uuid": "${BEDROCK_RP_HEADER_UUID}",
    "pack_scope": "any",
    "version": [3, 0, 0],
    "min_engine_version": [1, 21, 120]
  },
  "modules": [
    {
      "description": "btv-r physically calibrated PBR maps, 1.21.120 local_lighting, multi-biome water, 89 biomes & volumetric fogs",
      "type": "resources",
      "uuid": "${BEDROCK_RP_MODULE_UUID}",
      "version": [3, 0, 0]
    }
  ],
  "metadata": {
    "authors": [
      "Better Than Vanilla",
      "Cubeir (Vanilla-RTX base PBR assets: https://github.com/Cubeir/Vanilla-RTX)"
    ],
    "url": "http://curseforge.com/minecraft-bedrock/texture-packs/vanilla-rtx"
  },
  "capabilities": [
    "pbr"
  ],
  "subpacks": [
    {
      "folder_name": "potato",
      "name": "Potato (Ultra-Light / 512px Shadows & Flat Water)",
      "memory_tier": 1
    },
    {
      "folder_name": "low",
      "name": "Performance (Low / 1024px Shadows & 6-octave Water)",
      "memory_tier": 1
    },
    {
      "folder_name": "medium",
      "name": "Balanced (Medium / 1024px Soft Shadows & 12-octave Water)",
      "memory_tier": 2
    },
    {
      "folder_name": "high",
      "name": "High Quality (High / 2048px Soft Shadows & 18-octave Water)",
      "memory_tier": 3
    },
    {
      "folder_name": "ultra",
      "name": "Ultra Realistic (Ultra / 2048px Soft Shadows & 24-octave Water)",
      "memory_tier": 4
    },
    {
      "folder_name": "max",
      "name": "Max Showcase (4096px Soft Shadows & 28-octave Ocean)",
      "memory_tier": 5
    },
    {
      "folder_name": "warning",
      "name": "WARNING Overdrive (2x Max / 4096px Shadows & 36-octave Ocean)",
      "memory_tier": 6
    }
  ]
}
`,
    },
    {
      path: 'texts/en_US.lang',
      content: `item.btv:rtx_core.name=BTV RTX Switcher
`,
    },
    {
      path: 'textures/item_texture.json',
      content: `{
  "resource_pack_name": "btv-r",
  "texture_name": "atlas.items",
  "texture_data": {
    "btv_rtx_core": {
      "textures": "textures/items/btv_rtx_core"
    }
  }
}
`,
    },
    ...generateWaterSet('', wavesOn, mainOctaves, causticsOn, isOverdrive ? 1.65 : 1.0),
    ...generateWaterSet('subpacks/potato/', false, 2, false, 0.55),
    ...generateWaterSet('subpacks/low/', wavesOn, 6, false, 0.78),
    ...generateWaterSet('subpacks/medium/', wavesOn, 12, true, 1.0),
    ...generateWaterSet('subpacks/high/', true, 18, true, 1.15),
    ...generateWaterSet('subpacks/ultra/', true, 24, true, 1.32),
    ...generateWaterSet('subpacks/max/', true, 28, true, 1.48),
    ...generateWaterSet('subpacks/warning/', true, 36, true, 1.65),
    {
      path: 'pbr/global.json',
      content: buildPbrGlobalJson(232),
    },
    {
      path: 'subpacks/potato/pbr/global.json',
      content: buildPbrGlobalJson(246),
    },
    {
      path: 'subpacks/low/pbr/global.json',
      content: buildPbrGlobalJson(244),
    },
    {
      path: 'subpacks/medium/pbr/global.json',
      content: buildPbrGlobalJson(236),
    },
    {
      path: 'subpacks/high/pbr/global.json',
      content: buildPbrGlobalJson(230),
    },
    {
      path: 'subpacks/ultra/pbr/global.json',
      content: buildPbrGlobalJson(224),
    },
    {
      path: 'subpacks/max/pbr/global.json',
      content: buildPbrGlobalJson(224),
    },
    {
      path: 'subpacks/warning/pbr/global.json',
      content: buildPbrGlobalJson(224),
    },
    {
      path: 'shadows/global.json',
      content: buildShadowsGlobalJson('soft_shadows', ssrTier >= 2 ? 2048 : 1024),
    },
    {
      path: 'subpacks/potato/shadows/global.json',
      content: buildShadowsGlobalJson('blocky_shadows', 512),
    },
    {
      path: 'subpacks/low/shadows/global.json',
      content: buildShadowsGlobalJson('blocky_shadows', 1024),
    },
    {
      path: 'subpacks/medium/shadows/global.json',
      content: buildShadowsGlobalJson('soft_shadows', 1024),
    },
    {
      path: 'subpacks/high/shadows/global.json',
      content: buildShadowsGlobalJson('soft_shadows', 2048),
    },
    {
      path: 'subpacks/ultra/shadows/global.json',
      content: buildShadowsGlobalJson('soft_shadows', 2048),
    },
    {
      path: 'subpacks/max/shadows/global.json',
      content: buildShadowsGlobalJson('soft_shadows', 4096),
    },
    {
      path: 'subpacks/warning/shadows/global.json',
      content: buildShadowsGlobalJson('soft_shadows', 4096),
    },
    {
      path: 'local_lighting/local_lighting.json',
      content: buildLocalLightingJson(),
    },
    ...generateBedrockFogTiers(airDensity, zeroHeight),
    ...generateBedrockParticleFiles(),
    ...generateFullBiomeAndPbrFiles(settings),
    {
      path: 'atmospherics/atmosphere.json',
      content: buildVibrantAtmosphericsJson(isOverdrive ? 2.0 : 1.0),
    },
    {
      path: 'subpacks/potato/atmospherics/atmosphere.json',
      content: buildVibrantAtmosphericsJson(0.55),
    },
    {
      path: 'subpacks/low/atmospherics/atmosphere.json',
      content: buildVibrantAtmosphericsJson(0.75),
    },
    {
      path: 'subpacks/warning/atmospherics/atmosphere.json',
      content: buildVibrantAtmosphericsJson(2.0),
    },
    {
      path: 'lighting/global.json',
      content: buildVibrantLightingJson(settings, isOverdrive ? 2.0 : 1.0),
    },
    {
      path: 'subpacks/warning/lighting/global.json',
      content: buildVibrantLightingJson(settings, 2.0),
    },
    {
      path: 'color_grading/color_grading.json',
      content: buildVibrantColorGradingJson(settings),
    },
    {
      path: 'subpacks/potato/color_grading/color_grading.json',
      content: buildSubpackColorGradingJson('potato', settings),
    },
    {
      path: 'subpacks/low/color_grading/color_grading.json',
      content: buildSubpackColorGradingJson('low', settings),
    },
    {
      path: 'subpacks/medium/color_grading/color_grading.json',
      content: buildSubpackColorGradingJson('medium', settings),
    },
    {
      path: 'subpacks/high/color_grading/color_grading.json',
      content: buildSubpackColorGradingJson('high', settings),
    },
    {
      path: 'subpacks/ultra/color_grading/color_grading.json',
      content: buildSubpackColorGradingJson('ultra', settings),
    },
    {
      path: 'subpacks/max/color_grading/color_grading.json',
      content: buildSubpackColorGradingJson('max', settings),
    },
    {
      path: 'subpacks/warning/color_grading/color_grading.json',
      content: buildSubpackColorGradingJson('warning', settings),
    },
    {
      path: 'README_BEDROCK_1_26_66.md',
      content: `# btv-r — World Resource Pack (Minecraft Bedrock 1.21.120 - 1.26.66)

- **3D Block Relief Lighting & Vanilla-Faithful PBR**: Keeps Mojang's original 16x16 block color textures untouched while delivering crisp **3D surface relief lighting** via **902 DirectX (Y-) 32x32 beveled \`_normal.tga\` normal maps** + **401 heightmaps** + **1,313 \`_mers.tga\` sets** + **59 item/particle PBR sets** derived from **Cubeir Vanilla-RTX 1.26.310** (\`https://github.com/Cubeir/Vanilla-RTX\` | \`VANILLA_RTX_LICENSE.txt\`). All \`concrete_*\` blocks are excluded so concrete never glows.
- **Dark-Cave Lighting & Smooth 14-Stop Orbital Curves**: Uses dark neutral \`[24, 28, 38]\` indoor ambient (\`[18, 22, 32]\` + \`sculk_color_grading\` in \`deep_dark\`), 14-stop sunrise/sunset color-temperature keyframes, keyframed \`orbital_offset_degrees\`, per-subpack tone mapping (\`reinhard_luminance\` on Performance/Potato -> ACES on Balanced/High/Ultra), per-subpack \`pbr/global.json\` reflection roughness (\`246..224\`), and \`1.21.80\` \`shadows/global.json\` (\`texel_size\` \`512..4096\`).
- **113+ Emissive Blocks & Directional Jack O'Lantern Behavior**: \`local_lighting.json\` (\`1.21.120\`) covers torches, \`light_block\`, copper lanterns/bulbs (incl. waxed), creaking heart, resin clump, firefly bush, all 17 candle + 17 candle_cake variants, trial spawners, vaults, and sculk. \`minecraft:lit_pumpkin\`, \`lit_furnace\`, \`lit_blast_furnace\`, and \`lit_smoker\` use \`static_light\` + carved-face-only \`_mers.tga\` (\`E=0\` on pumpkin sides/top) + \`btv-b\` forward-only \`btv:jack_o_lantern_beam\` motes. Bedrock does not expose native cone spotlights in \`local_lighting.json\`.
- **4 Biome-Linked Realistic Water Profiles & Volumetric Underwater Depth**: Generates \`water/water.json\`, \`calm.json\`, \`deep_ocean.json\`, and \`swamp_water.json\` with golden-angle waves (\`direction_increment: 137.508\`), calibrated \`cdom\`/\`chlorophyll\`/\`suspended_sediment\`, native caustics, and per-biome \`volumetric.density.water\` underwater haze across \`89\` biome fogs. Waves in Vibrant Visuals are image-based normal/caustic waves, not geometric vertex displacement.
- **Part 2 Integration Audit**: See \`SOURCE_AUDIT_SOURCES_NEW.md\` for the complete breakdown of Extracted, Integrated, Adapted, and Excluded features across \`Water Normals V2\`, \`Definitive Vibrant Visuals\`, \`Vanilla RTX\`, \`VulkanCore_P\`, and \`PrizmaRTX\`.
`,
    },
    {
      path: 'SOURCE_AUDIT_SOURCES_NEW.md',
      content: `# Part 2 Reference Integration Report & Audit (\`https://github.com/secretoplatatito-wq/Sources-new\`)

Every pack was inspected at the manifest, JSON schema, shader/material, and TGA/PNG pixel level for **Android Bedrock 1.26.66** while preserving vanilla block art and respecting licenses.

## 1. EXTRACTED & INTEGRATED (Clean Permissive Assets)
- **\`Vanilla-RTX-1.26.310.mcpack\` (Cubeir — \`VANILLA_RTX_LICENSE.txt\`)**:
  - **Integrated**: **1,315** vanilla-faithful \`1.21.30\` block PBR sets + **59** \`textures/items/\` & \`textures/particle/\` PBR sets (foliage subsurface scattering on leaves/azalea/cherry/vines, water/ice refraction, copper family, all 17 candles, amethyst, sculk, froglights, ores, glass, destroy stages, \`weather.tga\`).
  - **Upgraded to 3D Normal Relief**: **902** non-flat structural/ore/brick/stone/wood heightmaps upgraded programmatically into crisp **32x32 DirectX (Y-) beveled \`_normal.tga\`** maps (\`R = -dH/dx\`, \`G = -dH/dy_screen\`) so every voxel brick/ore/plank catches true 3D directional lighting while keeping 100% vanilla block color art.
  - **Android Safeguard**: Kept \`"capabilities": ["pbr"]\` only (never desktop \`"raytraced"\` DXR) and omitted \`concrete_*\` + preserved BTV's \`E=0\` pumpkin/furnace side overrides.
- **Combined Gameplay Addons Already Merged into \`addons/\` (\`"capabilities": ["pbr"]\` patched on RPs)**:
  - \`Bedrock-Essentials-1.8.4.mcaddon\`, \`backpacks-1.5.mcaddon\`, \`origin-animations-1.4.4.mcpack\`, \`Star_FPS_Counter_V-1.20.mcpack\`.

## 2. ADAPTED (Concepts & Official Schema Patterns Re-Implemented Cleanly)
- **\`Water Normals V2.mcpack\` (Lumen)**:
  - **Adapted**: 4-biome \`1.26.0\` water profile architecture (\`water\`, \`calm\`, \`deep_ocean\`, \`swamp_water\`), underwater \`volumetric.density.water\` scaling (\`0.08..0.24\`) across all 89 biome fogs, Performance/Balanced/Ultra tone-mapping tiers (\`reinhard_luminance\` -> \`aces\`), and wave/caustic octaves (\`2..36\` with golden-angle \`137.508°\`).
  - **Excluded**: Desktop-scale \`108000\` Lux sun values (would overexpose Vibrant Visuals).
- **\`Definitive-Vibrant-Visuals-Default.mcpack\`**:
  - **Adapted**: Per-subpack \`pbr/global.json\` roughness/reflection tiering (\`246\` low-reflection on Performance/Potato -> \`224\` Ultra), \`1.21.80\` \`soft_shadows\` \`texel_size\` scaling (\`512..4096\`), \`minecraft:light_block\` support in \`1.21.120\` \`local_lighting.json\`, \`deep_dark\` \`8400K\` sculk grading + dark \`[18,22,32]\` ambient, and \`pale_garden\` \`#5c6557\` foliage tint.
  - **Excluded**: Custom block color textures, 2 MB caustics strip, legacy \`point_lights/global.json\` format, and broken external namespace IDs (\`resource_embedded:\` / \`Prizma:\`).
- **\`Enhanced Vibrant Visuals v1.9.2.mcpack\` (XiaoCraft)**:
  - **Adapted**: 14-stop sunrise/sunset orbital curves, 12-stop horizon blend curves, and \`113+\` block \`local_lighting.json\` coverage.
  - **Excluded**: \`emissive=10\` global PBR fallback (ruins dark caves).

## 3. INTENTIONALLY EXCLUDED (License, Texture Override, or Android Incompatibility)
- **\`PrizmaRTX 1.3.1.mcpack\` (Al3xis5 / Alegzzis)**:
  - **Why Excluded**: Ships zero open-source license file (copyright retained by author), replaces Mojang's vanilla block colors with stylized \`LRTX\` textures (\`textures/terrain_texture.json\`), targets Windows \`"raytraced"\` DXR, and bundles stray Java \`assets/minecraft/\` folders.
  - **How BTV Delivers Its "3D Lighting & 3D Things" Legally**: Analyzed Prizma's \`Normalmaps Mode\` technique and implemented **902 BTV-generated 32x32 DirectX (\`Y-\`) beveled \`_normal.tga\` maps** directly on permissive Vanilla-RTX heightmaps—delivering sharp 3D brick/ore/wood relief lighting with **zero copyright infringement and 100% vanilla block textures**.
- **\`VulkanCore_P.mcpack\` (Lleafzx)**:
  - **Why Excluded**: \`read.txt\` strictly forbids copying/merging (\`© 2026 All Rights Reserved\`); omits \`pbr\` capability (locks Vibrant Visuals); nukes all 177 vanilla particle emitters (\`max_particles: 0\`); overrides grass sides in \`blocks.json\`; and uses non-Mojang \`render_options/performance_settings.json\`.
  - **Android Backend Honesty**: Resource packs **cannot** switch Minecraft Bedrock's rendering backend from OpenGL ES / ANGLE to Vulkan. Real Android performance gains in BTV's **Performance** (\`low\`) & **Potato** tiers come from disabling caustics, capping waves (\`2–6\` octaves), \`512–1024px\` blocky shadows, muted PBR fallback reflections (\`246\`), \`reinhard_luminance\` grading, halved volumetric fog density, and Script API 40-tick TPS guard.
- **\`Damage Indicator v3.0\`, \`Slot Hotbar Button v1.3.1\`, \`Utility HUD V-1.5\`**: Excluded to keep HUD & \`btv-homescreen\` conflict-free.
`,
    },
    {
      path: 'GEYSER_FLOODGATE_GUIDE.md',
      content: `# Java + Bedrock Together (GeyserMC + Floodgate)

1. Host a Paper / Fabric Java server with **Geyser-Spigot / Geyser-Fabric** and **Floodgate**.
2. Unmodified Bedrock 1.26.66 mobile players can join the same world as Java ZalithLauncher/PC players.
3. The server can synchronize weather/time and push \`btv-r\` / \`btv-homescreen\` resource packs, but cannot push Java \`.jar\` mods or GLSL shaders into the Bedrock client.
`,
    },
  ];
}

export interface HomescreenFilesOptions {
  animatedFrameWidth?: number;
  animatedFrameHeight?: number;
  animatedMetaJson?: string;
  customSplashText?: string;
  studioConfigJson?: string;
  liquidGlassUiConfig?: {
    interfaceMode: 'liquid_glass' | 'completely_transparent';
    materialId: string;
    navLayout: 'vertical' | 'horizontal';
    includeLegacyPlayScreen: boolean;
    transparentFontScale?: number;
  };
}

export function generateBedrockHomescreenFiles(
  options?: HomescreenFilesOptions,
): GeneratedFile[] {
  const frameW = options?.animatedFrameWidth ?? DEFAULT_ANIMATED_GRID.frameWidth;
  const frameH = options?.animatedFrameHeight ?? DEFAULT_ANIMATED_GRID.frameHeight;
  const animMetaJson = options?.animatedMetaJson ?? buildAsepriteFlipbookJson();
  const baseSplashes = [
    'Better Then Vanilla!',
    'Vibrant Visuals Ready!',
    '1.26.66 Mobile Optimized!',
    '1 Torch + 1 Dirt + 1 Glass!',
    'Volumetric Atmosphere & Caustics!',
    'Customize via /storage/emulated/0/btv folder/',
  ];
  const splashes =
    options?.customSplashText && options.customSplashText.trim().length > 0
      ? [options.customSplashText.trim(), ...baseSplashes.filter((s) => s !== options.customSplashText?.trim())]
      : baseSplashes;

  const glassUi = options?.liquidGlassUiConfig;
  const extraGlassFiles: GeneratedFile[] = glassUi
    ? [
        {
          path: 'ui/_global_variables.json',
          content: JSON.stringify(
            {
              $btv_interface_mode: glassUi.interfaceMode,
              $btv_glass_material: glassUi.materialId,
              $btv_nav_layout: glassUi.navLayout,
              $light_button_default_text_color: [0.97, 0.98, 1.0],
              $light_button_hover_text_color: [0.86, 0.78, 1.0],
              $light_button_pressed_text_color: [0.65, 0.85, 1.0],
              $dark_button_default_text_color: [0.95, 0.96, 0.99],
              $dark_button_hover_text_color: [0.86, 0.78, 1.0],
              $dark_button_pressed_text_color: [0.65, 0.85, 1.0],
            },
            null,
            2,
          ),
        },
        ...(glassUi.includeLegacyPlayScreen
          ? [
              {
                path: 'ui/play_screen.json',
                content: JSON.stringify(
                  {
                    namespace: 'play',
                    'btv_glass_world_panel@common.empty_panel': {
                      size: ['100%', '100%'],
                    },
                    'play_screen@common.base_screen': {
                      '$screen_bg_content': 'common.bg_content',
                      '$header_safezone_control': 'common_store.store_top_bar_filler',
                    },
                  },
                  null,
                  2,
                ),
              },
            ]
          : []),
      ]
    : [];

  return [
    {
      path: 'manifest.json',
      content: `{
  "format_version": 2,
  "header": {
    "name": "btv-homescreen",
    "description": "Better Than Vanilla Global Home Screen Pack v2.3: PBR-compatible (keeps Vibrant Visuals unlocked!), BETTER THEN VANILLA title banner, 80-frame GPU-safe MP4 Aseprite flipbook, custom PNG wallpaper, and /storage/emulated/0/btv folder/ sync.",
    "uuid": "${BEDROCK_HOME_HEADER_UUID}",
    "pack_scope": "global",
    "version": [2, 3, 0],
    "min_engine_version": [1, 21, 120]
  },
  "modules": [
    {
      "description": "Home screen logo, splashes, and 3-mode menu background (no world/block/item files)",
      "type": "resources",
      "uuid": "${BEDROCK_HOME_MODULE_UUID}",
      "version": [2, 3, 0]
    }
  ],
  "capabilities": [
    "pbr"
  ],
  "subpacks": [
    {
      "folder_name": "panorama",
      "name": "Paranoia / Panorama Mode (Multi-Image Cubemap)",
      "memory_tier": 1
    },
    {
      "folder_name": "animated",
      "name": "Animated Mode (MP4 -> Smooth 2D Grid Aseprite Flipbook)",
      "memory_tier": 2
    },
    {
      "folder_name": "png",
      "name": "Static PNG Mode (Custom Wallpaper Image)",
      "memory_tier": 1
    }
  ]
}
`,
    },
    ...(options?.studioConfigJson
      ? [
          {
            path: 'btv_homescreen_config.json',
            content: options.studioConfigJson,
          },
        ]
      : []),
    ...extraGlassFiles,
    {
      path: 'splashes.json',
      content: JSON.stringify(
        {
          splashes,
        },
        null,
        2,
      ),
    },
    {
      path: 'ui/start_screen.json',
      content: JSON.stringify(
        {
          namespace: 'start',
          btv_custom_title_banner: {
            type: 'image',
            texture: 'textures/ui/title',
            size: [260, 49],
            keep_ratio: true,
            layer: 5,
          },
          'title_panel_content@common_art.start_title_panel_content': {
            controls: [
              {
                'btv_title_override@start.btv_custom_title_banner': {
                  anchor_from: 'top_middle',
                  anchor_to: 'top_middle',
                },
              },
            ],
          },
        },
        null,
        2,
      ),
    },
    {
      path: 'subpacks/panorama/ui/start_screen.json',
      content: JSON.stringify(
        {
          namespace: 'start',
          btv_custom_title_banner: {
            type: 'image',
            texture: 'textures/ui/title',
            size: [260, 49],
            keep_ratio: true,
            layer: 5,
          },
          'title_panel_content@common_art.start_title_panel_content': {
            controls: [
              {
                'btv_title_override@start.btv_custom_title_banner': {
                  anchor_from: 'top_middle',
                  anchor_to: 'top_middle',
                },
              },
            ],
          },
          'start_screen@common.base_screen': {
            '$safezone_screen_matrix_layer': 5,
            '$screen_content': 'start.start_screen_content',
          },
        },
        null,
        2,
      ),
    },
    {
      path: 'subpacks/animated/textures/ui/btv_animated_bg.json',
      content: animMetaJson,
    },
    {
      path: 'subpacks/animated/ui/start_screen.json',
      content: JSON.stringify(
        {
          namespace: 'start',
          btv_custom_title_banner: {
            type: 'image',
            texture: 'textures/ui/title',
            size: [260, 49],
            keep_ratio: true,
            layer: 5,
          },
          'title_panel_content@common_art.start_title_panel_content': {
            controls: [
              {
                'btv_title_override@start.btv_custom_title_banner': {
                  anchor_from: 'top_middle',
                  anchor_to: 'top_middle',
                },
              },
            ],
          },
          btv_bg_flipbook: {
            anim_type: 'aseprite_flip_book',
            initial_uv: [0, 0],
          },
          btv_animated_bg: {
            type: 'image',
            texture: 'textures/ui/btv_animated_bg',
            size: ['100%', '100%'],
            fill: true,
            uv_size: [frameW, frameH],
            uv: '@start.btv_bg_flipbook',
            disable_anim_fast_forward: true,
          },
          'start_screen@common.base_screen': {
            '$safezone_screen_matrix_layer': 5,
            '$screen_bg_content': 'start.btv_animated_bg',
            '$screen_content': 'start.start_screen_content',
          },
        },
        null,
        2,
      ),
    },
    {
      path: 'subpacks/png/ui/start_screen.json',
      content: JSON.stringify(
        {
          namespace: 'start',
          btv_custom_title_banner: {
            type: 'image',
            texture: 'textures/ui/title',
            size: [260, 49],
            keep_ratio: true,
            layer: 5,
          },
          'title_panel_content@common_art.start_title_panel_content': {
            controls: [
              {
                'btv_title_override@start.btv_custom_title_banner': {
                  anchor_from: 'top_middle',
                  anchor_to: 'top_middle',
                },
              },
            ],
          },
          btv_static_bg: {
            type: 'image',
            texture: 'textures/ui/btv_static_bg',
            size: ['100%', '100%'],
            fill: true,
          },
          'start_screen@common.base_screen': {
            '$safezone_screen_matrix_layer': 5,
            '$screen_bg_content': 'start.btv_static_bg',
            '$screen_content': 'start.start_screen_content',
          },
        },
        null,
        2,
      ),
    },
    {
      path: 'sync_btv_settings.sh',
      content: `#!/data/data/com.termux/files/usr/bin/bash
# Syncs custom Home Screen media from "/storage/emulated/0/btv folder/"
# into Minecraft Android External Storage (/storage/emulated/0/Android/data/com.mojang.minecraftpe/files/games/com.mojang/resource_packs/btv-homescreen)
# WITHOUT forcing file renames or touching manifest.json!
# Folder rules:
#   "/storage/emulated/0/btv folder/animated/" -> 1 file (any original name: .mp4, .mov, .mkv, .webm, .gif, .png)
#   "/storage/emulated/0/btv folder/image/"    -> 1 file (any original name: .png, .jpg, .jpeg, .webp)
#   "/storage/emulated/0/btv folder/paranoia/" -> multiple images (any original names -> panorama_0..5.png)

BTV_ROOT="/storage/emulated/0/btv folder"
ANIM_DIR="$BTV_ROOT/animated"
IMAGE_DIR="$BTV_ROOT/image"
PARANOIA_DIR="$BTV_ROOT/paranoia"
TARGET_PACK_DIR="\${1:-/storage/emulated/0/Android/data/com.mojang.minecraftpe/files/games/com.mojang/resource_packs/btv-homescreen}"

mkdir -p "$ANIM_DIR" "$IMAGE_DIR" "$PARANOIA_DIR"
mkdir -p "$TARGET_PACK_DIR/textures/ui/panorama"
mkdir -p "$TARGET_PACK_DIR/subpacks/panorama/textures/ui/panorama"
mkdir -p "$TARGET_PACK_DIR/subpacks/animated/textures/ui"
mkdir -p "$TARGET_PACK_DIR/subpacks/animated/ui"
mkdir -p "$TARGET_PACK_DIR/subpacks/png/textures/ui"

# 1. Animated Folder (must hold 1 media file with any original filename -> GPU-safe 8x10 Aseprite Grid + JSON)
ANIM_COUNT=$(find "$ANIM_DIR" -maxdepth 1 -type f | wc -l | tr -d ' ')
if [ "$ANIM_COUNT" -gt 1 ]; then
  echo "Warning: $ANIM_DIR has $ANIM_COUNT files (rule: 1 file max). Using first file only."
fi
ANIM_FILE=$(find "$ANIM_DIR" -maxdepth 1 -type f | sort | head -n 1)
if [ -n "$ANIM_FILE" ]; then
  case "\${ANIM_FILE,,}" in
    *.png)
      cp -f "$ANIM_FILE" "$TARGET_PACK_DIR/subpacks/animated/textures/ui/btv_animated_bg.png"
      echo "Synced animated PNG sprite sheet: $(basename "$ANIM_FILE")"
      ;;
    *)
      if command -v ffmpeg >/dev/null 2>&1; then
        # Convert ANY .mp4/.mov/.mkv/.webm/.gif (keeping original filename!) into 80-frame 8x10 2D grid <= 4096px
        FRAME_W=512
        FRAME_H=288
        if command -v ffprobe >/dev/null 2>&1; then
          DIM=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "$ANIM_FILE" | head -n 1)
          SW=\${DIM%x*}
          SH=\${DIM#*x}
          if [ -n "$SW" ] && [ -n "$SH" ] && [ "$SW" -gt 0 ]; then
            FRAME_H=$(( ((512 * SH / SW) / 2) * 2 ))
            [ "$FRAME_H" -gt 384 ] && FRAME_H=384
            [ "$FRAME_H" -lt 180 ] && FRAME_H=180
          fi
        fi
        COLS=8
        ROWS=10
        FRAMES=80
        DUR_MS=140
        SHEET_W=$((COLS * FRAME_W))
        SHEET_H=$((ROWS * FRAME_H))

        ffmpeg -y -ss 0 -t 11.2 -i "$ANIM_FILE" -vf "fps=7.143,scale=\${FRAME_W}:\${FRAME_H}:flags=lanczos,tile=\${COLS}x\${ROWS}" -frames:v 1 -pix_fmt rgb24 "$TARGET_PACK_DIR/subpacks/animated/textures/ui/btv_animated_bg.png" >/dev/null 2>&1

        # Emit matching Aseprite Array JSON companion for aseprite_flip_book
        {
          echo '{"frames":['
          i=0
          while [ "$i" -lt "$FRAMES" ]; do
            col=$((i % COLS))
            row=$((i / COLS))
            fx=$((col * FRAME_W))
            fy=$((row * FRAME_H))
            comma=","
            [ "$i" -eq $((FRAMES - 1)) ] && comma=""
            echo "  {\\"filename\\":\\"btv_frame_\${i}.png\\",\\"frame\\":{\\"x\\":\${fx},\\"y\\":\${fy},\\"w\\":\${FRAME_W},\\"h\\":\${FRAME_H}},\\"rotated\\":false,\\"trimmed\\":false,\\"spriteSourceSize\\":{\\"x\\":0,\\"y\\":0,\\"w\\":\${FRAME_W},\\"h\\":\${FRAME_H}},\\"sourceSize\\":{\\"w\\":\${FRAME_W},\\"h\\":\${FRAME_H}},\\"duration\\":\${DUR_MS}}\${comma}"
            i=$((i + 1))
          done
          echo "],\\"meta\\":{\\"app\\":\\"BTV External Sync\\",\\"version\\":\\"2.3\\",\\"image\\":\\"btv_animated_bg.png\\",\\"format\\":\\"RGBA8888\\",\\"size\\":{\\"w\\":\${SHEET_W},\\"h\\":\${SHEET_H}},\\"scale\\":\\"1\\"}}"
        } > "$TARGET_PACK_DIR/subpacks/animated/textures/ui/btv_animated_bg.json"

        # Update uv_size in animated start_screen.json cleanly
        sed -i "s/\\"uv_size\\": \\[[0-9]*, [0-9]*\\]/\\"uv_size\\": [\${FRAME_W}, \${FRAME_H}]/" "$TARGET_PACK_DIR/subpacks/animated/ui/start_screen.json" 2>/dev/null || true
        echo "Converted $(basename "$ANIM_FILE") -> 80-frame GPU-safe Aseprite grid (\${SHEET_W}x\${SHEET_H})!"
      else
        echo "Install ffmpeg in Termux (pkg install ffmpeg) OR use the in-browser MP4 converter inside Downloads to build btv-homescreen.mcpack directly."
      fi
      ;;
  esac
fi

# 2. Image Folder (must hold 1 image file with any original filename; auto-transcodes JPG/WebP -> true PNG)
IMG_COUNT=$(find "$IMAGE_DIR" -maxdepth 1 -type f | wc -l | tr -d ' ')
if [ "$IMG_COUNT" -gt 1 ]; then
  echo "Warning: $IMAGE_DIR has $IMG_COUNT files (rule: 1 file max). Using first file only."
fi
IMG_FILE=$(find "$IMAGE_DIR" -maxdepth 1 -type f | sort | head -n 1)
if [ -n "$IMG_FILE" ]; then
  if command -v ffmpeg >/dev/null 2>&1; then
    ffmpeg -y -i "$IMG_FILE" -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720" -pix_fmt rgba "$TARGET_PACK_DIR/subpacks/png/textures/ui/btv_static_bg.png" >/dev/null 2>&1
    echo "Converted $(basename "$IMG_FILE") -> 1280x720 RGBA btv_static_bg.png"
  else
    cp -f "$IMG_FILE" "$TARGET_PACK_DIR/subpacks/png/textures/ui/btv_static_bg.png"
    echo "Copied $(basename "$IMG_FILE") (install ffmpeg to auto-transcode JPG/WebP to PNG)"
  fi
fi

# 3. Paranoia / Panorama Folder (supports multiple images with ANY original filenames)
idx=0
while IFS= read -r pfile; do
  [ -z "$pfile" ] && continue
  if [ "$idx" -ge 6 ]; then break; fi
  if command -v ffmpeg >/dev/null 2>&1; then
    ffmpeg -y -i "$pfile" -vf "scale=512:512:force_original_aspect_ratio=increase,crop=512:512" -pix_fmt rgba "$TARGET_PACK_DIR/textures/ui/panorama_$idx.png" >/dev/null 2>&1
    cp -f "$TARGET_PACK_DIR/textures/ui/panorama_$idx.png" "$TARGET_PACK_DIR/textures/ui/panorama/$idx.png"
    cp -f "$TARGET_PACK_DIR/textures/ui/panorama_$idx.png" "$TARGET_PACK_DIR/subpacks/panorama/textures/ui/panorama_$idx.png"
    cp -f "$TARGET_PACK_DIR/textures/ui/panorama_$idx.png" "$TARGET_PACK_DIR/subpacks/panorama/textures/ui/panorama/$idx.png"
  else
    cp -f "$pfile" "$TARGET_PACK_DIR/textures/ui/panorama_$idx.png"
    cp -f "$pfile" "$TARGET_PACK_DIR/textures/ui/panorama/$idx.png"
    cp -f "$pfile" "$TARGET_PACK_DIR/subpacks/panorama/textures/ui/panorama_$idx.png"
    cp -f "$pfile" "$TARGET_PACK_DIR/subpacks/panorama/textures/ui/panorama/$idx.png"
  fi
  echo "Mapped $(basename "$pfile") -> panorama_$idx.png"
  idx=$((idx + 1))
done < <(find "$PARANOIA_DIR" -maxdepth 1 -type f | sort)

if [ -f "$BTV_ROOT/title.png" ]; then
  cp -f "$BTV_ROOT/title.png" "$TARGET_PACK_DIR/textures/ui/title.png"
  echo "Synced custom title.png"
fi

echo "Done! Select Paranoia / Animated / Static PNG in Global Resources -> btv-homescreen -> Settings gear."
`,
    },
    {
      path: 'README_EXISTING_PACK_SYNC.md',
      content: `# btv-homescreen — Global Home Screen Pack & \`/storage/emulated/0/btv folder/\` Guide

## 1. Vibrant Visuals Fix & External Storage
\`btv-homescreen\` declares \`"capabilities": ["pbr"]\` and \`"min_engine_version": [1, 21, 120]\` so activating it in **Global Resources** will **never** disable Vibrant Visuals. Setting Minecraft **Storage Location -> External** places the pack in \`/storage/emulated/0/Android/data/com.mojang.minecraftpe/files/games/com.mojang/resource_packs/btv-homescreen\`.

## 2. Subpack Modes (Settings Gear inside Global Resources -> btv-homescreen)
- **Paranoia / Panorama Mode**: Rotating 6-face cubemap background.
- **Animated Mode**: 80-frame GPU-safe 2D grid \`aseprite_flip_book\` converted from your \`.mp4\`/\`.gif\` (pre-baked with glowing purple eyes wallpaper + customizable via the in-browser MP4 converter or \`sync_btv_settings.sh\`).
- **Static PNG Mode**: Custom \`1280x720\` RGBA PNG wallpaper (pre-baked with the crimson cyber-eye art, properly converted from JPEG to genuine PNG).

## 3. Custom Media Folder (\`/storage/emulated/0/btv folder/\`)
Keep your original filenames—do **not** rename files to \`media1.mp4\` or \`panorama_0.png\`:
- \`/storage/emulated/0/btv folder/animated/\` -> Put **1 file** (\`.mp4\`, \`.gif\`, \`.mov\`, \`.webm\`, or \`.png\`).
- \`/storage/emulated/0/btv folder/image/\` -> Put **1 image** (\`.png\`, \`.jpg\`, \`.webp\`).
- \`/storage/emulated/0/btv folder/paranoia/\` -> Put **multiple images** (up to 6 cubemap faces).

Note: Minecraft Bedrock's JSON UI engine cannot decode raw \`.mp4\` streams natively inside \`start_screen.json\`. Use either the **1-Tap In-Browser MP4 Converter** in BTV Studio or \`bash sync_btv_settings.sh\` in Termux to compile any \`.mp4\` into a GPU-safe \`btv_animated_bg.png\` + \`btv_animated_bg.json\` Aseprite atlas automatically.
`,
    },
  ];
}

export function generateBedrockBehaviorFiles(
  preset: PresetId,
  settings: BtvSettingsState,
): GeneratedFile[] {
  const presetIndexMap: Record<PresetId, number> = {
    potato: 0,
    low: 1,
    medium: 2,
    high: 3,
    ultra: 4,
    max: 5,
    warning: 6,
  };
  const defaultPresetIndex = presetIndexMap[preset] ?? 2;
  const defaultUpscale = Math.max(50, Math.min(1200, Number(settings.renderScale ?? 75)));
  const defaultFogIntensity = Math.max(
    0,
    Math.min(300, Math.round(Number(settings.fogDensity ?? 1.0) * 100)),
  );
  const defaultShaderIntensity = preset === 'warning' ? 200 : 100;
  const defaultParticleIntensity = preset === 'warning' ? 300 : 100;

  return [
    {
      path: 'manifest.json',
      content: `{
  "format_version": 2,
  "header": {
    "name": "btv-b",
    "description": "Better Than Vanilla Behavior Pack v3.0 (1.21.120-1.26.66): craftable BTV RTX Switcher (1 Torch + 1 Dirt + 1 Glass), fullscreen BETTER THEN VANILLA loading screen, 1200% Upscale + WARNING Overdrive Mode (2x max limits), Software RT toggle, and 50s manual feed.",
    "uuid": "${BEDROCK_BP_HEADER_UUID}",
    "version": [3, 0, 0],
    "min_engine_version": [1, 21, 120]
  },
  "modules": [
    {
      "description": "btv-b items, crafting recipes, and .mcfunction presets",
      "type": "data",
      "uuid": "${BEDROCK_BP_DATA_UUID}",
      "version": [3, 0, 0]
    },
    {
      "description": "btv-b Script API controller, fullscreen loading overlay, 1200% Upscale & WARNING Mode (2x)",
      "type": "script",
      "language": "javascript",
      "uuid": "${BEDROCK_BP_SCRIPT_UUID}",
      "entry": "scripts/main.js",
      "version": [3, 0, 0]
    }
  ],
  "dependencies": [
    {
      "uuid": "${BEDROCK_RP_HEADER_UUID}",
      "version": [3, 0, 0]
    },
    {
      "module_name": "@minecraft/server",
      "version": "2.0.0"
    },
    {
      "module_name": "@minecraft/server-ui",
      "version": "2.0.0"
    }
  ]
}
`,
    },
    {
      path: 'items/btv_rtx_core.json',
      content: `{
  "format_version": "1.21.50",
  "minecraft:item": {
    "description": {
      "identifier": "btv:rtx_core",
      "menu_category": {
        "category": "equipment"
      }
    },
    "components": {
      "minecraft:max_stack_size": 1,
      "minecraft:icon": "btv_rtx_core",
      "minecraft:display_name": {
        "value": "item.btv:rtx_core.name"
      },
      "minecraft:hand_equipped": true
    }
  }
}
`,
    },
    {
      path: 'recipes/btv_rtx_core.json',
      content: `{
  "format_version": "1.20.10",
  "minecraft:recipe_shaped": {
    "description": {
      "identifier": "btv:craft_rtx_core"
    },
    "tags": [
      "crafting_table"
    ],
    "pattern": [
      " T ",
      " D ",
      " G "
    ],
    "key": {
      "T": {
        "item": "minecraft:torch"
      },
      "D": {
        "item": "minecraft:dirt"
      },
      "G": {
        "item": "minecraft:glass"
      }
    },
    "unlock": [
      { "item": "minecraft:torch" },
      { "item": "minecraft:dirt" },
      { "item": "minecraft:glass" }
    ],
    "result": {
      "item": "btv:rtx_core",
      "count": 1
    }
  }
}
`,
    },
    ...generateBedrockMcfunctions(),
    {
      path: 'scripts/main.js',
      content: `import { world, system, InputPermissionCategory } from "@minecraft/server";
import { ModalFormData, ActionFormData, FormCancelationReason } from "@minecraft/server-ui";

if (!globalThis.__BTV_SCRIPT_INITIALIZED__) {
  globalThis.__BTV_SCRIPT_INITIALIZED__ = true;

  const PRESETS = [
    "Potato",
    "Low (Performance)",
    "Medium (Balanced)",
    "High (High Quality)",
    "Ultra (Ultra Realistic)",
    "Max",
    "WARNING (2x Overdrive)"
  ];
  const CONFIG_PROP = "btv:config_v30";
  const FOG_TAG = "btv_dynamic_fog";
  const ITEM_ID = "btv:rtx_core";
  const DIRECTIONAL_EMITTERS = new Set([
    "minecraft:lit_pumpkin",
    "minecraft:lit_furnace",
    "minecraft:lit_blast_furnace",
    "minecraft:lit_smoker"
  ]);

  const WARNING_CONSEQUENCES_500 = ${JSON.stringify(BTV_RTX_WARNING_TEXT)};
  const CHAT_MANUAL_AND_INFO = ${JSON.stringify(BTV_CHAT_SEQUENCE_MESSAGES, null, 2)};

  const DEFAULT_CONFIG = {
    shadersEnabled: false,
    settingsUnlocked: false,
    rayTracingEmulation: true,
    presetIndex: ${defaultPresetIndex},
    shaderIntensity: ${defaultShaderIntensity},
    upscalePercent: ${defaultUpscale},
    fogIntensity: ${defaultFogIntensity},
    particleIntensity: ${defaultParticleIntensity},
    autoOptimizer: ${Boolean(settings.autoOptimizer)},
    morningMist: ${Boolean(settings.morningMist)},
    weatherFog: ${Boolean(settings.weatherFog)},
    biomeFog: true,
    cinematicFade: true,
    particlesSunbeams: true,
    particlesWaterSparkle: true,
    particlesMistWisps: true,
    particlesTorchEmbers: true,
    particlesFireflies: true,
    directionalGlowApprox: true
  };

  let activeConfig = loadConfig();
  let lastTickTime = Date.now();
  let rollingTickMs = 50.0;
  let autoDowngraded = false;
  let scanCursor = 0;
  let scriptErrorsCount = 0;
  const activeSequencePlayers = new Set();
  const craftWaitPlayers = new Set();
  const appliedFogByPlayer = new Map();
  const weatherByDimension = new Map();
  const trackedDirectionalEmitters = new Map();

  function loadConfig() {
    try {
      const raw = world.getDynamicProperty(CONFIG_PROP);
      if (typeof raw === "string") {
        return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
      }
    } catch (e) {
      scriptErrorsCount++;
    }
    return { ...DEFAULT_CONFIG };
  }

  function saveConfig(next) {
    activeConfig = { ...DEFAULT_CONFIG, ...next };
    try {
      world.setDynamicProperty(CONFIG_PROP, JSON.stringify(activeConfig));
    } catch (e) {
      scriptErrorsCount++;
    }
  }

  function getForwardNormalFromPermutation(permutation) {
    try {
      const cardinal = permutation.getState("minecraft:cardinal_direction");
      if (cardinal === "north") return { dx: 0, dz: -1 };
      if (cardinal === "south") return { dx: 0, dz: 1 };
      if (cardinal === "west") return { dx: -1, dz: 0 };
      if (cardinal === "east") return { dx: 1, dz: 0 };
      const facing = permutation.getState("facing_direction");
      if (facing === 2) return { dx: 0, dz: -1 };
      if (facing === 3) return { dx: 0, dz: 1 };
      if (facing === 4) return { dx: -1, dz: 0 };
      if (facing === 5) return { dx: 1, dz: 0 };
    } catch (e) {}
    return { dx: 0, dz: 1 };
  }

  function emitterKey(dimId, x, y, z) {
    return dimId + "|" + x + "|" + y + "|" + z;
  }

  function trackEmitterBlock(block) {
    if (!block || !DIRECTIONAL_EMITTERS.has(block.typeId)) return;
    const norm = getForwardNormalFromPermutation(block.permutation);
    const key = emitterKey(block.dimension.id, block.x, block.y, block.z);
    trackedDirectionalEmitters.set(key, {
      dimId: block.dimension.id,
      x: block.x,
      y: block.y,
      z: block.z,
      dx: norm.dx,
      dz: norm.dz,
      typeId: block.typeId
    });
    if (trackedDirectionalEmitters.size > 96) {
      const oldestKey = trackedDirectionalEmitters.keys().next().value;
      if (oldestKey) trackedDirectionalEmitters.delete(oldestKey);
    }
  }

  function lazyScanDirectionalEmitters(player) {
    try {
      const dim = player.dimension;
      const px = Math.floor(player.location.x);
      const py = Math.floor(player.location.y);
      const pz = Math.floor(player.location.z);
      // Sample 18 nearby positions per 40-tick cycle so pre-existing carved pumpkins are found without lag
      for (let i = 0; i < 18; i++) {
        const idx = (scanCursor + i) % 1331;
        const ox = (idx % 11) - 5;
        const oy = ((Math.floor(idx / 11)) % 5) - 1;
        const oz = ((Math.floor(idx / 55)) % 11) - 5;
        const blk = dim.getBlock({ x: px + ox, y: py + oy, z: pz + oz });
        if (blk && DIRECTIONAL_EMITTERS.has(blk.typeId)) {
          trackEmitterBlock(blk);
        }
      }
      scanCursor = (scanCursor + 18) % 1331;
    } catch (e) {}
  }

  function emitDirectionalFrontBeams(player) {
    if (!activeConfig.shadersEnabled || !activeConfig.directionalGlowApprox || !playerHasRtxCore(player)) return;
    if (activeConfig.particleIntensity <= 0 || autoDowngraded) return;
    const dim = player.dimension;
    const px = player.location.x;
    const py = player.location.y;
    const pz = player.location.z;

    for (const [key, entry] of trackedDirectionalEmitters.entries()) {
      if (entry.dimId !== dim.id) continue;
      const distSq = (entry.x - px) ** 2 + (entry.y - py) ** 2 + (entry.z - pz) ** 2;
      if (distSq > 256) continue;
      try {
        const current = dim.getBlock({ x: entry.x, y: entry.y, z: entry.z });
        if (!current || !DIRECTIONAL_EMITTERS.has(current.typeId)) {
          trackedDirectionalEmitters.delete(key);
          continue;
        }
        // Spawn warm light-motes strictly forward of the carved face (0.64 to 1.02 blocks), zero behind
        const forward = 0.64 + Math.random() * 0.36;
        const jitterX = (Math.random() - 0.5) * 0.24;
        const jitterZ = (Math.random() - 0.5) * 0.24;
        dim.spawnParticle("btv:jack_o_lantern_beam", {
          x: entry.x + 0.5 + entry.dx * forward + jitterX * (1 - Math.abs(entry.dx)),
          y: entry.y + 0.35 + Math.random() * 0.32,
          z: entry.z + 0.5 + entry.dz * forward + jitterZ * (1 - Math.abs(entry.dz))
        });
      } catch (e) {}
    }
  }

  function playerHasRtxCore(player) {
    try {
      const inv = player.getComponent("minecraft:inventory");
      const container = inv?.container;
      if (!container) return false;
      for (let i = 0; i < container.size; i++) {
        const stack = container.getItem(i);
        if (stack && stack.typeId === ITEM_ID) return true;
      }
    } catch (e) {}
    return false;
  }

  function getEffectiveWeather(dimensionId) {
    const cached = weatherByDimension.get(dimensionId);
    if (cached) return cached;
    try {
      if (typeof world.getWeather === "function") {
        return world.getWeather();
      }
    } catch (e) {}
    return "Clear";
  }

  function resolveFogIdentifier(player) {
    if (!activeConfig.shadersEnabled || !playerHasRtxCore(player)) return null;
    if (activeConfig.fogIntensity <= 0) return null;

    if (activeConfig.presetIndex === 0 || autoDowngraded || activeConfig.upscalePercent <= 55) {
      return "btv:potato_light";
    }

    const dimId = player.dimension.id;
    if (dimId === "minecraft:nether") return "btv:nether_atmosphere";
    if (dimId === "minecraft:the_end") return "btv:end_atmosphere";

    const weather = getEffectiveWeather(dimId);
    if (activeConfig.weatherFog && (weather === "Rain" || weather === "Thunder")) {
      return "btv:rain_storm";
    }

    const timeOfDay = world.getTimeOfDay();
    const isDawn = timeOfDay >= 22800 || timeOfDay <= 1800;
    if (activeConfig.morningMist && isDawn) {
      return "btv:morning_mist";
    }

    if (activeConfig.presetIndex === 6 || activeConfig.upscalePercent >= 300 || activeConfig.fogIntensity >= 200) {
      return "btv:overworld_warning";
    }

    const rtBoost = activeConfig.rayTracingEmulation ? 1.12 : 1.0;
    const effectiveDensityScore = Math.round(
      ((activeConfig.fogIntensity * activeConfig.shaderIntensity) / 100) * rtBoost
    );
    if (effectiveDensityScore < 35) return "btv:potato_light";
    if (effectiveDensityScore < 65) return "btv:overworld_light";
    if (effectiveDensityScore < 95) return "btv:overworld_atmosphere";
    if (effectiveDensityScore < 125) return "btv:overworld_dense";
    if (effectiveDensityScore < 220) return "btv:overworld_cinematic";
    return "btv:overworld_warning";
  }

  function applyPlayerAtmosphere(player, force = false) {
    const targetFog = resolveFogIdentifier(player);
    const prevFog = appliedFogByPlayer.get(player.id) ?? null;
    if (!force && prevFog === targetFog) return;

    try {
      if (player.fogSettings) {
        if (prevFog !== null) {
          player.fogSettings.pop(FOG_TAG);
        }
        if (targetFog) {
          player.fogSettings.push(targetFog, FOG_TAG);
        }
        appliedFogByPlayer.set(player.id, targetFog);
        return;
      }
    } catch (e) {}

    try {
      if (prevFog !== null || force) {
        player.runCommand("fog @s remove " + FOG_TAG);
      }
      if (targetFog) {
        player.runCommand("fog @s push " + targetFog + " " + FOG_TAG);
      }
      appliedFogByPlayer.set(player.id, targetFog);
    } catch (e) {}
  }

  function spawnAmbientParticles(player) {
    if (!activeConfig.shadersEnabled || !playerHasRtxCore(player)) return;
    if (activeConfig.particleIntensity <= 0) return;

    const perfScale = autoDowngraded ? 0.3 : Math.min(2.0, activeConfig.upscalePercent / 85);
    const effectiveIntensity = (activeConfig.particleIntensity / 100) * (activeConfig.shaderIntensity / 100) * perfScale;
    if (effectiveIntensity <= 0.1) return;

    const spawnPasses = effectiveIntensity >= 2.2 ? 3 : effectiveIntensity >= 1.1 ? 2 : 1;
    const dim = player.dimension;
    const loc = player.location;
    const timeOfDay = world.getTimeOfDay();
    const isDay = timeOfDay < 12500 || timeOfDay > 23000;
    const isDawn = timeOfDay >= 22800 || timeOfDay <= 1800;
    const isNight = timeOfDay >= 13000 && timeOfDay <= 22800;

    for (let pass = 0; pass < spawnPasses; pass++) {
      const rx = (Math.random() - 0.5) * 7.5;
      const rz = (Math.random() - 0.5) * 7.5;

      if (activeConfig.particlesSunbeams && isDay && dim.id === "minecraft:overworld") {
        try {
          dim.spawnParticle("btv:sunbeam_motes", { x: loc.x + rx, y: loc.y + 1.4, z: loc.z + rz });
        } catch (e) {}
      }

      if (activeConfig.particlesMistWisps && (isDawn || activeConfig.fogIntensity >= 100)) {
        try {
          dim.spawnParticle("btv:valley_mist", { x: loc.x + rx, y: loc.y + 0.4, z: loc.z + rz });
        } catch (e) {}
      }

      if (activeConfig.particlesFireflies && isNight && dim.id === "minecraft:overworld") {
        try {
          dim.spawnParticle("btv:night_fireflies", { x: loc.x + rx, y: loc.y + 1.2, z: loc.z + rz });
        } catch (e) {}
      }

      if (activeConfig.particlesTorchEmbers) {
        try {
          const eq = player.getComponent("minecraft:equippable");
          const held = eq?.getEquipment("Mainhand")?.typeId ?? "";
          if (held.includes("torch") || held.includes("lantern") || held === ITEM_ID) {
            dim.spawnParticle("btv:torch_embers", { x: loc.x + 0.4, y: loc.y + 1.1, z: loc.z + 0.4 });
          }
        } catch (e) {}
      }

      if (activeConfig.particlesWaterSparkle && Math.random() < 0.65) {
        try {
          const checkX = Math.floor(loc.x + (Math.random() - 0.5) * 8);
          const checkY = Math.floor(loc.y);
          const checkZ = Math.floor(loc.z + (Math.random() - 0.5) * 8);
          const block = dim.getBlock({ x: checkX, y: checkY, z: checkZ }) ?? dim.getBlock({ x: checkX, y: checkY - 1, z: checkZ });
          if (block && block.typeId.includes("water")) {
            dim.spawnParticle("btv:water_sparkle", { x: block.x + 0.5, y: block.y + 1.05, z: block.z + 0.5 });
          }
        } catch (e) {}
      }
    }
  }

  function spawnCelebrationFireworks(player) {
    const loc = player.location;
    const dim = player.dimension;
    const offsets = [
      { x: 1.5, y: 1.0, z: 1.5 },
      { x: -1.5, y: 1.0, z: 1.5 },
      { x: 0.0, y: 1.2, z: -1.8 }
    ];
    for (const off of offsets) {
      try {
        dim.spawnEntity("minecraft:fireworks_rocket", {
          x: loc.x + off.x,
          y: loc.y + off.y,
          z: loc.z + off.z
        });
      } catch (e) {}
    }
    try {
      dim.spawnParticle("btv:sunbeam_motes", { x: loc.x, y: loc.y + 1.6, z: loc.z });
      dim.spawnParticle("btv:torch_embers", { x: loc.x, y: loc.y + 1.4, z: loc.z });
      player.playSound("fireworks.launch", { volume: 1.0, pitch: 1.0 });
      player.playSound("fireworks.twinkle", { volume: 1.0, pitch: 1.1 });
    } catch (e) {}
  }

  function setLoadingInputLock(player, locked) {
    try {
      if (player.inputPermissions && InputPermissionCategory) {
        player.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera, !locked);
        player.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, !locked);
      }
    } catch (e) {}
  }

  function startActivationSequence(player) {
    const pid = player.id;
    if (activeSequencePlayers.has(pid)) return;
    activeSequencePlayers.add(pid);

    setLoadingInputLock(player, true);
    try {
      player.camera.fade({
        fadeColor: { red: 0.04, green: 0.06, blue: 0.09 },
        fadeTime: { fadeInTime: 0.25, holdTime: 3.4, fadeOutTime: 1.4 }
      });
    } catch (e) {}

    const stages = [
      { tick: 2, pct: 25, bar: "§a████§8░░░░░░░░░░░░", label: "Initializing Vibrant Visuals PBR..." },
      { tick: 20, pct: 55, bar: "§a█████████§8░░░░░░░", label: "Loading 89 Biome Fogs & Water..." },
      { tick: 40, pct: 85, bar: "§a█████████████§8░░░", label: "Calibrating Lighting & Particles..." },
      { tick: 60, pct: 100, bar: "§a████████████████", label: "Complete! Fading into world..." }
    ];

    for (const st of stages) {
      system.runTimeout(() => {
        try {
          player.onScreenDisplay.setTitle("§6§lBETTER THEN VANILLA", {
            subtitle: "§f" + st.label + "\\n" + st.bar + " §e" + st.pct + "%",
            fadeInDuration: 4,
            stayDuration: 26,
            fadeOutDuration: 12
          });
        } catch (e) {}
      }, st.tick);
    }

    system.runTimeout(() => {
      setLoadingInputLock(player, false);
      try {
        player.onScreenDisplay.setTitle("§6§lBETTER THEN VANILLA", {
          subtitle: "§eYou obtained the BTV Graphics Settings!",
          fadeInDuration: 5,
          stayDuration: 60,
          fadeOutDuration: 30
        });
        player.playSound("music.game.end", { volume: 1.0, pitch: 1.0 });
        player.playSound("mob.enderdragon.growl", { volume: 0.65, pitch: 1.0 });
      } catch (e) {}

      spawnCelebrationFireworks(player);
      saveConfig({ ...activeConfig, shadersEnabled: true, settingsUnlocked: true });
      applyPlayerAtmosphere(player, true);

      player.sendMessage("§a§lYou obtained the BTV Graphics Settings!§r §7Manual & info feed starts in 5 seconds...");
    }, 68);

    for (let idx = 0; idx < CHAT_MANUAL_AND_INFO.length; idx++) {
      const delayTicks = 168 + idx * 100;
      system.runTimeout(() => {
        try {
          player.sendMessage(CHAT_MANUAL_AND_INFO[idx]);
          player.playSound("random.orb", { volume: 1.0, pitch: 1.35 });
        } catch (e) {}
        if (idx === CHAT_MANUAL_AND_INFO.length - 1) {
          activeSequencePlayers.delete(pid);
        }
      }, delayTicks);
    }
  }

  function openWarningConfirmation(player) {
    const warnForm = new ActionFormData()
      .title("Are you sure? — Device Consequences")
      .body(WARNING_CONSEQUENCES_500 + "\\n\\n§7Scroll down to confirm or cancel.")
      .button("Confirm & Turn On RTX Graphics")
      .button("Cancel (Keep Shaders OFF)");

    warnForm.show(player).then((res) => {
      if (res.canceled || res.selection !== 0) {
        player.sendMessage("§e[BTV] Graphics switch canceled.");
        return;
      }
      startActivationSequence(player);
    }).catch(() => {});
  }

  function openWarningOverdriveConfirm(player) {
    const overdriveForm = new ActionFormData()
      .title("§cWARNING MODE (2x Beyond All Limits)")
      .body(
        "§cEXTREME LOAD WARNING:§r This overdrive preset pushes EVERY visual limit to §e2x Max§r:\\n" +
        "• Upscale Target: §e1200%§r\\n" +
        "• Shader & RTX Intensity: §e200%§r\\n" +
        "• Fog Intensity: §e300%§r (btv:overworld_warning)\\n" +
        "• Particle Intensity: §e300%§r\\n\\n" +
        "Expect heavy lag, heat, and thermal throttling on mobile devices. Proceed?"
      )
      .button("§cACTIVATE WARNING MODE (1200% / 2x)")
      .button("Cancel");

    overdriveForm.show(player).then((res) => {
      if (res.canceled || res.selection !== 0) return;
      autoDowngraded = false;
      saveConfig({
        ...activeConfig,
        shadersEnabled: true,
        settingsUnlocked: true,
        rayTracingEmulation: true,
        presetIndex: 6,
        shaderIntensity: 200,
        upscalePercent: 1200,
        fogIntensity: 300,
        particleIntensity: 300,
        autoOptimizer: false
      });
      applyPlayerAtmosphere(player, true);
      spawnAmbientParticles(player);
      player.sendMessage("§c[BTV WARNING MODE]§r Active: 1200% Upscale · 200% RT Intensity · 300% Fog & Particles!");
      try { player.onScreenDisplay.setActionBar("§cBTV WARNING MODE: 1200% Upscale / 2x Max"); } catch (e) {}
    }).catch(() => {});
  }

  function openIntensityUpscaleForm(player) {
    const form = new ModalFormData()
      .title("BTV Intensity, Upscale & RT Mode")
      .toggle("Master Graphics Enabled", { defaultValue: activeConfig.shadersEnabled })
      .toggle("Ray Tracing Mode (Software PBR / Emulated RT)", { defaultValue: activeConfig.rayTracingEmulation })
      .dropdown("Quality Preset", PRESETS, { defaultValueIndex: activeConfig.presetIndex })
      .slider("Shader & RTX Intensity (%)", 10, 200, { valueStep: 10, defaultValue: activeConfig.shaderIntensity })
      .slider("Upscale / Resolution Target (%)", 50, 1200, { valueStep: 50, defaultValue: activeConfig.upscalePercent })
      .toggle("Auto-Optimizer (TPS Guard)", { defaultValue: activeConfig.autoOptimizer });

    form.show(player).then((res) => {
      const vals = res.formValues ?? res.values;
      if (res.canceled || !vals) return;
      const [shadersEnabled, rayTracingEmulation, presetIndex, shaderIntensity, upscalePercent, autoOptimizer] = vals;
      autoDowngraded = false;
      const isWarnPreset = Number(presetIndex) === 6;
      saveConfig({
        ...activeConfig,
        shadersEnabled: Boolean(shadersEnabled),
        rayTracingEmulation: Boolean(rayTracingEmulation),
        presetIndex: Number(presetIndex),
        shaderIntensity: isWarnPreset ? 200 : Number(shaderIntensity),
        upscalePercent: isWarnPreset ? 1200 : Number(upscalePercent),
        fogIntensity: isWarnPreset ? 300 : activeConfig.fogIntensity,
        particleIntensity: isWarnPreset ? 300 : activeConfig.particleIntensity,
        autoOptimizer: Boolean(autoOptimizer)
      });
      applyPlayerAtmosphere(player, true);
      const statusText =
        "§a[BTV] " + PRESETS[activeConfig.presetIndex] +
        " | RT: " + (activeConfig.rayTracingEmulation ? "ON" : "Std") +
        " | Int: " + activeConfig.shaderIntensity +
        "% | Up: " + activeConfig.upscalePercent + "%";
      player.sendMessage(statusText);
      try { player.onScreenDisplay.setActionBar(statusText); } catch (e) {}
    }).catch(() => {});
  }

  function openFogSettingsForm(player) {
    const form = new ModalFormData()
      .title("BTV Fog & Atmosphere")
      .slider("Fog Intensity (%)", 0, 300, { valueStep: 10, defaultValue: activeConfig.fogIntensity })
      .toggle("Morning Valley Mist", { defaultValue: activeConfig.morningMist })
      .toggle("Rain & Storm Fog", { defaultValue: activeConfig.weatherFog })
      .toggle("Biome-Adaptive Fog", { defaultValue: activeConfig.biomeFog })
      .toggle("Cinematic Mojang Fade Transition", { defaultValue: activeConfig.cinematicFade });

    form.show(player).then((res) => {
      const vals = res.formValues ?? res.values;
      if (res.canceled || !vals) return;
      const [fogIntensity, morningMist, weatherFog, biomeFog, cinematicFade] = vals;
      saveConfig({
        ...activeConfig,
        fogIntensity: Number(fogIntensity),
        morningMist: Boolean(morningMist),
        weatherFog: Boolean(weatherFog),
        biomeFog: Boolean(biomeFog),
        cinematicFade: Boolean(cinematicFade)
      });
      applyPlayerAtmosphere(player, true);
      const msg = "§a[BTV] Fog Intensity set to §e" + activeConfig.fogIntensity + "%§a.";
      player.sendMessage(msg);
      try { player.onScreenDisplay.setActionBar(msg); } catch (e) {}
    }).catch(() => {});
  }

  function openParticlesForm(player) {
    const form = new ModalFormData()
      .title("BTV Particles & Toggleable FX")
      .slider("Particle Intensity (%)", 0, 300, { valueStep: 10, defaultValue: activeConfig.particleIntensity })
      .toggle("Sunbeam Dust Motes", { defaultValue: activeConfig.particlesSunbeams })
      .toggle("Water Surface Sparkles", { defaultValue: activeConfig.particlesWaterSparkle })
      .toggle("Morning Mist Wisps", { defaultValue: activeConfig.particlesMistWisps })
      .toggle("Torch & Lantern Embers", { defaultValue: activeConfig.particlesTorchEmbers })
      .toggle("Night Fireflies", { defaultValue: activeConfig.particlesFireflies })
      .toggle("Jack O'Lantern Front Beam Approximation", { defaultValue: activeConfig.directionalGlowApprox });

    form.show(player).then((res) => {
      const vals = res.formValues ?? res.values;
      if (res.canceled || !vals) return;
      const [
        particleIntensity,
        particlesSunbeams,
        particlesWaterSparkle,
        particlesMistWisps,
        particlesTorchEmbers,
        particlesFireflies,
        directionalGlowApprox
      ] = vals;
      saveConfig({
        ...activeConfig,
        particleIntensity: Number(particleIntensity),
        particlesSunbeams: Boolean(particlesSunbeams),
        particlesWaterSparkle: Boolean(particlesWaterSparkle),
        particlesMistWisps: Boolean(particlesMistWisps),
        particlesTorchEmbers: Boolean(particlesTorchEmbers),
        particlesFireflies: Boolean(particlesFireflies),
        directionalGlowApprox: Boolean(directionalGlowApprox)
      });
      spawnAmbientParticles(player);
      const msg = "§a[BTV] Particle Intensity set to §e" + activeConfig.particleIntensity + "%§a.";
      player.sendMessage(msg);
      try { player.onScreenDisplay.setActionBar(msg); } catch (e) {}
    }).catch(() => {});
  }

  function runCompatibilityAudit(player) {
    const hasWeatherApi = typeof world.getWeather === "function";
    const hasFogApi = Boolean(player.fogSettings);
    const hasInputLockApi = Boolean(player.inputPermissions && InputPermissionCategory);
    const tpsEstimate = Math.min(20, Math.round((1000 / Math.max(50, rollingTickMs)) * 10) / 10);
    const overLimit = activeConfig.upscalePercent > 100 || activeConfig.presetIndex >= 4;

    const auditForm = new ActionFormData()
      .title("Android 1.26.66 Compatibility Audit")
      .body(
        "§aPlatform Target:§r Android Minecraft Bedrock 1.26.66 (Vibrant Visuals PBR)\\n" +
        "§f• @minecraft/server Weather API: " + (hasWeatherApi ? "§aOK" : "§eFallback") + "\\n" +
        "§f• Player fogSettings API: " + (hasFogApi ? "§aOK" : "§eRunCommand Fallback") + "\\n" +
        "§f• Input Lock (Loading Fade): " + (hasInputLockApi ? "§aOK" : "§eSkipped") + "\\n" +
        "§f• Rolling Tick Time: §b" + Math.round(rollingTickMs) + " ms§r (" + tpsEstimate + " TPS)\\n" +
        "§f• Tracked Script Errors: " + (scriptErrorsCount === 0 ? "§a0" : "§e" + scriptErrorsCount) + "\\n" +
        "§f• Mobile Load Status: " + (overLimit ? "§eHeavy (Use Performance/Balanced if phone warms)" : "§aMobile Safe") + "\\n\\n" +
        "§7Note: Android uses GLES/Vibrant Visuals PBR (no hardware DXR or Vulkan backend switch via RP). Both btv-r and btv-homescreen declare PBR capability."
      )
      .button("Back to Diagnostics");

    auditForm.show(player).then(() => openDiagnosticsAndFunctions(player)).catch(() => {
      scriptErrorsCount++;
    });
  }

  function openDiagnosticsAndFunctions(player) {
    const tpsEstimate = Math.min(20, Math.round((1000 / Math.max(50, rollingTickMs)) * 10) / 10);
    const currentFog = resolveFogIdentifier(player) ?? "none";
    const weather = getEffectiveWeather(player.dimension.id);
    const warnings = [];
    if (rollingTickMs > 65) warnings.push("§cHigh tick time (" + Math.round(rollingTickMs) + "ms) -> Switch to Performance/Balanced");
    if (!activeConfig.settingsUnlocked) warnings.push("§eRun 'Turn on RTX?' first to unlock full settings");
    if (activeConfig.upscalePercent > 90 && activeConfig.particleIntensity > 100) warnings.push("§eHigh GPU/Particle load on mobile");

    const diag = new ActionFormData()
      .title("BTV Diagnostics & Mobile Presets")
      .body(
        "TPS: §b" + tpsEstimate + "§r (" + Math.round(rollingTickMs) + " ms/tick) | Errors: §a" + scriptErrorsCount +
        "\\nDimension: §7" + player.dimension.id + "§r | Weather: §b" + weather +
        "\\nActive Fog: §a" + currentFog +
        "\\nTracked Directional Emitters: §b" + trackedDirectionalEmitters.size +
        "\\n§7Bedrock Note: Water waves are image-based normals; Jack O Lantern uses static_light + forward beam motes; blocks use 902 32x32 DirectX 3D normals." +
        "\\n§fWarnings: " + (warnings.length ? warnings.join("\\n") : "§aNone (Healthy)")
      )
      .button("Run Mobile Preset: Performance")
      .button("Run Mobile Preset: Balanced")
      .button("Run Mobile Preset: High Quality")
      .button("Run Mobile Preset: Ultra")
      .button("Run Android Compatibility Audit")
      .button("Spawn Particles Showcase")
      .button("Back");

    diag.show(player).then((res) => {
      if (res.canceled) return;
      if (res.selection === 0) {
        saveConfig({ ...activeConfig, presetIndex: 1, shaderIntensity: 60, upscalePercent: 65, fogIntensity: 70, particleIntensity: 50, autoOptimizer: true });
        try { player.runCommand("function btv/apply_performance"); } catch (e) { scriptErrorsCount++; }
        applyPlayerAtmosphere(player, true);
      } else if (res.selection === 1) {
        saveConfig({ ...activeConfig, presetIndex: 2, shaderIntensity: 80, upscalePercent: 75, fogIntensity: 100, particleIntensity: 80, autoOptimizer: true });
        try { player.runCommand("function btv/apply_balanced"); } catch (e) { scriptErrorsCount++; }
        applyPlayerAtmosphere(player, true);
      } else if (res.selection === 2) {
        saveConfig({ ...activeConfig, presetIndex: 3, shaderIntensity: 95, upscalePercent: 85, fogIntensity: 110, particleIntensity: 100 });
        try { player.runCommand("function btv/apply_high_quality"); } catch (e) { scriptErrorsCount++; }
        applyPlayerAtmosphere(player, true);
      } else if (res.selection === 3) {
        saveConfig({ ...activeConfig, presetIndex: 4, shaderIntensity: 100, upscalePercent: 100, fogIntensity: 130, particleIntensity: 130 });
        try { player.runCommand("function btv/apply_ultra"); } catch (e) { scriptErrorsCount++; }
        applyPlayerAtmosphere(player, true);
      } else if (res.selection === 4) {
        runCompatibilityAudit(player);
      } else if (res.selection === 5) {
        try { player.runCommand("function btv/particles_showcase"); } catch (e) { scriptErrorsCount++; }
      } else if (res.selection === 6) {
        openBtvHub(player);
      }
    }).catch(() => {
      scriptErrorsCount++;
    });
  }

  function openVibrantVisualsFixGuide(player) {
    const guide = new ActionFormData()
      .title("Fix Greyed-Out Vibrant Visuals")
      .body(
        "§eWhy are 'Vibrant Visuals' & 'Ray Traced' greyed out in Video Settings?\\n\\n" +
        "§a1. Exit to Main Menu first:§r In-game Mode switching is locked if §bIn-game graphics mode switching§r is OFF.\\n" +
        "§a2. In Main Menu -> Settings -> Video:§r Turn ON §bIn-game graphics mode switching§r and choose §bVibrant Visuals§r.\\n" +
        "§a3. Global Resources:§r Both §bbtv-r§r and §bbtv-homescreen§r declare PBR capability. Remove any older non-PBR packs from Global Resources.\\n" +
        "§a4. Hardware DXR Note:§r 'Ray Traced' is Windows DXR-only; use BTV's §bRay Tracing Mode (Software PBR)§r inside this item on Android."
      )
      .button("Back to BTV Hub");

    guide.show(player).then(() => openBtvHub(player)).catch(() => {});
  }

  function openBtvHub(player) {
    if (!playerHasRtxCore(player)) {
      player.sendMessage("§c[BTV] You do not have the BTV RTX Switcher item! Craft it in a Crafting Table with 1 Torch + 1 Dirt + 1 Glass.");
      return;
    }

    const presetName = PRESETS[activeConfig.presetIndex] || "Medium (Balanced)";
    const tpsEstimate = Math.min(20, Math.round((1000 / Math.max(50, rollingTickMs)) * 10) / 10);

    const hub = new ActionFormData()
      .title("BTV Custom Graphics Menu v3.1")
      .body(
        "Status: " + (activeConfig.shadersEnabled ? "§aVibrant/RT PBR ON§r" : "§cOFF§r") +
        " | Software RT: " + (activeConfig.rayTracingEmulation ? "§bON§r" : "§7OFF§r") +
        "\\nPreset: §b" + presetName +
        "§r | Intensity: §e" + activeConfig.shaderIntensity + "%§r | Upscale: §e" + activeConfig.upscalePercent + "%§r" +
        "\\nFog: §e" + activeConfig.fogIntensity + "%§r | Particles: §e" + activeConfig.particleIntensity + "%§r" +
        "\\nOptimizer: " + (activeConfig.autoOptimizer ? "§aAuto§r" : "§7Manual§r") +
        (autoDowngraded ? " §e(Lag Safe Mode)" : "") +
        "\\nTick Time: " + Math.round(rollingTickMs) + " ms (" + tpsEstimate + " TPS)"
      )
      .button("Turn on RTX?")
      .button("Intensity, Upscale (to 1200%) & RT")
      .button("§cWARNING Mode (2x Beyond All Limits)")
      .button("Fog & Atmosphere Settings")
      .button("Particles & Toggleable FX")
      .button("Diagnostics & mcfunctions")
      .button("Fix Greyed-Out Vibrant Visuals?")
      .button("Turn OFF Graphics");

    hub.show(player).then((res) => {
      if (res.canceled) return;
      if (res.selection === 0) {
        openWarningConfirmation(player);
      } else if (res.selection === 1) {
        if (!activeConfig.settingsUnlocked) openWarningConfirmation(player);
        else openIntensityUpscaleForm(player);
      } else if (res.selection === 2) {
        openWarningOverdriveConfirm(player);
      } else if (res.selection === 3) {
        if (!activeConfig.settingsUnlocked) openWarningConfirmation(player);
        else openFogSettingsForm(player);
      } else if (res.selection === 4) {
        if (!activeConfig.settingsUnlocked) openWarningConfirmation(player);
        else openParticlesForm(player);
      } else if (res.selection === 5) {
        openDiagnosticsAndFunctions(player);
      } else if (res.selection === 6) {
        openVibrantVisualsFixGuide(player);
      } else if (res.selection === 7) {
        saveConfig({ ...activeConfig, shadersEnabled: false });
        applyPlayerAtmosphere(player, true);
        player.sendMessage("§e[BTV] Graphics turned OFF.");
      }
    }).catch(() => {});
  }

  world.afterEvents.playerPlaceBlock.subscribe((ev) => {
    try {
      if (DIRECTIONAL_EMITTERS.has(ev.block.typeId)) {
        trackEmitterBlock(ev.block);
      }
    } catch (e) {}
  });

  world.afterEvents.playerBreakBlock.subscribe((ev) => {
    try {
      const key = emitterKey(ev.dimension.id, ev.block.x, ev.block.y, ev.block.z);
      trackedDirectionalEmitters.delete(key);
    } catch (e) {}
  });

  world.afterEvents.playerSpawn.subscribe((ev) => {
    const player = ev.player;
    setLoadingInputLock(player, false);
    if (ev.initialSpawn) {
      applyPlayerAtmosphere(player, true);
      if (!playerHasRtxCore(player)) {
        player.sendMessage("§a[BTV]§r Craft §eBTV RTX Switcher§r (§f1 Torch + 1 Dirt + 1 Glass§r) to unlock graphics & Software RT settings!");
      } else if (activeConfig.shadersEnabled) {
        player.sendMessage("§a[BTV]§r Graphics active! Hold §eBTV RTX Switcher§r or type §b!btv§r to customize.");
      }
    }
  });

  world.afterEvents.playerLeave.subscribe((ev) => {
    activeSequencePlayers.delete(ev.playerId);
    craftWaitPlayers.delete(ev.playerId);
    appliedFogByPlayer.delete(ev.playerId);
  });

  world.afterEvents.weatherChange.subscribe((ev) => {
    try {
      weatherByDimension.set(ev.dimension, ev.newWeather);
      for (const player of world.getPlayers()) {
        applyPlayerAtmosphere(player, true);
      }
    } catch (e) {}
  });

  world.afterEvents.playerInventoryItemChange.subscribe((ev) => {
    const player = ev.player;
    const gained = ev.itemStack?.typeId === ITEM_ID && ev.beforeItemStack?.typeId !== ITEM_ID;
    if (!gained) return;

    player.sendMessage("§a§lCongratulations!§r You crafted the §eBTV RTX Switcher§r! Exit the crafting table and hold the item to switch graphics.");
    try {
      player.playSound("random.levelup", { volume: 1.0, pitch: 1.1 });
    } catch (e) {}

    if (!craftWaitPlayers.has(player.id)) {
      craftWaitPlayers.add(player.id);
      let attempts = 0;
      const tryShow = () => {
        attempts++;
        if (attempts > 15 || !playerHasRtxCore(player)) {
          craftWaitPlayers.delete(player.id);
          return;
        }
        const probe = new ActionFormData()
          .title("Congratulations! BTV Item Crafted")
          .body("You crafted the BTV RTX Switcher (1 Torch + 1 Dirt + 1 Glass). Hold the item and press 'Turn on RTX?' to unlock graphics.")
          .button("Open Graphics Menu")
          .button("Later");

        probe.show(player).then((res) => {
          if (res.canceled && res.cancelationReason === FormCancelationReason.UserBusy) {
            system.runTimeout(tryShow, 20);
            return;
          }
          craftWaitPlayers.delete(player.id);
          if (!res.canceled && res.selection === 0) {
            openBtvHub(player);
          }
        }).catch(() => {
          craftWaitPlayers.delete(player.id);
        });
      };
      system.runTimeout(tryShow, 10);
    }
  });

  world.afterEvents.itemUse.subscribe((ev) => {
    const player = ev.source;
    if (ev.itemStack?.typeId === ITEM_ID) {
      openBtvHub(player);
    }
  });

  world.beforeEvents.chatSend.subscribe((ev) => {
    if (ev.message.trim().toLowerCase() === "!btv") {
      ev.cancel = true;
      const sender = ev.sender;
      system.run(() => openBtvHub(sender));
    }
  });

  system.runInterval(() => {
    const now = Date.now();
    const elapsed = now - lastTickTime;
    lastTickTime = now;
    const avgMsPerTick = elapsed / 40;
    rollingTickMs = rollingTickMs * 0.7 + avgMsPerTick * 0.3;

    if (activeConfig.autoOptimizer) {
      if (rollingTickMs > 72 && !autoDowngraded) {
        autoDowngraded = true;
      } else if (rollingTickMs < 54 && autoDowngraded) {
        autoDowngraded = false;
      }
    } else {
      autoDowngraded = false;
    }

    for (const player of world.getPlayers()) {
      if (activeConfig.shadersEnabled && !playerHasRtxCore(player)) {
        saveConfig({ ...activeConfig, shadersEnabled: false });
      }
      applyPlayerAtmosphere(player);
      lazyScanDirectionalEmitters(player);
      emitDirectionalFrontBeams(player);
      spawnAmbientParticles(player);
    }
  }, 40);
}
`,
    },
    {
      path: 'INSTALL_BEDROCK_1_26_66.md',
      content: `# Better Than Vanilla Bedrock 1.26.66 — Unified Part 2 Integration (3D Normal Relief, Multi-Biome Water, Dark Caves & Mobile Presets)

This \`.mcaddon\` (> 6 MB full asset bundle) installs:
1. **\`btv-b\` (Behavior Pack)** — Craftable **BTV RTX Switcher** (\`btv:rtx_core\`: **1 Torch + 1 Dirt + 1 Glass**), \`@minecraft/server-ui 2.0.0\`, fullscreen **BETTER THEN VANILLA** loading screen, **Android 1.26.66 Compatibility Audit**, 4 core mobile preset functions (\`apply_performance\`, \`apply_balanced\`, \`apply_high_quality\`, \`apply_ultra\`), **Upscale up to 1200%**, **WARNING Mode (2x Beyond All Limits)**, and **directional front-face particle beam approximation** for \`lit_pumpkin\` / lit furnaces.
2. **\`btv-r\` (World Resource Pack)** — Preserves **Mojang's vanilla terrain & sky color art** while delivering **902 32x32 DirectX (Y-) 3D beveled \`_normal.tga\` maps** + **401 heightmaps** + **1,313 \`_mers.tga\` sets** + **59 item/particle PBR sets** (derived from **Cubeir Vanilla-RTX 1.26.310** with \`VANILLA_RTX_LICENSE.txt\`), **113+ \`local_lighting\` entries** (incl. \`light_block\` & \`static_light\` carved-face Jack O'Lanterns), **14-stop sunrise/sunset curves** + dark cave ambient (\`[24, 28, 38]\` & \`deep_dark\` \`[18, 22, 32]\`), **per-subpack \`pbr/global.json\` & \`color_grading.json\`**, **4 biome-linked \`1.26.0\` water profiles + \`volumetric.density.water\`**, and 7 subpacks (\`potato\`, \`low\` Performance, \`medium\` Balanced, \`high\` High Quality, \`ultra\` Ultra, \`max\`, \`warning\`). See \`btv-r/SOURCE_AUDIT_SOURCES_NEW.md\` for full documentation.
3. **\`btv-homescreen\` (Global Home Screen Pack)** — Declares \`"capabilities": ["pbr"]\` so Vibrant Visuals never locks, renames the menu title to **BETTER THEN VANILLA**, and includes Paranoia/Panorama, 80-frame MP4 Aseprite flipbook, and Static PNG modes.
4. **Combined Mods from Repo (\`addons/\`)** — Bundled with \`"capabilities": ["pbr"]\` patched so Vibrant Visuals stays enabled: \`mace_combat_bp\`, \`bedrock_essentials_bp/rp\`, \`backpacks_bp/rp\`, \`origin_animations_rp\`, and \`star_fps_counter_rp\`.

## Honest Android Engine Scope
- **3D Block Lighting**: BTV achieves Prizma-style 3D block bevel lighting cleanly via **902 32x32 DirectX (\`Y-\`) tangent-space \`_normal.tga\` maps** derived from permissive Vanilla-RTX heightmaps—without copying copyrighted PrizmaRTX textures or altering vanilla block colors.
- **Lighting**: Bedrock \`local_lighting.json\` only exposes \`point_light\` and \`static_light\`. Switching \`minecraft:lit_pumpkin\` to \`static_light\` prevents unwanted 360° backface illumination while carved-face PBR maps + \`btv:jack_o_lantern_beam\` simulate directional warmth forward.
- **Water**: Vibrant Visuals water uses image-based wave normals (\`direction_increment: 137.508\`) and volumetric depth absorption rather than geometric mesh vertex displacement.
- **VulkanCore Note**: Resource packs cannot switch Bedrock from OpenGL ES / ANGLE to Vulkan; BTV's Performance/Potato tiers optimize mobile FPS using Mojang's official shadow, water-octave, caustics, fog-density, and PBR roughness controls.

## Windows DXR Note (BetterRTX)
On Windows PCs with RTX GPUs, install **BetterRTX** (\`https://bedrock.graphics/\` / \`https://github.com/BetterRTX/BetterRTX-Installer\`) alongside \`btv-r\` for full hardware DXR ray tracing.
`,
    },
  ];
}

