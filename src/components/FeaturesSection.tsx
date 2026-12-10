import React from 'react';
import { Cpu, Droplets, Flame, Layers, ShieldCheck, Sun } from 'lucide-react';

interface FeatureEntry {
  icon: React.ReactNode;
  tag: string;
  title: string;
  detail: string;
  specs: string;
}

const CORE_FEATURES: FeatureEntry[] = [
  {
    icon: <Layers className="h-5 w-5 text-[#D08BFF]" aria-hidden="true" />,
    tag: 'Vanilla-Faithful PBR',
    title: '902 3D Normal Relief Maps Without Replacing Block Art',
    detail:
      'Preserves Mojang’s default block albedo textures while generating 32×32 DirectX (Y-) tangent-space _normal.tga bevel relief and _mers.tga calibration for 1,315 block textures and 59 item/particle PBR sets.',
    specs: 'Vanilla-RTX 1.26.310 PBR · concrete_* glow excluded · E=0 rear pumpkin/furnace sides',
  },
  {
    icon: <Sun className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />,
    tag: 'Orbital & Cave Lighting',
    title: '14-Stop Atmospheric Scattering & True Dark Caves',
    detail:
      'Calibrates warm dawn/sunset Rayleigh curves, soft 512–4096 texel shadows, neutral dark cave ambient [24, 28, 38], and sculk-tinted deep_dark grading [18, 22, 32] with per-subpack ACES/Reinhard tone mapping.',
    specs: 'lighting/global.json · atmospherics/atmosphere.json · shadows/global.json',
  },
  {
    icon: <Droplets className="h-5 w-5 text-[#22D3EE]" aria-hidden="true" />,
    tag: 'Volumetric Biome Water',
    title: '4 Distinct Water Profiles & Underwater Fog Dispersion',
    detail:
      'Tunes 1.26.0 format water configurations (default, calm rivers, deep_ocean, swamp_water) using 137.508° golden-angle wave octaves, clear depth absorption, caustics, and biome-matched underwater volumetric haze.',
    specs: '89 client_biome files · water.json / calm.json / deep_ocean.json / swamp_water.json',
  },
  {
    icon: <Flame className="h-5 w-5 text-[#D08BFF]" aria-hidden="true" />,
    tag: 'Local Point & Static Lights',
    title: '113+ Emissive Blocks & Forward Jack O’Lantern Glow',
    detail:
      'Maps torches, sea lanterns, candles, amethyst buds, and light_blocks to valid 1.21.120 local_lighting rules, while lit_pumpkin and furnaces use static_light plus forward warm beam particles.',
    specs: 'local_lighting/local_lighting.json · btv:jack_o_lantern_beam particle',
  },
  {
    icon: <Cpu className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />,
    tag: 'In-Game Switcher & Script API',
    title: 'Craftable BTV RTX Switcher & Mobile Auto-Optimizer',
    detail:
      'Craft with 1 Torch + 1 Dirt + 1 Glass (or type !btv in chat) to switch 7 presets from Potato to WARNING Overdrive (1200% target / 2x sliders), inspect live TPS & Android audit, or auto-throttle heat.',
    specs: '@minecraft/server & server-ui 2.0.0 · 7 mcfunction presets',
  },
  {
    icon: <ShieldCheck className="h-5 w-5 text-[#22D3EE]" aria-hidden="true" />,
    tag: 'Clean Licensing & Android Scope',
    title: 'PBR Capability Safeguards & Transparent Source Audit',
    detail:
      'All bundled packs declare "capabilities": ["pbr"] so Android Vibrant Visuals never greys out. Excludes incompatible VulkanCore_P/PrizmaRTX binaries cleanly and ships full attribution in SOURCE_AUDIT_SOURCES_NEW.md.',
    specs: 'No fake DXR/Vulkan claims · Valid Mojang JSON schemas · >= 5 MB .mcaddon',
  },
];

export const FeaturesSection: React.FC = () => {
  return (
    <div className="space-y-8 btv-reveal">
      <div className="btv-card p-6 sm:p-8">
        <div className="font-mono text-xs text-[#D08BFF]">Technical Architecture · Bedrock 1.26.66</div>
        <h2 className="mt-2 font-display text-2xl font-bold text-white [text-wrap:balance] sm:text-3xl">
          Engineered Graphics Enhancements Inside Official Mojang Limits
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
          Every feature in Better Than Vanilla maps directly to supported Bedrock Vibrant Visuals schemas, verified PBR assets, and client-side tooling—with zero placeholder sliders or exaggerated PC-only promises.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {CORE_FEATURES.map((item) => (
          <article key={item.title} className="btv-card flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#161322] border border-[#A78BFA]/20">
                  {item.icon}
                </div>
                <span className="font-mono text-xs text-[#A78BFA]">{item.tag}</span>
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.detail}</p>
            </div>
            <div className="mt-4 border-t border-white/10 pt-3 font-mono text-xs text-slate-400">
              {item.specs}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
