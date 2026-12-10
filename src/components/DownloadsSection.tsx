import React from 'react';
import { Download, ExternalLink, GitBranch, Package } from 'lucide-react';
import { BtvSettingsState, PresetId } from '../lib/btvConfig';
import { CustomHomescreenMedia } from '../generators/homescreenMedia';
import { BTV_GITHUB_URL, GithubLiveDataState } from '../lib/githubApi';
import { DownloadsView } from './DownloadsView';

interface DownloadsSectionProps {
  minecraftVersion: string;
  onChangeMinecraftVersion: (version: string) => void;
  preset: PresetId;
  settings: BtvSettingsState;
  promptText: string;
  customMedia: CustomHomescreenMedia;
  onCustomMediaChange: (next: CustomHomescreenMedia) => void;
  githubState: GithubLiveDataState;
}

export const DownloadsSection: React.FC<DownloadsSectionProps> = ({
  minecraftVersion,
  onChangeMinecraftVersion,
  preset,
  settings,
  promptText,
  customMedia,
  onCustomMediaChange,
  githubState,
}) => {
  return (
    <div className="space-y-6 btv-reveal">
      {/* Live GitHub Releases & Repo Connector */}
      <section className="btv-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="font-mono text-xs text-[#D08BFF]">Live GitHub Repository &amp; Releases Connector</div>
            <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
              Latest Builds &amp; Client-Side Package Compiler
            </h2>
            {githubState.status === 'ready' && githubState.repo && (
              <p className="mt-1 font-mono text-xs text-slate-400 tabular-nums">
                {githubState.repo.stars} stars · {githubState.repo.forks} forks · branch{' '}
                {githubState.repo.defaultBranch} · updated{' '}
                {githubState.repo.updatedAt ? githubState.repo.updatedAt.slice(0, 10) : 'live'}
              </p>
            )}
          </div>

          <a
            href={`${BTV_GITHUB_URL}/releases`}
            target="_blank"
            rel="noreferrer"
            className="min-h-[40px] inline-flex items-center gap-2 rounded-xl border border-[#A78BFA]/30 bg-[#161322] px-4 py-2 text-xs font-medium text-white hover:border-[#A78BFA]"
          >
            <GitBranch className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
            GitHub Releases Page
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-4">
          {githubState.status === 'loading' && (
            <div className="rounded-2xl border border-white/10 bg-[#050508] p-4 text-xs text-slate-400">
              Checking GitHub releases API for tagged builds...
            </div>
          )}

          {githubState.status === 'error' && (
            <div className="rounded-2xl border border-amber-500/30 bg-[#050508] p-4 text-xs text-amber-200">
              Live GitHub API check unavailable right now ({githubState.errorMessage ?? 'offline'}). Use the in-browser package compiler below to build up-to-date <span className="font-mono">.mcaddon</span> and <span className="font-mono">.mcpack</span> archives directly.
            </div>
          )}

          {githubState.status === 'ready' && githubState.releases.length === 0 && (
            <div className="rounded-2xl border border-[#60A5FA]/25 bg-[#050508] p-4 text-xs leading-relaxed text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-white">
                <Package className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
                No Tagged GitHub Releases Published Yet (0 Official Releases)
              </div>
              <p className="mt-1">
                Rather than displaying fabricated download counts or fake release tags, use the live client-side builders below to compile complete <span className="font-mono text-slate-100">Better_Than_Vanilla_Bedrock_1_26_66.mcaddon</span> (&gt;= 5 MB) and <span className="font-mono text-slate-100">btv-homescreen.mcpack</span> packages immediately—embedding any custom wallpaper or animation you configured in Background Studio.
              </p>
            </div>
          )}

          {githubState.status === 'ready' && githubState.releases.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {githubState.releases.slice(0, 4).map((rel) => (
                <div key={rel.tagName} className="rounded-2xl border border-[#A78BFA]/20 bg-[#050508] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#D08BFF]">{rel.tagName}</span>
                    <span className="font-mono text-xs text-slate-400">{rel.publishedAt.slice(0, 10)}</span>
                  </div>
                  <div className="mt-1 font-display text-sm font-bold text-white">{rel.name}</div>
                  {rel.assets.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {rel.assets.map((asset) => (
                        <a
                          key={asset.name}
                          href={asset.browserDownloadUrl}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#A78BFA] px-3 py-1.5 text-xs font-semibold text-[#050508] hover:bg-[#D08BFF]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          {asset.name} ({asset.downloadCount} pulls)
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Complete Package Compiler (connected to Background Studio customMedia) */}
      <DownloadsView
        minecraftVersion={minecraftVersion}
        onChangeMinecraftVersion={onChangeMinecraftVersion}
        preset={preset}
        settings={settings}
        promptText={promptText}
        customMedia={customMedia}
        onCustomMediaChange={onCustomMediaChange}
      />
    </div>
  );
};
