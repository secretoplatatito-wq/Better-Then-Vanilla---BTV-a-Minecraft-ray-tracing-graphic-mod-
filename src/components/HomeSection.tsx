import React from 'react';
import { ArrowRight, Download, Film, Layers, Sparkles } from 'lucide-react';
import { BTV_MOD_ICON_ASSET, resolvePublicAssetUrl } from '../lib/assetUrl';
import { GithubRepoSummary } from '../lib/githubApi';

interface HomeSectionProps {
  onNavigate: (tab: 'studio' | 'packs' | 'downloads' | 'gallery' | 'docs') => void;
  onDownloadAddon: () => void;
  bundling: boolean;
  githubRepo: GithubRepoSummary | null;
}

export const HomeSection: React.FC<HomeSectionProps> = ({
  onNavigate,
  onDownloadAddon,
  bundling,
  githubRepo,
}) => {
  const jackScreenshot = resolvePublicAssetUrl(
    'assets/aistudio/Screenshot_20261210_151452_com_openai_chatgpt_MainActivity_ecc0285c.jpg',
  );
  const crimsonEyes = resolvePublicAssetUrl('assets/btv_homescreen/btv_static_bg.png');

  return (
    <div className="space-y-10 btv-reveal">
      {/* Mozuku-inspired M3 Expressive Scalloped Hero */}
      <section className="relative overflow-hidden rounded-[2rem] border border-[#A78BFA]/20 bg-[#0F0D15] p-6 sm:p-10 lg:p-12">
        {/* Ambient radial OLED depth wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#A78BFA]/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-[#60A5FA]/10 blur-3xl"
        />

        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="font-mono text-xs tracking-wide text-[#D08BFF]">
              Minecraft Bedrock 1.26.66 · Android Vibrant Visuals &amp; Software PBR
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white [text-wrap:balance] sm:text-5xl">
              Better Than Vanilla
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Vanilla Minecraft textures preserved with calibrated <span className="font-semibold text-white">902 3D normal maps</span>, directional cave &amp; Jack O&apos;Lantern lighting, four biome-linked golden-angle water profiles, and an in-browser <span className="font-semibold text-white">Animated Background Studio</span> for custom menu screens.
            </p>

            <div className="font-mono text-xs text-slate-400 tabular-nums">
              1,315 Block PBR Sets · 89 Client Biomes · 7 Performance Subpacks · Open Creator Studio
              {githubRepo ? ` · ${githubRepo.stars} GitHub Stars` : ''}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onDownloadAddon}
                disabled={bundling}
                className="min-h-[46px] rounded-2xl bg-[#A78BFA] px-5 py-2.5 text-sm font-semibold text-[#050508] transition-colors hover:bg-[#D08BFF] disabled:opacity-60"
              >
                <span className="inline-flex items-center gap-2">
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {bundling ? 'Packaging .mcaddon...' : 'Download Bedrock .mcaddon'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="min-h-[46px] rounded-2xl border border-[#A78BFA]/30 bg-[#161322] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#A78BFA]"
              >
                <span className="inline-flex items-center gap-2">
                  <Film className="h-4 w-4 text-[#D08BFF]" aria-hidden="true" />
                  Open Background Studio
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('packs')}
                className="min-h-[46px] rounded-2xl px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:text-white"
              >
                <span className="inline-flex items-center gap-1.5">
                  Configure Packs
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            </div>
          </div>

          {/* Right Scalloped M3 Icon Orbit + Kinetic Spectrum Bars */}
          <div className="flex flex-col items-center justify-center gap-6 lg:col-span-4">
            <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
              <svg
                viewBox="0 0 200 200"
                className="btv-orbit-spin absolute inset-0 h-full w-full text-[#A78BFA]/35"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  d="M100,4 C113,4 119,16 131,19 C143,22 156,14 166,24 C176,34 168,47 171,59 C174,71 196,77 196,100 C196,123 174,129 171,141 C168,153 176,166 166,176 C156,186 143,178 131,181 C119,184 113,196 100,196 C87,196 81,184 69,181 C57,178 44,186 34,176 C24,166 32,153 29,141 C26,129 4,123 4,100 C4,77 26,71 29,59 C32,47 24,34 34,24 C44,14 57,22 69,19 C81,16 87,4 100,4 Z"
                />
              </svg>
              <div className="relative h-28 w-28 overflow-hidden rounded-[1.5rem] border-2 border-[#D08BFF]/50 bg-[#050508] shadow-2xl sm:h-32 sm:w-32">
                <img
                  src={BTV_MOD_ICON_ASSET}
                  alt="Official Better Than Vanilla icon"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Mozuku-style kinetic accent equalizer */}
            <div className="flex h-8 items-end gap-2" aria-hidden="true">
              {[0.55, 0.9, 0.72, 1, 0.65, 0.85, 0.5].map((scale, idx) => (
                <span
                  key={idx}
                  className="btv-kinetic-bar w-2 rounded-full bg-gradient-to-t from-[#60A5FA] to-[#D08BFF]"
                  style={{
                    height: `${Math.round(scale * 28)}px`,
                    animationDelay: `${idx * 0.18}s`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Wavy M3 Expressive Divider */}
      <svg
        viewBox="0 0 1200 40"
        preserveAspectRatio="none"
        className="h-6 w-full text-[#A78BFA]/20"
        aria-hidden="true"
      >
        <path
          d="M0,20 Q75,4 150,20 T300,20 T450,20 T600,20 T750,20 T900,20 T1050,20 T1200,20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        />
      </svg>

      {/* Primary Pillars Grid */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="btv-card flex flex-col justify-between p-6">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#A78BFA]/15 text-[#D08BFF]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-white">
              Vibrant Visuals PBR &amp; Directional Lighting
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Combines 902 DirectX <span className="font-mono text-slate-100">Y-</span> normal maps, dark cave ambient (<span className="font-mono text-slate-100">[24, 28, 38]</span>), carved-face <span className="font-mono text-slate-100">static_light</span> Jack O&apos;Lanterns, and 4 biome water profiles without overwriting vanilla block colors.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D08BFF] hover:text-white"
          >
            View Real Screenshots &amp; Comparisons
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="btv-card flex flex-col justify-between p-6">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#60A5FA]/15 text-[#60A5FA]">
              <Film className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-white">
              4K / 120 FPS Background Studio
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Extract MP4 wallpapers in-browser up to 4K UHD &amp; 120 FPS via Web Worker, automatically split across GPU-safe atlases, inspect custom PNG sheets, and pack straight into <span className="font-mono text-slate-100">btv-homescreen.mcpack</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#60A5FA] hover:text-white"
          >
            Launch Animated Studio
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="btv-card flex flex-col justify-between p-6">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#22D3EE]/15 text-[#22D3EE]">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-white">
              Unified Multi-Pack Addon &amp; Docs
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Bundles <span className="font-mono text-slate-100">btv-b</span> (<span className="font-mono text-slate-100">!btv</span> menu &amp; craftable Switcher), <span className="font-mono text-slate-100">btv-r</span>, global <span className="font-mono text-slate-100">btv-homescreen</span>, and 5 PBR-patched repo addons cleanly verified for Android 1.26.66.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('docs')}
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE] hover:text-white"
          >
            Read Install &amp; Compatibility Guide
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Authentic Visual Preview Strip */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="btv-card overflow-hidden">
          <div className="aspect-video w-full overflow-hidden bg-[#050508]">
            <img
              src={jackScreenshot}
              alt="Android Minecraft Bedrock screenshot showing Jack O'Lantern casting warm forward directional light onto wood planks while rear remains dark"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="p-5">
            <div className="font-mono text-xs text-[#D08BFF]">Real Android Capture · Carved-Face Lighting</div>
            <h3 className="mt-1 font-display text-base font-bold text-white">
              Jack O&apos;Lantern Forward-Face Illumination
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Engineered using <span className="font-mono text-slate-100">static_light</span> + unlit side/back <span className="font-mono text-slate-100">E=0</span> overrides and forward-emissive beam particles so backfaces stay naturally shaded.
            </p>
          </div>
        </div>

        <div className="btv-card overflow-hidden">
          <div className="aspect-video w-full overflow-hidden bg-[#050508]">
            <img
              src={crimsonEyes}
              alt="Default BTV Crimson Eye Homescreen background artwork"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="p-5">
            <div className="font-mono text-xs text-[#60A5FA]">btv-homescreen Global Resource · 3 Subpack Modes</div>
            <h3 className="mt-1 font-display text-base font-bold text-white">
              Custom Menu Wallpaper, 80-Frame MP4 Loop &amp; Panorama
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Scoped strictly to the Minecraft start menu with <span className="font-mono text-slate-100">&quot;capabilities&quot;: [&quot;pbr&quot;]</span> so Vibrant Visuals never greys out in Video Settings.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
