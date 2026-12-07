import { getSsoApiBase, getSsoWebBase } from '../../../shared/src/utils/ssoConfig.mjs';

export async function fetchPublishedBlogPosts({ signal } = {}) {
  const base = getSsoApiBase({
    DEV: import.meta.env.DEV,
    VITE_SSO_URL: import.meta.env.VITE_SSO_URL,
  });
  const res = await fetch(`${base}/blog/posts?limit=60`, { signal });
  if (!res.ok) {
    throw new Error(`Blog feed request failed (${res.status})`);
  }
  const data = await res.json();
  return Array.isArray(data?.posts) ? data.posts : [];
}

export function getBlogAdminUrl() {
  const webBase = getSsoWebBase({ VITE_SSO_URL: import.meta.env.VITE_SSO_URL });
  return `${webBase}/ui/admin#blog`;
}
