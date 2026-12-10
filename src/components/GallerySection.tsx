import React, { useState } from 'react';
import { CloudRain, Columns2, Power, Sun } from 'lucide-react';
import { BtvSettingsState } from '../lib/btvConfig';
import { resolvePublicAssetUrl } from '../lib/assetUrl';
import { AtmospherePreviewCanvas, TimeOfDay } from './AtmospherePreviewCanvas';

interface GallerySectionProps {
  settings: BtvSettingsState;
  onUpdateSetting: (id: string, value: boolean | number | string) => void;
}

export const GallerySection: React.FC<GallerySectionProps> = ({
  settings,
  onUpdateSetting,
}) => {
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('sunset');
  const [isRaining, setIsRaining] = useState(false);
  const [splitCompare, setSplitCompare] = useState(true);
  const [splitPercent, setSplitPercent] = useState(46);

  const jackShot = resolvePublicAssetUrl(
    'assets/aistudio/Screenshot_20261210_151452_com_openai_chatgpt_MainActivity_ecc0285c.jpg',
  );
  const videoShot = resolvePublicAssetUrl(
    'assets/aistudio/Screenshot_20261207_202159_com_mojang_minecraftpe_MainActivity_c2ba3f0a.jpg',
  );
  const staticBg = resolvePublicAssetUrl('assets/btv_homescreen/btv_static_bg.png');
  const titleBanner = resolvePublicAssetUrl('assets/btv_homescreen/title.png');

  return (
    <div className="space-y-8 btv-reveal">
      {/* Real Repository Media Gallery */}
      <section className="btv-card p-6 space-y-5">
        <div>
          <div className="font-mono text-xs text-[#D08BFF]">Authentic Assets &amp; Android Captures</div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            Visual Showcase &amp; Before/After Comparison
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Real Android Minecraft captures and menu assets included in the repository—clearly separated from the live interactive shader comparison canvas below.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <figure className="overflow-hidden rounded-2xl border border-[#A78BFA]/20 bg-[#050508]">
            <img
              src={jackShot}
              alt="Jack O'Lantern carved face casting forward warm illumination on wooden planks in Android Bedrock"
              className="aspect-video w-full object-cover"
            />
            <figcaption className="p-4 text-xs text-slate-300">
              <strong className="block text-sm text-white">Directional Jack O&apos;Lantern Lighting (Real Capture)</strong>
              <span className="mt-1 block">
                Forward-face warm glow calibrated with <span className="font-mono text-slate-100">static_light</span> + unlit side/back <span className="font-mono text-slate-100">E=0</span> PBR maps.
              </span>
            </figcaption>
          </figure>

          <figure className="overflow-hidden rounded-2xl border border-[#A78BFA]/20 bg-[#050508]">
            <img
              src={videoShot}
              alt="Android Minecraft PE Video Settings showing Vibrant Visuals and graphics mode switching toggle"
              className="aspect-video w-full object-cover"
            />
            <figcaption className="p-4 text-xs text-slate-300">
              <strong className="block text-sm text-white">Android Video Settings Integration (Real Capture)</strong>
              <span className="mt-1 block">
                Native <span className="font-mono text-slate-100">Vibrant Visuals</span> unlock workflow with <span className="font-mono text-slate-100">In-game graphics mode switching</span>.
              </span>
            </figcaption>
          </figure>

          <figure className="overflow-hidden rounded-2xl border border-[#A78BFA]/20 bg-[#050508]">
            <img
              src={staticBg}
              alt="BTV Crimson Eye 1280x720 RGBA menu wallpaper"
              className="aspect-video w-full object-cover"
            />
            <figcaption className="p-4 text-xs text-slate-300">
              <strong className="block text-sm text-white">btv_static_bg.png (1280×720 Menu Asset)</strong>
              <span className="mt-1 block">
                Included inside <span className="font-mono text-slate-100">subpacks/png/textures/ui/</span> for crisp single-image menu backgrounds.
              </span>
            </figcaption>
          </figure>

          <figure className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#A78BFA]/20 bg-[#050508] p-6">
            <div className="flex flex-1 items-center justify-center rounded-xl bg-[#0F0D15] p-6">
              <img
                src={titleBanner}
                alt="BETTER THEN VANILLA Creeper-styled pixel logo banner"
                className="max-h-24 w-auto object-contain"
              />
            </div>
            <figcaption className="mt-4 text-xs text-slate-300">
              <strong className="block text-sm text-white">BETTER THEN VANILLA Title Graphic (Menu Asset)</strong>
              <span className="mt-1 block">
                Anchored to <span className="font-mono text-slate-100">start.title_panel_content</span> exclusively on the main menu screen.
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Interactive Vanilla vs BTV Shader Comparison Simulator */}
      <section className="btv-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-xs text-[#60A5FA]">Interactive Atmosphere Simulation · Live Parameter Preview</div>
            <h3 className="mt-1 font-display text-lg font-bold text-white">
              Vanilla Textures vs Better Than Vanilla Lighting &amp; Water Comparison
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['dawn', 'noon', 'sunset', 'night'] as TimeOfDay[]).map((tod) => (
              <button
                key={tod}
                type="button"
                onClick={() => setTimeOfDay(tod)}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                  timeOfDay === tod
                    ? 'bg-[#A78BFA] text-[#050508]'
                    : 'bg-[#050508] text-slate-300 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  {tod}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsRaining((prev) => !prev)}
              aria-pressed={isRaining}
              className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isRaining
                  ? 'bg-[#60A5FA]/20 text-sky-300 ring-1 ring-[#60A5FA]/40'
                  : 'bg-[#050508] text-slate-300 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <CloudRain className="h-3.5 w-3.5" aria-hidden="true" />
                Rain
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSplitCompare((prev) => !prev)}
              aria-pressed={splitCompare}
              className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                splitCompare
                  ? 'border-[#A78BFA]/50 bg-[#A78BFA]/15 text-white'
                  : 'border-white/10 bg-[#050508] text-slate-300'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                Compare
              </span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSetting('shadersEnabled', !settings.shadersEnabled)}
              aria-pressed={Boolean(settings.shadersEnabled)}
              className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                settings.shadersEnabled
                  ? 'bg-[#A78BFA] text-[#050508]'
                  : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                {settings.shadersEnabled ? 'BTV ON' : 'Bypass'}
              </span>
            </button>
          </div>
        </div>

        <AtmospherePreviewCanvas
          settings={settings}
          timeOfDay={timeOfDay}
          isRaining={isRaining}
          splitCompare={splitCompare}
          splitPercent={splitPercent}
          onSplitChange={setSplitPercent}
        />
      </section>
    </div>
  );
};
