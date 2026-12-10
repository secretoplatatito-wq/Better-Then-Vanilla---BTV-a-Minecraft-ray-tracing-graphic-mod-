import React from 'react';
import { ExternalLink, GitBranch, HeartHandshake, Shield } from 'lucide-react';
import { BTV_GITHUB_URL } from '../lib/githubApi';

const ATTRIBUTIONS = [
  {
    name: 'Cubeir / Vanilla-RTX 1.26.310',
    role: 'Used & Audited (VANILLA_RTX_LICENSE.txt)',
    notes:
      'Permissive base PBR height/MERS mappings, glowing ores, glass, candles, amethyst, and weather textures adapted cleanly with 32×32 DirectX Y- normals.',
    url: 'https://github.com/Cubeir/Vanilla-RTX',
  },
  {
    name: 'Definitive Vibrant Visuals & Enhanced VV',
    role: 'Schema & Grading Adapted',
    notes:
      'Adapted per-subpack roughness calibration (246–224), 14-stop orbital sunlight curves, dark deep_dark sculk grading, and 1.21.80 shadow texel_size scaling.',
    url: 'https://github.com/secretoplatatito-wq/Sources-new',
  },
  {
    name: 'Water Normals V2',
    role: 'Water & Fog Concepts Adapted',
    notes:
      'Adapted volumetric underwater density (0.08–0.24) and Reinhard/ACES subpack tone mapping onto BTV’s 4 golden-angle water profiles.',
    url: 'https://github.com/secretoplatatito-wq/Sources-new',
  },
  {
    name: 'BetterRTX & bedrock.graphics',
    role: 'Windows DXR Companion Reference',
    notes:
      'Referenced cleanly in Windows PC documentation for players combining hardware DXR on Windows 10/11 NVIDIA/AMD RTX GPUs with Vanilla-RTX.',
    url: 'https://github.com/BetterRTX/BetterRTX-Installer',
  },
  {
    name: 'Mojang bedrock-samples & creator docs',
    role: 'Official Schema Verification',
    notes:
      'All format versions (1.21.40 pbr, 1.21.80 shadows, 1.21.120 local_lighting, 1.26.0 water, @minecraft/server 2.0.0) validated against Mojang specs.',
    url: 'https://github.com/mojang/bedrock-samples',
  },
  {
    name: 'UI & Visual Design References',
    role: 'Presentation Inspiration',
    notes:
      'Web interface inspired by Mozuku’s Material 3 Expressive OLED dark surfaces; README layout inspired by Orion Store’s clear visual hierarchy.',
    url: 'https://secretoplatatito-wq.github.io/Mozuku/',
  },
];

export const AboutSection: React.FC = () => {
  return (
    <div className="space-y-8 btv-reveal">
      <section className="btv-card p-6 sm:p-8">
        <div className="font-mono text-xs text-[#D08BFF]">About Better Than Vanilla</div>
        <h2 className="mt-2 font-display text-2xl font-bold text-white [text-wrap:balance] sm:text-3xl">
          Built to Elevate Android Bedrock Graphics Honestly Without Breaking Vanilla Art
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">
          Many mobile &ldquo;RTX&rdquo; packs either replace all block textures with mismatched art, break Vibrant Visuals compatibility by tagging packs for desktop DXR, or make impossible claims about native Vulkan switching. Better Than Vanilla keeps vanilla Minecraft recognizable while pushing official PBR normals, local lighting, biome water, and start-screen customization as far as Android Bedrock 1.26.66 actually allows.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={BTV_GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#A78BFA] px-4 py-2 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF]"
          >
            <GitBranch className="h-4 w-4" aria-hidden="true" />
            GitHub Repository
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {ATTRIBUTIONS.map((item) => (
          <div key={item.name} className="btv-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-[#60A5FA]">{item.role}</span>
                <HeartHandshake className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
              </div>
              <h3 className="mt-2 font-display text-base font-bold text-white">{item.name}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{item.notes}</p>
            </div>
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#D08BFF] hover:text-white"
            >
              Visit Reference
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        ))}
      </section>

      <section className="btv-card p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Shield className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
          Strict Exclusion &amp; Attribution Policy
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          Zero binaries or textures are copied from unlicensed or All-Rights-Reserved third-party packs (<span className="font-mono text-slate-100">VulkanCore_P</span>, <span className="font-mono text-slate-100">PrizmaRTX</span>, or <span className="font-mono text-slate-100">Voyager 2.0.8</span>). Permissive third-party materials such as Cubeir Vanilla-RTX remain credited inside pack manifests and <span className="font-mono text-slate-100">btv-r/SOURCE_AUDIT_SOURCES_NEW.md</span>.
        </p>
      </section>
    </div>
  );
};
