import React from 'react';

interface FeasibilityRow {
  feature: string;
  platform: string;
  status: 'Works' | 'Partial / Bridge' | 'PC Only' | 'Impossible';
  explanation: string;
}

const FEASIBILITY_ROWS: FeasibilityRow[] = [
  {
    feature: 'Voyager-style Volumetric Fog, 3D Clouds, God Rays & SSR on Phone',
    platform: 'Java Edition via ZalithLauncher2',
    status: 'Works',
    explanation:
      'ZalithLauncher2 runs real Java Edition + Fabric + Sodium + Iris using MobileGlues or LTW OpenGL translation. Track A builds both the Fabric mod and BTV_Atmosphere_Mobile.zip without touching block textures.',
  },
  {
    feature: 'Voyager Shader 2.0.8 Source Reuse',
    platform: 'Java Edition (Iris 1.7+)',
    status: 'Partial / Bridge',
    explanation:
      'Voyager 2.0.8 is licensed All Rights Reserved by symbiome67. To respect copyright, we ship our own MIT-licensed BTV_Atmosphere_Mobile.zip PLUS patch_voyager_mobile.py so you can patch your own downloaded copy locally.',
  },
  {
    feature: 'ReShade (crosire/reshade) Injection',
    platform: 'Android / Bedrock 1.26.66',
    status: 'PC Only',
    explanation:
      'ReShade only compiles for Windows (D3D9/10/11/12, WGL OpenGL, desktop Vulkan). Track B provides BTV_RTX_Look.ini and an installer script for Windows PC.',
  },
  {
    feature: 'Merserk/dlss5-visual-enhancer & NVIDIA DLSS',
    platform: 'Windows RTX GPU vs Phone',
    status: 'PC Only',
    explanation:
      'Merserk/dlss5-visual-enhancer (VE_CLI.exe) applies NVIDIA DLSS 5 neural pipelines to recorded videos/images on Windows RTX GPUs. On mobile, Track A uses BTV Upscaler (Render Scale + TAA + CAS sharpening).',
  },
  {
    feature: 'BetterRTX (BetterRTX-Installer / bedrock.graphics) + Vanilla-Faithful PBR',
    platform: 'Windows DXR vs Android Bedrock',
    status: 'Partial / Bridge',
    explanation:
      'BetterRTX replaces Windows RenderDragon DXR RTXStub binaries (PC RTX GPUs only). On Android, btv-r preserves vanilla art while supplying calibrated _mers.tga/_heightmap.tga maps (plus Cubeir Vanilla-RTX ores/glass/water), 1.21.120 static_light/point_light rules, and forward-face particle motes for carved Jack O Lanterns (no cone spotlight API exists in Bedrock).',
  },
  {
    feature: 'Minecraft 1.26.66 Atmosphere & 4 Biome-Linked Water Profiles',
    platform: 'Bedrock Edition 1.26.66 (Android)',
    status: 'Works',
    explanation:
      '1.26.66 is a 2026 Bedrock release. Track C generates Better_Than_Vanilla_Bedrock_1_26_66.mcaddon using "capabilities": ["pbr"], 902 DirectX (Y-) 32x32 3D block _normal.tga relief maps + 59 item/particle PBR sets, 4 water profiles (water, calm, deep_ocean, swamp_water with golden-angle 137.508° image-based waves + volumetric.density.water), dark cave lighting, soft shadows (texel_size 512–4096), per-subpack PBR/color grading, btv-b Android Compatibility Audit, and 5 PBR-patched Sourcess addons.',
  },
  {
    feature: 'Java & Bedrock Together (GeyserMC + Floodgate)',
    platform: 'Cross-Play Server',
    status: 'Partial / Bridge',
    explanation:
      'Geyser lets unmodified Bedrock 1.26.66 clients join a Java server and receive server-pushed BTV_Bedrock_Atmosphere.mcpack and weather/time sync, but a server cannot push .jar mods or Java GLSL shaders into Bedrock.',
  },
  {
    feature: 'Running .jar Mods or Custom GLSL Shaders Inside Vanilla Bedrock APK',
    platform: 'Bedrock RenderDragon (Android)',
    status: 'Impossible',
    explanation:
      'Bedrock RenderDragon is closed-source C++ without a JVM. Patched APKs or root material injectors frequently break after hotfixes, risk malware, and violate Microsoft Terms of Service.',
  },
];

interface SourceAuditRow {
  pack: string;
  disposition: 'Used' | 'Adapted' | 'Excluded';
  scope: string;
  rationale: string;
}

const SOURCE_AUDIT_ROWS: SourceAuditRow[] = [
  {
    pack: 'Vanilla-RTX-1.26.310.mcpack',
    disposition: 'Used',
    scope: '1,315 block + 59 item/particle PBR sets (902 upgraded to 32x32 3D _normal.tga maps, leaf SSS, water, ice, copper, 17 candles, amethyst, sculk, ores, glass, weather.tga)',
    rationale:
      'Permissive Cubeir Vanilla-RTX license (VANILLA_RTX_LICENSE.txt preserved). Concrete_* entries excluded to prevent neon block glow; pumpkin/furnace sides keep BTV E=0 overrides; capabilities kept strictly ["pbr"] (no desktop DXR).',
  },
  {
    pack: 'Bedrock-Essentials-1.8.4, backpacks-1.5, origin-animations-1.4.4, Star_FPS_Counter_V-1.20',
    disposition: 'Used',
    scope: 'Bundled under addons/ inside Better_Than_Vanilla_Bedrock_1_26_66.mcaddon',
    rationale:
      'Resource pack manifests patched with "capabilities": ["pbr"] so Vibrant Visuals remains unlocked across combined gameplay packs.',
  },
  {
    pack: 'Enhanced Vibrant Visuals v1.9.2.mcpack',
    disposition: 'Adapted',
    scope: '14-stop sunrise/sunset orbital curves, smooth 12-stop horizon blend, 112+ local_lighting.json entries',
    rationale:
      'Concepts ported cleanly into Mojang 1.21.80/1.21.120 schemas. Rejected emissive=10 global fallback (breaks cave darkness) and its 2 MB custom caustics strip.',
  },
  {
    pack: 'Definitive-Vibrant-Visuals-Default.mcpack',
    disposition: 'Adapted',
    scope: 'Per-subpack pbr/global.json (roughness 246..224), minecraft:light_block local lighting, deep_dark 8400K sculk grading + [18,22,32] ambient, pale_garden #5c6557 tint, 1.21.80 shadow texel_size tiering',
    rationale:
      'Re-implemented cleanly in BTV biome/subpack presets without copying external block textures, legacy point_lights/global.json, or broken external namespace IDs (resource_embedded:/Prizma:).',
  },
  {
    pack: 'Water Normals V2.mcpack',
    disposition: 'Adapted',
    scope: '4-profile 1.26.0 water balance, volumetric.density.water (0.08..0.24) across 89 biome fogs, reinhard_luminance -> ACES per-subpack color grading',
    rationale:
      'Shallow calm caustics, underwater volumetric sunray haze, and Performance reinhard_luminance tone-mapping adapted cleanly to BTV golden-angle 137.508° waves; excluded incompatible 108000-Lux sun scale.',
  },
  {
    pack: 'VulkanCore_P.mcpack (Lleafzx)',
    disposition: 'Excluded',
    scope: 'None copied (blocked by All Rights Reserved read.txt & non-Vulkan Android reality)',
    rationale:
      'Resource packs cannot switch Bedrock from GLES/ANGLE to Vulkan. VulkanCore_P omits "pbr", sets max_particles: 0 across 177 particles, overrides grass sides, and uses non-Mojang render_options. BTV uses valid Mojang shadow/wave/caustics/roughness tiers instead.',
  },
  {
    pack: 'PrizmaRTX 1.3.1.mcpack',
    disposition: 'Excluded',
    scope: 'Zero files copied (unlicensed stylized textures + "raytraced" DXR target); 3D normal-map technique reproduced cleanly',
    rationale:
      'Ships no open-source license, replaces vanilla block colors with stylized LRTX art, and ships Java assets/ clutter. BTV achieves Prizma-style 3D block lighting legally via 902 32x32 DirectX (Y-) _normal.tga maps generated from permissive Vanilla-RTX heightmaps.',
  },
  {
    pack: 'Damage Indicator v3.0, Slot Hotbar Button v1.3.1, Utility HUD V-1.5',
    disposition: 'Excluded',
    scope: 'Standalone UI/HUD/font overlays without "pbr" capability',
    rationale:
      'Damage Indicator requires an external BP; UI packs would conflict with vanilla HUD scaling and btv-homescreen.',
  },
];

export const FeasibilityView: React.FC = () => {
  const statusColor = (status: FeasibilityRow['status']) => {
    switch (status) {
      case 'Works':
        return 'text-emerald-400';
      case 'Partial / Bridge':
        return 'text-sky-400';
      case 'PC Only':
        return 'text-amber-400';
      case 'Impossible':
        return 'text-red-400';
    }
  };

  const dispositionColor = (disposition: SourceAuditRow['disposition']) => {
    switch (disposition) {
      case 'Used':
        return 'text-emerald-400';
      case 'Adapted':
        return 'text-sky-400';
      case 'Excluded':
        return 'text-rose-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* Honest Version & Architecture Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-white/10 bg-[#131B24] p-5">
          <div className="text-xs text-slate-400">Best Mobile Realism (Full Shaders)</div>
          <h3 className="mt-1 text-base font-semibold text-white">Java Edition via ZalithLauncher2</h3>
          <p className="mt-2 text-sm text-slate-300">
            Use <span className="font-mono text-slate-100">MobileGlues</span> (Snapdragon) or{' '}
            <span className="font-mono text-slate-100">LTW</span> (Mali) with Fabric, Sodium, Iris,
            and <span className="font-mono text-slate-100">BTV_Atmosphere_Mobile.zip</span>.
          </p>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#131B24] p-5">
          <div className="text-xs text-slate-400">Best Vanilla Bedrock 1.26.66</div>
          <h3 className="mt-1 text-base font-semibold text-white">Better Than Vanilla .mcaddon + Vibrant Visuals</h3>
          <p className="mt-2 break-words text-sm text-slate-300">
            Import <span className="break-all font-mono text-slate-100 sm:break-normal">Better_Than_Vanilla_Bedrock_1_26_66.mcaddon</span>{' '}
            for the in-game <span className="font-mono text-slate-100">!btv</span> settings UI, dynamic dawn/rain fogs, and Vibrant Visuals lighting on Android OS 9+ (GLES 3.1+).
          </p>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#131B24] p-5">
          <div className="text-xs text-slate-400">Best Windows PC Quality</div>
          <h3 className="mt-1 text-base font-semibold text-white">Max Preset + ReShade + DLSS 5 Video</h3>
          <p className="mt-2 text-sm text-slate-300">
            Run the Max preset at 125–150% render scale, layer{' '}
            <span className="font-mono text-slate-100">BTV_RTX_Look.ini</span>, and post-process captures via{' '}
            <span className="font-mono text-slate-100">VE_CLI.exe</span> on RTX GPUs.
          </p>
        </div>
      </div>

      {/* Feasibility Matrix */}
      <div className="rounded-lg border border-white/10 bg-[#131B24] p-5">
        <h2 className="text-base font-semibold text-white">
          Engineering Feasibility Matrix (Honest Technical Audit)
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Every claim verified against Minecraft 1.26.66 Bedrock, Java 26.3 Fabric/Iris, ZalithLauncher2, crosire/reshade, Voyager 2.0.8 ARR, and Merserk/dlss5-visual-enhancer.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Requested Capability</th>
                <th className="py-2.5 pr-4 font-medium">Platform</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 font-medium">Technical Reality</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {FEASIBILITY_ROWS.map((row) => (
                <tr key={row.feature} className="align-top">
                  <td className="py-3 pr-4 font-medium text-slate-100">{row.feature}</td>
                  <td className="py-3 pr-4 text-xs text-slate-300">{row.platform}</td>
                  <td className={`py-3 pr-4 text-xs font-semibold whitespace-nowrap ${statusColor(row.status)}`}>
                    {row.status}
                  </td>
                  <td className="py-3 text-xs leading-relaxed text-slate-300">{row.explanation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sources-new 13-Pack Audit */}
      <div className="rounded-lg border border-white/10 bg-[#131B24] p-5">
        <h2 className="text-base font-semibold text-white">
          Sources-new Reference Library Audit (All 13 Packs)
        </h2>
        <p className="mt-1 break-words text-xs text-slate-400">
          Line-by-line inspection of <span className="font-mono text-slate-200">secretoplatatito-wq/Sources-new</span> documenting every used, adapted, and excluded pack inside <span className="font-mono text-slate-200">btv-r/SOURCE_AUDIT_SOURCES_NEW.md</span>.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Source Pack</th>
                <th className="py-2.5 pr-4 font-medium">Disposition</th>
                <th className="py-2.5 pr-4 font-medium">Files / Config Scope</th>
                <th className="py-2.5 font-medium">Technical &amp; License Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {SOURCE_AUDIT_ROWS.map((row) => (
                <tr key={row.pack} className="align-top">
                  <td className="py-3 pr-4 font-mono text-xs font-medium text-slate-100">{row.pack}</td>
                  <td className={`py-3 pr-4 text-xs font-semibold whitespace-nowrap ${dispositionColor(row.disposition)}`}>
                    {row.disposition}
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-300">{row.scope}</td>
                  <td className="py-3 text-xs leading-relaxed text-slate-300">{row.rationale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
