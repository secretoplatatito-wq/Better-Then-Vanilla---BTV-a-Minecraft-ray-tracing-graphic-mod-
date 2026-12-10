import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  BtvSettingsState,
  PresetId,
  buildPresetSettings,
} from './lib/btvConfig';
import {
  HardwareProfileId,
  estimatePerformance,
} from './lib/btvOptimizer';
import { resolvePublicAssetUrl } from './lib/assetUrl';
import { CustomHomescreenMedia } from './generators/homescreenMedia';
import {
  buildAllPackages,
  createPackageBlob,
  triggerBlobDownload,
} from './generators/zipExporter';
import {
  BTV_GITHUB_URL,
  GithubLiveDataState,
  fetchBtvGithubData,
} from './lib/githubApi';
import { HomeSection } from './components/HomeSection';
import { FeaturesSection } from './components/FeaturesSection';
import { BackgroundStudioView } from './components/BackgroundStudioView';
import { ResourcePacksSection } from './components/ResourcePacksSection';
import { GallerySection } from './components/GallerySection';
import { DocumentationSection } from './components/DocumentationSection';
import { DownloadsSection } from './components/DownloadsSection';
import { AboutSection } from './components/AboutSection';

export type AppSection =
  | 'home'
  | 'features'
  | 'studio'
  | 'packs'
  | 'gallery'
  | 'docs'
  | 'downloads'
  | 'about';

const VALID_SECTIONS = new Set<AppSection>([
  'home',
  'features',
  'studio',
  'packs',
  'gallery',
  'docs',
  'downloads',
  'about',
]);

const FALLBACK_PROMPT = `BETTER THAN VANILLA - GOOGLE AI STUDIO PROMPT
Paste into Google AI Studio chat alongside Voyager_shader_2_0_8.zip and reshade-main.zip.`;

function getInitialSectionFromHash(): AppSection {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#/, '').toLowerCase() as AppSection;
  return VALID_SECTIONS.has(raw) ? raw : 'home';
}

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>(getInitialSectionFromHash);
  const [preset, setPreset] = useState<PresetId>('medium');
  const [settings, setSettings] = useState<BtvSettingsState>(() => buildPresetSettings('medium'));
  const [hardwareId, setHardwareId] = useState<HardwareProfileId>('adreno_mobileglues');
  const [thermalDrift, setThermalDrift] = useState<number>(0);
  const [minecraftVersion, setMinecraftVersion] = useState<string>('26.3');
  const [promptText, setPromptText] = useState<string>(FALLBACK_PROMPT);
  const [bundling, setBundling] = useState(false);

  const [customMedia, setCustomMedia] = useState<CustomHomescreenMedia>({});
  const [activePackNote, setActivePackNote] = useState<string>(
    'Built-in BTV Homescreen Active · 80-frame Glowing Purple Eyes + 1280×720 Crimson Eye PNG.',
  );

  const [githubState, setGithubState] = useState<GithubLiveDataState>({
    status: 'loading',
    repo: null,
    releases: [],
  });

  useEffect(() => {
    const onHashChange = () => {
      setActiveSection(getInitialSectionFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const promptUrl = resolvePublicAssetUrl(
      'assets/aistudio/Better_Than_Vanilla_AI_Studio_Prompt_4bcf937e.txt',
    );
    fetch(promptUrl)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('missing'))))
      .then((txt) => {
        if (txt.trim().length > 0) setPromptText(txt);
      })
      .catch(() => {
        // Fallback already initialized
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchBtvGithubData(controller.signal)
      .then((res) => {
        setGithubState({ status: 'ready', repo: res.repo, releases: res.releases });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setGithubState({
          status: 'error',
          repo: null,
          releases: [],
          errorMessage: err instanceof Error ? err.message : 'Network error',
        });
      });
    return () => controller.abort();
  }, []);

  const navigateTo = (section: AppSection) => {
    setActiveSection(section);
    if (typeof window !== 'undefined') {
      if (window.location.hash !== `#${section}`) {
        window.history.replaceState(null, '', `#${section}`);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const estimate = useMemo(
    () => estimatePerformance(settings, hardwareId, thermalDrift),
    [settings, hardwareId, thermalDrift],
  );

  const handleSelectPreset = (nextPreset: PresetId) => {
    setPreset(nextPreset);
    setSettings(buildPresetSettings(nextPreset));
  };

  const handleUpdateSetting = (id: string, value: boolean | number | string) => {
    setSettings((prev) => ({ ...prev, [id]: value }));
  };

  const handleSelectHardware = (id: HardwareProfileId) => {
    setHardwareId(id);
    if (id === 'gl4es_compat') {
      handleSelectPreset('potato');
    } else if (id === 'mali_ltw') {
      handleSelectPreset('medium');
    } else if (id === 'adreno_mobileglues') {
      handleSelectPreset('high');
    } else if (id === 'windows_rtx') {
      handleSelectPreset('max');
    }
  };

  const handleResetDefaults = () => {
    setPreset('medium');
    setSettings(buildPresetSettings('medium'));
    setThermalDrift(0);
  };

  const handleDownloadAddon = async () => {
    setBundling(true);
    try {
      const pkgs = buildAllPackages(minecraftVersion, preset, settings);
      const blob = await createPackageBlob(
        pkgs.bedrock_addon.files,
        'bedrock_addon',
        customMedia,
      );
      triggerBlobDownload(blob, pkgs.bedrock_addon.filename);
    } finally {
      setBundling(false);
    }
  };

  const handleApplyCustomMedia = (media: CustomHomescreenMedia, note: string) => {
    setCustomMedia(media);
    setActivePackNote(note);
  };

  const handleRestoreOriginalMedia = () => {
    setCustomMedia({});
    setActivePackNote(
      'Built-in BTV Homescreen Active · 80-frame Glowing Purple Eyes + 1280×720 Crimson Eye PNG.',
    );
  };

  const navItems: { id: AppSection; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'features', label: 'Features' },
    { id: 'studio', label: 'Background Studio' },
    { id: 'packs', label: 'Packs' },
    { id: 'gallery', label: 'Gallery' },
    { id: 'docs', label: 'Docs' },
    { id: 'downloads', label: 'Downloads' },
    { id: 'about', label: 'About' },
  ];

  return (
    <div className="min-h-screen bg-[#050508] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#A78BFA]/15 bg-[#050508]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('home');
            }}
            className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 sm:text-lg"
          >
            Better Than Vanilla
          </a>

          <nav className="hidden items-center gap-4 lg:flex xl:gap-5" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`min-h-[38px] border-b-2 px-1 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 xl:text-sm ${
                    active
                      ? 'border-[#A78BFA] text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleDownloadAddon}
            disabled={bundling}
            className="min-h-[40px] rounded-xl bg-[#A78BFA] px-3.5 py-2 text-xs font-semibold text-[#050508] transition-colors hover:bg-[#D08BFF] disabled:opacity-60 whitespace-nowrap shrink-0 sm:px-4"
          >
            <span className="inline-flex items-center gap-1.5">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {bundling ? 'Packaging...' : 'Download .mcaddon'}
            </span>
          </button>
        </div>

        {/* Compact Mobile Navigation Row (< lg) */}
        <nav
          className="flex items-center gap-1.5 overflow-x-auto border-t border-white/5 px-4 py-1.5 lg:hidden"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`min-h-[36px] rounded-xl px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#A78BFA]/20 text-[#D08BFF]'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {activeSection === 'home' && (
          <HomeSection
            onNavigate={(tab) => navigateTo(tab)}
            onDownloadAddon={handleDownloadAddon}
            bundling={bundling}
            githubRepo={githubState.repo}
          />
        )}

        {activeSection === 'features' && <FeaturesSection />}

        {activeSection === 'studio' && (
          <BackgroundStudioView
            preset={preset}
            settings={settings}
            customMedia={customMedia}
            onApplyCustomMedia={handleApplyCustomMedia}
            onRestoreOriginalMedia={handleRestoreOriginalMedia}
            activePackNote={activePackNote}
          />
        )}

        {activeSection === 'packs' && (
          <ResourcePacksSection
            preset={preset}
            settings={settings}
            hardwareId={hardwareId}
            thermalDrift={thermalDrift}
            estimate={estimate}
            onSelectPreset={handleSelectPreset}
            onUpdateSetting={handleUpdateSetting}
            onSelectHardware={handleSelectHardware}
            onSetThermalDrift={setThermalDrift}
            onApplySettings={(next) => setSettings(next)}
            onImportProfile={(p, next) => {
              setPreset(p);
              setSettings(next);
            }}
            onResetDefaults={handleResetDefaults}
          />
        )}

        {activeSection === 'gallery' && (
          <GallerySection
            settings={settings}
            onUpdateSetting={handleUpdateSetting}
          />
        )}

        {activeSection === 'docs' && <DocumentationSection />}

        {activeSection === 'downloads' && (
          <DownloadsSection
            minecraftVersion={minecraftVersion}
            onChangeMinecraftVersion={setMinecraftVersion}
            preset={preset}
            settings={settings}
            promptText={promptText}
            customMedia={customMedia}
            onCustomMediaChange={(next) => {
              setCustomMedia(next);
              setActivePackNote('Custom background updated from Downloads pack builder.');
            }}
            githubState={githubState}
          />
        )}

        {activeSection === 'about' && <AboutSection />}
      </main>

      <footer className="border-t border-[#A78BFA]/15 bg-[#0F0D15]/70">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-slate-400 sm:px-6">
          <span>
            Better Than Vanilla · Minecraft Bedrock 1.26.66 · Open Creator Studio
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigateTo('docs')}
              className="hover:text-white"
            >
              Documentation
            </button>
            <button
              type="button"
              onClick={() => navigateTo('about')}
              className="hover:text-white"
            >
              Credits &amp; Licenses
            </button>
            <a
              href={BTV_GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[#A78BFA] hover:text-[#D08BFF]"
            >
              GitHub Repository
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
