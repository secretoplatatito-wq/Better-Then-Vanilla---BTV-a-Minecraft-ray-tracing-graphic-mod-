import JSZip from 'jszip';
import { BtvSettingsState, PresetId } from '../lib/btvConfig';
import { GeneratedFile, generateFabricModFiles } from './fabricModFiles';
import { generateShaderPackFiles } from './shaderPackFiles';
import { generateBedrockBinaryAssets } from './bedrockTextures';
import {
  CustomHomescreenMedia,
  loadCuratedPackArchives,
  loadDefaultHomescreenMedia,
} from './homescreenMedia';
import { BTV_MOD_ICON_ASSET } from '../lib/assetUrl';
import {
  HomescreenFilesOptions,
  generateBedrockAtmosphereFiles,
  generateBedrockBehaviorFiles,
  generateBedrockHomescreenFiles,
  generatePcReshadeFiles,
} from './pcAndBedrockFiles';

export type BundleTrackId =
  | 'bedrock_addon'
  | 'bedrock_homescreen'
  | 'fabric'
  | 'shader'
  | 'pc'
  | 'bedrock'
  | 'master';

export interface PackageSummary {
  id: Exclude<BundleTrackId, 'master'>;
  title: string;
  filename: string;
  trackLabel: string;
  description: string;
  files: GeneratedFile[];
}

export const BTV_MOD_ICON_URL = BTV_MOD_ICON_ASSET;

export function buildBedrockAddonFiles(
  preset: PresetId,
  settings: BtvSettingsState,
  homescreenOptions?: HomescreenFilesOptions,
): GeneratedFile[] {
  const rpFiles = generateBedrockAtmosphereFiles(settings).map((f) => ({
    path: `btv-r/${f.path}`,
    content: f.content,
  }));
  const bpFiles = generateBedrockBehaviorFiles(preset, settings).map((f) => ({
    path: f.path === 'INSTALL_BEDROCK_1_26_66.md' ? f.path : `btv-b/${f.path}`,
    content: f.content,
  }));
  const homeFiles = generateBedrockHomescreenFiles(homescreenOptions).map((f) => ({
    path: `btv-homescreen/${f.path}`,
    content: f.content,
  }));
  return [...bpFiles, ...rpFiles, ...homeFiles];
}

export function buildAllPackages(
  minecraftVersion: string,
  preset: PresetId,
  settings: BtvSettingsState,
  homescreenOptions?: HomescreenFilesOptions,
): Record<Exclude<BundleTrackId, 'master'>, PackageSummary> {
  return {
    bedrock_addon: {
      id: 'bedrock_addon',
      title: 'Better Than Vanilla Bedrock Mod (.mcaddon · > 5 MB)',
      filename: 'Better_Than_Vanilla_Bedrock_1_26_66.mcaddon',
      trackLabel: 'Track C Mod · btv-b + btv-r + btv-homescreen + 5 Repo Addons (1.21.120–1.26.66)',
      description:
        '1,315 block + 59 item/particle Vanilla-RTX 1.26.310 PBR sets (902 32x32 DirectX Y- 3D normal maps, leaf SSS, ice, copper, 17 candles, water, glass) preserving vanilla block textures, 14-stop orbital lighting, 113+ local_lighting blocks (incl. light_block & directional static_light Jack O Lanterns), 4 biome water profiles + volumetric underwater haze, per-subpack PBR/color grading, 1200% Warning mode, Android Compatibility Audit, and 5 PBR-patched repo addons.',
      files: buildBedrockAddonFiles(preset, settings, homescreenOptions),
    },
    bedrock_homescreen: {
      id: 'bedrock_homescreen',
      title: 'btv-homescreen Global Menu Pack v2.3 (.mcpack)',
      filename: 'btv-homescreen.mcpack',
      trackLabel: 'Track C Home Screen · 80-Frame MP4 Aseprite + Custom PNG + Title',
      description:
        'PBR-compatible global menu pack with your BETTER THEN VANILLA title, 80-frame glowing purple eyes MP4 Aseprite animation, true RGBA crimson-eye static PNG, 3 selectable subpacks, and /storage/emulated/0/btv folder/ External Storage sync.',
      files: generateBedrockHomescreenFiles(homescreenOptions),
    },
    fabric: {
      id: 'fabric',
      title: 'Better Than Vanilla Fabric Mod',
      filename: 'better-than-vanilla-fabric.zip',
      trackLabel: 'Track A1 + A6 · Java / ZalithLauncher',
      description:
        'Complete Gradle project, Java optimizer, GL renderer detector, touch UI, and GitHub Actions .jar builder.',
      files: generateFabricModFiles(minecraftVersion, preset, settings),
    },
    shader: {
      id: 'shader',
      title: 'BTV Atmosphere Mobile Shader Pack',
      filename: 'BTV_Atmosphere_Mobile.zip',
      trackLabel: 'Track A2 · Iris / Sodium GLSL + Voyager Patcher',
      description:
        'MIT-licensed mobile GLSL shaders (volumetric fog, 3D clouds, god rays, CAS upscaler, WARNING 1200% profile) + local Voyager ARR patcher.',
      files: generateShaderPackFiles(settings),
    },
    pc: {
      id: 'pc',
      title: 'Windows ReShade, BetterRTX & DLSS 5 Guide',
      filename: 'BTV_PC_ReShade_Preset.zip',
      trackLabel: 'Track B · Windows PC Bonus (ReShade + BetterRTX + DLSS 5)',
      description:
        'Permissively licensed ReShade FX preset, one-click Windows batch helper, BetterRTX + Cubeir Vanilla-RTX DXR guide, and DLSS 5 Visual Enhancer notes.',
      files: generatePcReshadeFiles(settings),
    },
    bedrock: {
      id: 'bedrock',
      title: 'btv-r World Resource Pack Only (.mcpack)',
      filename: 'btv-r.mcpack',
      trackLabel: 'Track C World RP Only · Bedrock 1.21.120–1.26.66',
      description:
        'Standalone btv-r resource pack with 1,315 block + 59 item/particle Vanilla-RTX 1.26.310 PBR sets (902 32x32 DirectX Y- 3D _normal.tga maps, leaf SSS, concrete_* excluded), 113+ local_lighting emissives, static_light carved-face Jack O Lanterns, 14-stop sunrise/sunset + dark caves, soft shadows, 4 biome water profiles + volumetric underwater haze, per-subpack PBR/color grading, 89 biomes/fogs, 7 subpacks, and SOURCE_AUDIT_SOURCES_NEW.md.',
      files: generateBedrockAtmosphereFiles(settings),
    },
  };
}

async function mergeZipEntries(
  targetZip: JSZip,
  archiveBytes: Uint8Array | undefined,
  pathPrefix: string,
): Promise<void> {
  if (!archiveBytes) return;
  const srcZip = await JSZip.loadAsync(archiveBytes);
  const entries = Object.values(srcZip.files);
  for (const entry of entries) {
    if (entry.dir) continue;
    const cleanName = entry.name.replace(/^\/+/, '');
    const data = await entry.async('uint8array');
    targetZip.file(`${pathPrefix}${cleanName}`, data);
  }
}

export async function createPackageBlob(
  files: GeneratedFile[],
  packageId?: Exclude<BundleTrackId, 'master'>,
  customHomescreen?: CustomHomescreenMedia,
): Promise<Blob> {
  const zip = new JSZip();

  let effectiveFiles = files;
  let mergedHomescreen = customHomescreen;
  let curatedArchives:
    | { cubeirGlowPbrZip?: Uint8Array; repoCombinedAddonsZip?: Uint8Array }
    | undefined;

  if (
    packageId === 'bedrock_addon' ||
    packageId === 'bedrock_homescreen' ||
    packageId === 'bedrock'
  ) {
    const [defaults, loadedArchives] = await Promise.all([
      loadDefaultHomescreenMedia(),
      packageId === 'bedrock_addon' || packageId === 'bedrock'
        ? loadCuratedPackArchives()
        : Promise.resolve(undefined),
    ]);
    curatedArchives = loadedArchives;
    mergedHomescreen = {
      ...defaults,
      ...customHomescreen,
      titlePng: customHomescreen?.titlePng ?? defaults.titlePng,
      staticBgPng: customHomescreen?.staticBgPng ?? defaults.staticBgPng,
      animatedSheetPng: customHomescreen?.animatedSheetPng ?? defaults.animatedSheetPng,
      animatedMetaJson: customHomescreen?.animatedMetaJson ?? defaults.animatedMetaJson,
      frameWidth: customHomescreen?.frameWidth ?? defaults.frameWidth,
      frameHeight: customHomescreen?.frameHeight ?? defaults.frameHeight,
    };

    if (
      (packageId === 'bedrock_addon' || packageId === 'bedrock_homescreen') &&
      customHomescreen &&
      (customHomescreen.animatedMetaJson ||
        customHomescreen.frameWidth ||
        customHomescreen.frameHeight ||
        customHomescreen.customSplashText ||
        customHomescreen.studioConfigJson ||
        customHomescreen.liquidGlassUiConfig)
    ) {
      const updatedHomeFiles = generateBedrockHomescreenFiles({
        animatedFrameWidth: mergedHomescreen.frameWidth,
        animatedFrameHeight: mergedHomescreen.frameHeight,
        animatedMetaJson: mergedHomescreen.animatedMetaJson,
        customSplashText: mergedHomescreen.customSplashText,
        studioConfigJson: mergedHomescreen.studioConfigJson,
        liquidGlassUiConfig: mergedHomescreen.liquidGlassUiConfig,
      });
      const prefix = packageId === 'bedrock_addon' ? 'btv-homescreen/' : '';
      const overrideMap = new Map(updatedHomeFiles.map((f) => [`${prefix}${f.path}`, f.content]));
      const existingPaths = new Set(files.map((f) => f.path));
      effectiveFiles = files.map((f) =>
        overrideMap.has(f.path) ? { path: f.path, content: overrideMap.get(f.path)! } : f,
      );
      for (const [pathKey, content] of overrideMap.entries()) {
        if (!existingPaths.has(pathKey)) {
          effectiveFiles.push({ path: pathKey, content });
        }
      }
    }

    if (
      (packageId === 'bedrock_addon' || packageId === 'bedrock_homescreen') &&
      customHomescreen?.uiButtonExtras &&
      customHomescreen.uiButtonExtras.length > 0
    ) {
      mergedHomescreen = {
        ...mergedHomescreen,
        extraFiles: [...(mergedHomescreen.extraFiles ?? []), ...customHomescreen.uiButtonExtras],
      };
    }
  }

  // Merge curated Cubeir glow/water/glass/mirror PBR assets first so btv-r's manifest/water/atmo always stay authoritative
  if (packageId === 'bedrock_addon' || packageId === 'bedrock') {
    const rpPrefix = packageId === 'bedrock_addon' ? 'btv-r/' : '';
    await mergeZipEntries(zip, curatedArchives?.cubeirGlowPbrZip, rpPrefix);
  }

  // Include all 7 combined Sourcess addon folders inside .mcaddon
  if (packageId === 'bedrock_addon') {
    await mergeZipEntries(zip, curatedArchives?.repoCombinedAddonsZip, '');
  }

  for (const file of effectiveFiles) {
    zip.file(file.path, file.content);
  }

  if (
    packageId === 'bedrock_addon' ||
    packageId === 'bedrock_homescreen' ||
    packageId === 'bedrock'
  ) {
    const binaries = generateBedrockBinaryAssets(packageId, mergedHomescreen);
    for (const asset of binaries) {
      zip.file(asset.path, asset.data);
    }
  }

  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

export async function createMasterBundleBlob(
  minecraftVersion: string,
  preset: PresetId,
  settings: BtvSettingsState,
  promptText: string,
  customHomescreen?: CustomHomescreenMedia,
): Promise<Blob> {
  const packages = buildAllPackages(minecraftVersion, preset, settings);
  const master = new JSZip();

  master.file('Better_Than_Vanilla_AI_Studio_Prompt.txt', promptText);

  for (const pkg of Object.values(packages)) {
    const innerBlob = await createPackageBlob(pkg.files, pkg.id, customHomescreen);
    master.file(pkg.filename, innerBlob);
  }

  return master.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
