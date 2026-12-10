export const HASH_PREFIX_BLOG = '#blog/';
export const HASH_TET_HUB = '#tet-2027';

export function buildBlogHash(slug) {
  return `${HASH_PREFIX_BLOG}${encodeURIComponent(String(slug || '').trim())}`;
}

export function parseHashRoute(hash = '') {
  const raw = String(hash || '').trim();
  if (raw.startsWith(HASH_PREFIX_BLOG)) {
    const slug = decodeURIComponent(raw.slice(HASH_PREFIX_BLOG.length)).trim();
    if (slug) return { view: 'article', slug };
  }
  if (raw === HASH_TET_HUB) return { view: 'tet', slug: null };
  return { view: 'home', slug: null };
}

export function filterBlogArticles(articles = [], { category = 'all', query = '' } = {}) {
  const cleanCategory = String(category || 'all').trim();
  const cleanQuery = String(query || '').trim().toLowerCase();

  return articles.filter((article) => {
    if (cleanCategory && cleanCategory !== 'all' && article.category !== cleanCategory) {
      return false;
    }
    if (!cleanQuery) return true;
    const haystack = [
      article.title,
      article.subtitle,
      article.excerpt,
      article.categoryLabel,
      article.level,
      ...(article.keyTakeaways || []),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(cleanQuery);
  });
}

export function getFeaturedBlogLayout(articles = []) {
  const featured = articles.filter((item) => item.featured);
  const pool = featured.length >= 3 ? featured : articles;
  return {
    lead: pool[0] || null,
    stacked: pool.slice(1, 3),
  };
}

export function getRelatedArticles(articles = [], currentSlug, category, limit = 3) {
  const sameCategory = articles.filter(
    (item) => item.slug !== currentSlug && item.category === category,
  );
  const others = articles.filter(
    (item) => item.slug !== currentSlug && item.category !== category,
  );
  return [...sameCategory, ...others].slice(0, limit);
}

export function mergeBlogArticles(remotePosts = [], fallbackArticles = []) {
  if (!Array.isArray(remotePosts) || remotePosts.length === 0) {
    return fallbackArticles;
  }

  const normalizedRemote = remotePosts
    .filter((post) => post && typeof post.slug === 'string' && post.slug.trim())
    .map((post) => ({
      ...post,
      slug: post.slug.trim(),
      subtitle: post.subtitle || '',
      level: post.level || 'Cơ bản',
      readMinutes: Number(post.readMinutes) || 5,
      accentIcon: post.accentIcon || '📜',
      coverImageUrl: post.coverImageUrl || null,
      relatedAppId: post.relatedAppId || 'tuvi',
      keyTakeaways: Array.isArray(post.keyTakeaways) ? post.keyTakeaways : [],
      sections: Array.isArray(post.sections) ? post.sections : [],
      featured: Boolean(post.featured),
    }));

  const remoteSlugs = new Set(normalizedRemote.map((p) => p.slug));
  const remainingFallback = fallbackArticles.filter((a) => !remoteSlugs.has(a.slug));
  return [...normalizedRemote, ...remainingFallback];
}
