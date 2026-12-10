import React from 'react';
import { BookOpen, ChevronDown, Settings, Terminal, Wrench } from 'lucide-react';
import { resolvePublicAssetUrl } from '../lib/assetUrl';
import { FeasibilityView } from './FeasibilityView';

const FAQ_ITEMS = [
  {
    q: 'Why are "Vibrant Visuals" and "Ray Traced" greyed out in Android Video Settings?',
    a: 'On Android Bedrock, "Ray Traced" is desktop Windows DXR only and stays greyed out on phones. "Vibrant Visuals" unlocks only when altered from the Main Menu Video Settings (or when "In-game graphics mode switching" is turned ON) AND every active Global Resource pack declares "capabilities": ["pbr"]. Always remove older non-PBR resource packs from Global Resources.',
  },
  {
    q: 'How should I order Global Resource packs on Android Bedrock 1.26.66?',
    a: 'Place btv-homescreen above btv-r inside Settings -> Global Resources -> Active, then pick your preferred btv-r subpack (Performance, Balanced, High Quality, Ultra, Max, or WARNING) via the gear icon. Enable both btv-r and btv-b on your world.',
  },
  {
    q: 'How do I unlock the in-game BTV graphics menu if nothing happens on join?',
    a: 'Craft the BTV RTX Switcher item on any Crafting Table using 1 Torch + 1 Dirt + 1 Glass, hold it and interact (long-press on touch), OR type !btv directly in chat.',
  },
  {
    q: 'Can Bedrock Edition run custom 120 FPS or single-sheet 4K sprite animations natively?',
    a: 'No. Bedrock JSON UI aseprite_flip_book animations tick around 20–60 Hz and mobile GLES GPUs cap single texture dimensions around 4096×4096 px. The BTV Background Studio exports full 4K/120 FPS multi-atlas bundles and splits or pairs mobile-safe 512p atlases cleanly for btv-homescreen.',
  },
  {
    q: 'Why doesn’t Android use VulkanCore or PrizmaRTX files?',
    a: 'A Bedrock resource pack cannot switch the native C++ RenderDragon backend from OpenGL ES / ANGLE to Vulkan, and PrizmaRTX ships unlicensed stylized textures. BTV preserves Mojang vanilla block art and builds legal 3D bevel relief via 902 generated 32×32 DirectX Y- _normal.tga maps plus official Mojang shadow/fog/water performance controls.',
  },
];

export const DocumentationSection: React.FC = () => {
  const videoSettingsScreenshot = resolvePublicAssetUrl(
    'assets/aistudio/Screenshot_20261207_202159_com_mojang_minecraftpe_MainActivity_c2ba3f0a.jpg',
  );

  return (
    <div className="space-y-8 btv-reveal">
      {/* Quickstart Installation & Configuration */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="btv-card p-6 lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs text-[#22D3EE]">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Android Bedrock 1.26.66 Setup Guide
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            Installation, Stack Order &amp; <span className="font-mono text-[#D08BFF]">!btv</span> Controls
          </h2>

          <ol className="space-y-3 text-sm leading-relaxed text-slate-300">
            <li>
              <strong className="text-white">1. Import the Package:</strong> Open <span className="font-mono text-slate-100">Better_Than_Vanilla_Bedrock_1_26_66.mcaddon</span> with Minecraft Bedrock (or Android File Manager → Open with Minecraft).
            </li>
            <li>
              <strong className="text-white">2. Configure Global Resources:</strong> Go to <span className="font-mono text-slate-100">Settings → Global Resources</span>. Activate <span className="font-mono text-[#D08BFF]">btv-homescreen</span> above <span className="font-mono text-[#60A5FA]">btv-r</span>, then tap the gear icon on <span className="font-mono text-slate-100">btv-homescreen</span> to choose Animated, Static PNG, or Panorama mode.
            </li>
            <li>
              <strong className="text-white">3. Enable Vibrant Visuals:</strong> Before opening your world, open <span className="font-mono text-slate-100">Settings → Video → Graphics Mode</span> and select <strong className="text-white">Vibrant Visuals</strong> (optionally toggle <em>In-game graphics mode switching</em> ON).
            </li>
            <li>
              <strong className="text-white">4. Activate World Packs &amp; Craft Switcher:</strong> Enable both <span className="font-mono text-slate-100">btv-r</span> and <span className="font-mono text-slate-100">btv-b</span> in your world settings. In-world, craft <span className="font-mono text-slate-100">1 Torch + 1 Dirt + 1 Glass</span> for the BTV RTX Switcher or type <span className="font-mono text-[#22D3EE]">!btv</span> in chat.
            </li>
          </ol>

          <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 text-xs sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#050508] p-3.5">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <Settings className="h-3.5 w-3.5 text-[#A78BFA]" />
                7 Hardware Subpacks
              </div>
              <p className="mt-1 text-slate-400">
                <span className="font-mono text-slate-200">potato · low · medium · high · ultra · max · warning</span>
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#050508] p-3.5">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <Terminal className="h-3.5 w-3.5 text-[#60A5FA]" />
                External Storage Menu Sync
              </div>
              <p className="mt-1 text-slate-400">
                Sync media from <span className="font-mono text-slate-200">/storage/emulated/0/btv folder/</span> via Termux.
              </p>
            </div>
          </div>
        </div>

        {/* Real Android Video Settings Troubleshooting Screenshot */}
        <div className="btv-card overflow-hidden lg:col-span-5">
          <div className="border-b border-[#A78BFA]/15 px-5 py-3 text-xs font-semibold text-white">
            Troubleshooting Greyed-Out Vibrant Visuals (Android Capture)
          </div>
          <div className="bg-[#050508]">
            <img
              src={videoSettingsScreenshot}
              alt="Android Minecraft Bedrock Video Settings screen showing In-game graphics mode switching toggle and Vibrant Visuals"
              className="w-full object-contain"
            />
          </div>
          <div className="p-4 text-xs leading-relaxed text-slate-300">
            <div className="flex items-center gap-1.5 font-semibold text-amber-300">
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              Why Vibrant Visuals Can Appear Locked
            </div>
            <p className="mt-1">
              If changed while inside an active world with <em>In-game graphics mode switching</em> turned OFF, Bedrock locks the dropdown. Exit to the Main Menu first, toggle switching ON, and ensure zero non-PBR texture packs sit above <span className="font-mono text-slate-100">btv-r</span>.
            </p>
          </div>
        </div>
      </div>

      {/* Collapsible FAQ */}
      <section className="btv-card p-6 space-y-3">
        <h3 className="font-display text-lg font-bold text-white">
          Frequently Asked Questions &amp; Troubleshooting
        </h3>
        <div className="divide-y divide-white/10">
          {FAQ_ITEMS.map((item) => (
            <details key={item.q} className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-100 hover:text-[#D08BFF]">
                <span>{item.q}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Complete Feasibility & 13-Pack Audit Matrix */}
      <FeasibilityView />
    </div>
  );
};
