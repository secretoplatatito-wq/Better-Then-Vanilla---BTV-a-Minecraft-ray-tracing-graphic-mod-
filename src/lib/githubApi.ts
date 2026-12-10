export const BTV_GITHUB_OWNER = 'secretoplatatito-wq';
export const BTV_GITHUB_REPO = 'Better-Then-Vanilla---BTV-a-Minecraft-ray-tracing-graphic-mod-';
export const BTV_GITHUB_URL = `https://github.com/${BTV_GITHUB_OWNER}/${BTV_GITHUB_REPO}`;

export interface GithubReleaseAsset {
  name: string;
  size: number;
  downloadCount: number;
  browserDownloadUrl: string;
}

export interface GithubReleaseInfo {
  tagName: string;
  name: string;
  publishedAt: string;
  htmlUrl: string;
  body: string;
  assets: GithubReleaseAsset[];
}

export interface GithubRepoSummary {
  stars: number;
  forks: number;
  openIssues: number;
  defaultBranch: string;
  updatedAt: string;
  sizeKb: number;
}

export interface GithubLiveDataState {
  status: 'loading' | 'ready' | 'error';
  repo: GithubRepoSummary | null;
  releases: GithubReleaseInfo[];
  errorMessage?: string;
}

export async function fetchBtvGithubData(signal?: AbortSignal): Promise<{
  repo: GithubRepoSummary | null;
  releases: GithubReleaseInfo[];
}> {
  const apiBase = `https://api.github.com/repos/${BTV_GITHUB_OWNER}/${BTV_GITHUB_REPO}`;
  const headers = { Accept: 'application/vnd.github+json' };

  const [repoRes, relRes] = await Promise.all([
    fetch(apiBase, { headers, signal }),
    fetch(`${apiBase}/releases?per_page=10`, { headers, signal }),
  ]);

  let repo: GithubRepoSummary | null = null;
  if (repoRes.ok) {
    const json = (await repoRes.json()) as {
      stargazers_count?: number;
      forks_count?: number;
      open_issues_count?: number;
      default_branch?: string;
      updated_at?: string;
      size?: number;
    };
    repo = {
      stars: Number(json.stargazers_count ?? 0),
      forks: Number(json.forks_count ?? 0),
      openIssues: Number(json.open_issues_count ?? 0),
      defaultBranch: String(json.default_branch ?? 'main'),
      updatedAt: String(json.updated_at ?? ''),
      sizeKb: Number(json.size ?? 0),
    };
  }

  let releases: GithubReleaseInfo[] = [];
  if (relRes.ok) {
    const list = (await relRes.json()) as Array<{
      tag_name?: string;
      name?: string;
      published_at?: string;
      html_url?: string;
      body?: string;
      assets?: Array<{
        name?: string;
        size?: number;
        download_count?: number;
        browser_download_url?: string;
      }>;
    }>;
    if (Array.isArray(list)) {
      releases = list.map((r) => ({
        tagName: String(r.tag_name ?? ''),
        name: String(r.name ?? r.tag_name ?? 'Release'),
        publishedAt: String(r.published_at ?? ''),
        htmlUrl: String(r.html_url ?? `${BTV_GITHUB_URL}/releases`),
        body: String(r.body ?? ''),
        assets: Array.isArray(r.assets)
          ? r.assets.map((a) => ({
              name: String(a.name ?? ''),
              size: Number(a.size ?? 0),
              downloadCount: Number(a.download_count ?? 0),
              browserDownloadUrl: String(a.browser_download_url ?? `${BTV_GITHUB_URL}/releases`),
            }))
          : [],
      }));
    }
  } else if (!repoRes.ok) {
    throw new Error(`GitHub API responded with status ${repoRes.status}.`);
  }

  return { repo, releases };
}
