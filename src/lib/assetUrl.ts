/**
 * Resolves static files in `public/` or `src/assets/` cleanly across Vite dev (`/`),
 * relative builds (`./`), GitHub Pages subpaths (`/Better-Then-Vanilla---.../`),
 * and Node.js test environments.
 */
export function resolvePublicAssetUrl(relPath: string): string {
  const clean = relPath.replace(/^\/+/, '');
  const metaEnv = (import.meta as unknown as { env?: { BASE_URL?: string } })?.env;
  const base = metaEnv?.BASE_URL ?? './';
  if (base === './' || base === '.') {
    return `./${clean}`;
  }
  return base.endsWith('/') ? `${base}${clean}` : `${base}/${clean}`;
}

export const BTV_MOD_ICON_ASSET = resolvePublicAssetUrl(
  'src/assets/images/btv_mod_icon_1796644832006.jpg',
);
