<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/btv-hero-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/btv-hero-light.svg" />
  <img alt="Better Than Vanilla Hero Banner" src="docs/assets/btv-hero-dark.svg" width="100%" />
</picture>

<br /><br />

<img src="src/assets/images/btv_mod_icon_1796644832006.jpg" alt="Better Than Vanilla Official Logo" width="112" />

<h1>Better Than Vanilla (BTV)</h1>

<p><strong>Vanilla-faithful Software PBR, directional lighting, 4-biome volumetric water, and a 4K Animated Menu Studio for Minecraft Bedrock 1.26.66.</strong></p>

<p>
  <a href="https://github.com/secretoplatatito-wq/Better-Then-Vanilla---BTV-a-Minecraft-ray-tracing-graphic-mod-/stargazers">
    <img src="https://img.shields.io/github/stars/secretoplatatito-wq/Better-Then-Vanilla---BTV-a-Minecraft-ray-tracing-graphic-mod-?style=for-the-badge&color=A78BFA&labelColor=0F0D15" alt="GitHub Stars" />
  </a>
  <a href="https://github.com/secretoplatatito-wq/Better-Then-Vanilla---BTV-a-Minecraft-ray-tracing-graphic-mod-/network/members">
    <img src="https://img.shields.io/github/forks/secretoplatatito-wq/Better-Then-Vanilla---BTV-a-Minecraft-ray-tracing-graphic-mod-?style=for-the-badge&color=60A5FA&labelColor=0F0D15" alt="GitHub Forks" />
  </a>
  <a href="https://github.com/secretoplatatito-wq/Better-Then-Vanilla---BTV-a-Minecraft-ray-tracing-graphic-mod-/commits">
    <img src="https://img.shields.io/github/last-commit/secretoplatatito-wq/Better-Then-Vanilla---BTV-a-Minecraft-ray-tracing-graphic-mod-?style=for-the-badge&color=22D3EE&labelColor=0F0D15" alt="Last Commit" />
  </a>
  <a href="https://github.com/secretoplatatito-wq/Better-Then-Vanilla---BTV-a-Minecraft-ray-tracing-graphic-mod-">
    <img src="https://img.shields.io/github/repo-size/secretoplatatito-wq/Better-Then-Vanilla---BTV-a-Minecraft-ray-tracing-graphic-mod-?style=for-the-badge&color=D08BFF&labelColor=0F0D15" alt="Repository Size" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/Minecraft%20Bedrock-1.21.120%20--%201.26.66-A78BFA?style=flat-square&labelColor=0F0D15" alt="Minecraft Bedrock 1.21.120 to 1.26.66" />
  <img src="https://img.shields.io/badge/Android-OS%209%2B%20%7C%20GLES%203.1%2B-60A5FA?style=flat-square&labelColor=0F0D15" alt="Android OS 9+ GLES 3.1+" />
  <img src="https://img.shields.io/badge/Rendering-Vibrant%20Visuals%20PBR-22D3EE?style=flat-square&labelColor=0F0D15" alt="Vibrant Visuals PBR" />
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/btv-chips-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/btv-chips-light.svg" />
  <img alt="BTV Key Capabilities" src="docs/assets/btv-chips-dark.svg" width="880" />
</picture>

<br /><br />

<p>
  <a href="https://secretoplatatito-wq.github.io/Better-Then-Vanilla---BTV-a-Minecraft-ray-tracing-graphic-mod-/"><strong>Open BTV Website &amp; 4K Background Studio</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/secretoplatatito-wq/Better-Then-Vanilla---BTV-a-Minecraft-ray-tracing-graphic-mod-/releases"><strong>GitHub Releases</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#installation"><strong>Installation Guide</strong></a>
</p>

</div>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/m3-divider-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/m3-divider-light.svg" />
    <img src="docs/assets/m3-divider-dark.svg" alt="divider" width="760" />
  </picture>
</p>

## Overview

**Better Than Vanilla (BTV)** upgrades Minecraft Bedrock Edition lighting, physically based surface relief, water optics, atmospheric scattering, and main menu customization without replacing vanilla block art with mismatched texture packs.

This repository hosts both:
1. **The Bedrock 1.26.66 Mod Compiler (`btv-r`, `btv-b`, `btv-homescreen`, + 5 PBR-patched addons)** producing a complete `>= 5 MB` `.mcaddon` archive directly in the browser.
2. **The BTV Web Creator & Animated Background Studio**, enabling offline-first MP4-to-sprite-atlas conversion (`Bedrock 512p` up to `4K UHD` / `30–120 FPS`), custom wallpaper grid inspection, live parameter tuning, and downloadable `.mcpack` / `.zip` exports.

> **Release Note:** No tagged binary release has been pushed to `/releases` yet—use the live web studio (`#downloads` or `#studio`) to compile the complete `.mcaddon` or `btv-homescreen.mcpack` directly on your device.

---

## Feature Atlas

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/shape-1.svg" width="44" align="left" alt="PBR Normals" />
      <strong>902 3D DirectX Normal Maps</strong><br />
      <sub><code>_normal.tga (Y-) · 1,315 Block PBR · 59 Item PBR</code></sub>
      <p>Keeps original Mojang block textures intact while adding 32&times;32 beveled tangent-space normals, leaf subsurface scattering, crystal/metal roughness, and excluded <code>concrete_*</code> glow.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/shape-2.svg" width="44" align="left" alt="Orbital Lighting" />
      <strong>14-Stop Sky, Dark Caves &amp; Shadows</strong><br />
      <sub><code>14-stop Orbital · [24,28,38] Caves · texel_size 512..4096</code></sub>
      <p>Natural dawn/sunset Rayleigh curves, soft filtered shadows scaled across 7 hardware subpacks, sculk-graded <code>deep_dark</code> caves, and Reinhard/ACES subpack tone mapping.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/shape-3.svg" width="44" align="left" alt="Water Optics" />
      <strong>4-Biome Golden-Angle Water &amp; Fog</strong><br />
      <sub><code>format_version 1.26.0 · 137.508° Waves · 89 Biomes</code></sub>
      <p>Dedicated optical absorption and wave parameters for default oceans, calm rivers, deep oceans, and swamps paired with underwater volumetric mist dispersion.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/shape-4.svg" width="44" align="left" alt="Background Studio" />
      <strong>4K / 120 FPS Animated Background Studio</strong><br />
      <sub><code>OffscreenCanvas Worker · Multi-Atlas · Custom PNG Inspector</code></sub>
      <p>Converts MP4/WebM wallpapers in-browser with trim, speed, ping-pong ordering, and automatic multi-atlas splitting, or inspects custom PNG sheets with live preview &amp; restore.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/shape-5.svg" width="44" align="left" alt="In-Game Switcher" />
      <strong>In-Game <code>!btv</code> Switcher &amp; Auto-Optimizer</strong><br />
      <sub><code>1 Torch + 1 Dirt + 1 Glass · @minecraft/server 2.0.0</code></sub>
      <p>Craftable BTV RTX Switcher opens sliders up to 1200% resolution target, WARNING Overdrive (2x max), live TPS thermal guard, and Android Compatibility Audit.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/shape-6.svg" width="44" align="left" alt="PBR Safety" />
      <strong>Clean Licensing &amp; PBR Capability Guard</strong><br />
      <sub><code>capabilities: ["pbr"] · Zero Copied Closed Packs</code></sub>
      <p>Ensures Android Vibrant Visuals never greys out across <code>btv-r</code>, <code>btv-homescreen</code>, and bundled addons while excluding unlicensed <code>VulkanCore_P</code> and <code>PrizmaRTX</code> files.</p>
    </td>
  </tr>
</table>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/m3-divider-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/m3-divider-light.svg" />
    <img src="docs/assets/m3-divider-dark.svg" alt="divider" width="760" />
  </picture>
</p>

## Visual Previews &amp; Before-After Breakdown

### Real Android Captures &amp; Menu Art

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="public/assets/aistudio/Screenshot_20261210_151452_com_openai_chatgpt_MainActivity_ecc0285c.jpg" alt="Jack O'Lantern Directional Lighting on Android Bedrock" width="100%" />
      <br />
      <sub><strong>Directional Jack O&apos;Lantern Glow (Android Capture)</strong><br />Calibrated <code>static_light</code> + rear <code>E=0</code> overrides + forward warm particles.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="public/assets/aistudio/Screenshot_20261207_202159_com_mojang_minecraftpe_MainActivity_c2ba3f0a.jpg" alt="Android Bedrock Video Settings with Vibrant Visuals" width="100%" />
      <br />
      <sub><strong>Android Video Settings (Capture)</strong><br />Enabling <code>In-game graphics mode switching</code> + <code>Vibrant Visuals</code>.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="public/assets/btv_homescreen/btv_static_bg.png" alt="BTV Homescreen Crimson Eye Wallpaper" width="100%" />
      <br />
      <sub><strong>btv-homescreen Static PNG (1280&times;720)</strong><br />Default static wallpaper inside <code>subpacks/png/</code>.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="public/assets/btv_homescreen/title.png" alt="BETTER THEN VANILLA Menu Banner" width="100%" />
      <br />
      <sub><strong>Custom Menu Banner (<code>title.png</code>)</strong><br />Scoped strictly to the Minecraft start screen via <code>pack_scope: "global"</code>.</sub>
    </td>
  </tr>
</table>

### Vanilla vs Better Than Vanilla Comparison

| Subsystem | Vanilla Bedrock 1.26.66 | Better Than Vanilla (`btv-r` + `btv-b`) |
| --- | --- | --- |
| **Block Surface Relief** | Flat 16&times;16 diffuse blocks | Vanilla albedo preserved + **902** 32&times;32 DirectX (`Y-`) `_normal.tga` maps + calibrated `_mers.tga` |
| **Emissive Blocks** | Uniform block brightness | **113+** `local_lighting.json` sources + carved-face `static_light` Jack O&apos;Lanterns &amp; beam particles |
| **Water Optics** | Single global water preset | **4 biome profiles** (`water`, `calm`, `deep_ocean`, `swamp_water`) + `volumetric.density.water` fogs |
| **Cave &amp; Orbital Lighting** | Flat sky transition &amp; bright ambient | **14-stop** sunrise/sunset curve, `[24, 28, 38]` caves, `[18, 22, 32]` sculk `deep_dark` |
| **Home Screen** | Standard panorama &amp; vanilla logo | **3 subpacks** (`panorama`, 80-frame `animated` MP4 Aseprite flipbook, custom `png`) + custom Web Studio |

---

## Animated Background Studio &amp; Custom Homescreen Guide

The web app includes a two-mode **Background Studio** (`#studio`):

1. **MP4 &rarr; Animated Sprite Studio**
   - Supports **Bedrock Mobile 512p (`512&times;288`)**, **1080p**, **1440p**, and **4K UHD (`3840&times;2160`)**.
   - Selectable target frame rates (**30 / 60 / 90 / 120 FPS**), aspect ratios (`Original`, `16:9`, `21:9`, `16:10`, `9:16`), trim range, frame count, speed multiplier, ordering (`forward` / `reverse` / `pingpong`), `cover`/`contain` scaling, and `#000000` OLED preview backdrop.
   - Runs off the main UI thread inside an `OffscreenCanvas` Web Worker with progress reporting, cancellation, VRAM estimation, and automatic multi-atlas partitioning (`<= 4096 px` Android GPU ceiling or `8192 px` desktop ceiling).
   - **Honest Bedrock Limitation:** Minecraft Bedrock&apos;s `aseprite_flip_book` UI system updates at game UI tick rate (~20–60 Hz) and mobile GLES GPUs cap single atlas textures near 4096&times;4096 px. Multi-atlas `4K` / `120 FPS` exports include the complete atlas sequence and individual PNG frames in `.zip`, while single-sheet `btv-homescreen.mcpack` exports stay GPU-safe.

2. **Custom Homescreen Wallpaper &amp; Sprite Grid Selector**
   - Load any `.png`, `.jpg`, or `.webp` image plus optional companion `.json`.
   - Reads exact pixel dimensions via PNG `IHDR` inspection—**single wallpapers stay clean Static Wallpapers** unless you choose **Animated Sprite Grid** or supply Aseprite metadata.
   - Persists configuration in browser `localStorage`, previews live, exports straight into `btv-homescreen.mcpack`, and provides **Restore Original BTV Background** in one click.
   - On Android, Scoped Storage prevents browsers from writing directly into `/storage/emulated/0/Android/data/com.mojang.minecraftpe/...`; either import the freshly exported `.mcpack` or run the included `sync_btv_settings.sh` script in Termux from `/storage/emulated/0/btv folder/`.

---

<h2 id="installation">Installation &amp; Configuration</h2>

### 1. Android Bedrock Installation
1. Generate or download **`Better_Than_Vanilla_Bedrock_1_26_66.mcaddon`** (`>= 5 MB`).
2. Open the `.mcaddon` file with **Minecraft** on Android so it imports `btv-r`, `btv-b`, `btv-homescreen`, and companion `addons/`.
3. Open **Settings &rarr; Global Resources &rarr; Active**:
   - Place **`btv-homescreen`** **above** **`btv-r`** so only the main menu logo/background change without altering world blocks.
   - Tap the gear icon on **`btv-homescreen`** to switch between `Animated Mode`, `Static PNG Mode`, or `Panorama Mode`.
   - Tap the gear icon on **`btv-r`** to choose your performance tier (`potato`, `low`, `medium`, `high`, `ultra`, `max`, or `warning`).
4. Before loading your world, open **Settings &rarr; Video &rarr; Graphics Mode** and select **Vibrant Visuals** (enable **In-game graphics mode switching** if you adjust modes in-world).
5. Inside your **World Settings**, activate both **`btv-r`** (Resource Pack) and **`btv-b`** (Behavior Pack).

### 2. In-Game Controls (`!btv`)
- Craft the **BTV RTX Switcher** (`btv:rtx_core`) using **`1 Torch + 1 Dirt + 1 Glass`**.
- Hold and use it—or type **`!btv`** in chat—to unlock:
  - Quality presets &amp; `apply_performance` / `apply_balanced` / `apply_high_quality` / `apply_ultra` mcfunctions
  - Resolution scale slider up to **1200%** &amp; **WARNING Mode (2x max limits)**
  - Fog, particles, Jack O&apos;Lantern beam emitter toggle, and **Android 1.26.66 Compatibility Audit**

---

## Architecture &amp; Repository Structure

```text
.
├── .github/workflows/deploy-pages.yml   # GitHub Pages test + Vite build + deploy pipeline
├── docs/assets/                         # Dark/light SVG hero banners, dividers, and M3 icons
├── public/assets/
│   ├── aistudio/                        # Real Android screenshots, prompt, & sample Purple Eyes MP4
│   ├── btv_homescreen/                  # Title banner, Crimson Eye PNG, & 80-frame sprite atlas
│   └── btv_packs/                       # Curated Cubeir PBR & Repo combined addons archives
├── src/
│   ├── components/                      # Website views, 4K Background Studio UI, Workbench, Audit
│   ├── generators/                      # Bedrock RP/BP generators, PNG encoder, .mcaddon/.mcpack ZIP builder
│   ├── lib/                             # Preset optimizer, Background Studio multi-atlas engine, GitHub API client
│   └── workers/                         # OffscreenCanvas Web Worker for off-thread atlas/PNG encoding
├── README.md
└── vite.config.ts                       # Relative base ('./') for GitHub Pages subpath & offline server support
```

---

## Credits, Licenses &amp; Exclusions

- **Cubeir Vanilla-RTX 1.26.310** ([GitHub](https://github.com/Cubeir/Vanilla-RTX)): Base permissive PBR sets (`VANILLA_RTX_LICENSE.txt` preserved inside `btv-r`).
- **Sources-new Community References** ([GitHub](https://github.com/secretoplatatito-wq/Sources-new)): Concepts adapted from *Enhanced Vibrant Visuals*, *Definitive Vibrant Visuals*, and *Water Normals V2*.
- **BetterRTX &amp; bedrock.graphics** ([Installer](https://github.com/BetterRTX/BetterRTX-Installer)): Documented separately for Windows 10/11 hardware DXR users.
- **Excluded Sources**: *VulkanCore_P* (All Rights Reserved + resource packs cannot switch Android GLES/ANGLE to Vulkan) and *PrizmaRTX* (unlicensed stylized textures) have **zero files copied**.
- **Design Inspirations**: Website surface &amp; OLED styling inspired by [Mozuku](https://secretoplatatito-wq.github.io/Mozuku/); README layout inspired by [Orion Store](https://github.com/RookieEnough/Orion-Store).

### Changelog Highlights
- **v3.0 Unified Studio &amp; Bedrock 1.26.66 Overhaul**: Added 902 32&times;32 DirectX (`Y-`) 3D normal maps, 4 biome water profiles (`1.26.0`), `static_light` Jack O&apos;Lantern beam approximation, dark cave lighting curves, OLED website + GitHub Pages deployment, and 4K/120 FPS Web Worker Background Studio.
- **v2.3 Homescreen Sync**: Added `btv-homescreen` 80-frame MP4 Aseprite atlas, `subpacks/png`, `pack_scope: "global"`, and Termux External Storage sync helper.

---

## Troubleshooting &amp; FAQ

<details>
  <summary><strong>Vibrant Visuals or Ray Traced appears greyed out on Android</strong></summary>
  <br />
  <p><strong>Ray Traced</strong> is locked to desktop Windows DXR GPUs and stays unavailable on phones. For <strong>Vibrant Visuals</strong>, return to the Main Menu &rarr; Video Settings, enable <em>In-game graphics mode switching</em>, and remove any older non-PBR Global Resource packs lacking <code>"capabilities": ["pbr"]</code>.</p>
</details>

<details>
  <summary><strong>Game lags or phone heats up on Ultra / WARNING Mode</strong></summary>
  <br />
  <p>Hold the BTV RTX Switcher (or type <code>!btv</code>) and select <strong>Performance</strong> or <strong>Balanced</strong>, enable the built-in TPS Auto-Optimizer, and choose the <code>low</code> or <code>medium</code> subpack inside <code>btv-r</code>.</p>
</details>

<details>
  <summary><strong>4K or 120 FPS animated backgrounds inside Minecraft Bedrock</strong></summary>
  <br />
  <p>Android GPUs fail to sample single PNG atlases larger than ~4096 px and Bedrock UI flipbooks tick at screen/UI rate rather than guaranteed 120 Hz. Export the high-res multi-atlas <code>.zip</code> for archival or use the <code>512p</code> Mobile preset when building <code>btv-homescreen.mcpack</code>.</p>
</details>

## Contributing &amp; Local Development

```bash
npm install
npm run lint
npx --yes tsx --test src/lib/btvLogic.test.ts src/lib/backgroundStudioEngine.test.ts src/generators/generators.test.ts
npm run build
```

Pull requests improving Android compatibility, shader tuning, or Background Studio codecs are welcome. Always test changes locally with the three unit-test suites above before opening a PR.
