import { useEffect } from 'react';

export const SITE_ORIGIN = 'https://huyenhocapp.com';
export const SITE_BASE_PATH = '/demo';

export function buildCanonicalUrl(routePath = '/') {
  const clean = routePath === '/' ? '/' : routePath.startsWith('/') ? routePath : `/${routePath}`;
  return `${SITE_ORIGIN}${SITE_BASE_PATH}${clean}`;
}

export function buildAbsoluteAssetUrl(relPath = 'images/hero-vifc.jpg') {
  const clean = relPath.startsWith('/') ? relPath.slice(1) : relPath;
  return `${SITE_ORIGIN}${SITE_BASE_PATH}/${clean}`;
}

export function buildBreadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildCanonicalUrl(item.path),
    })),
  };
}

function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export default function SeoHead({
  title,
  description,
  path = '/',
  image = 'images/hero-vifc.jpg',
  type = 'website',
  jsonLd = null,
}) {
  const fullTitle = title.includes('MIT Counsel') ? title : `${title} | MIT Counsel`;
  const canonicalUrl = buildCanonicalUrl(path);
  const absoluteImage = image.startsWith('http') ? image : buildAbsoluteAssetUrl(image);
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    document.title = fullTitle;
    upsertMeta('name', 'description', description);
    upsertLink('canonical', canonicalUrl);

    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:site_name', 'MIT Counsel');
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', absoluteImage);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', absoluteImage);

    const existingScript = document.head.querySelector('script[data-seo-jsonld="route"]');
    if (serializedJsonLd) {
      const scriptEl = existingScript || document.createElement('script');
      scriptEl.type = 'application/ld+json';
      scriptEl.setAttribute('data-seo-jsonld', 'route');
      scriptEl.textContent = serializedJsonLd;
      if (!existingScript) {
        document.head.appendChild(scriptEl);
      }
    } else if (existingScript) {
      existingScript.remove();
    }

    return () => {
      const stale = document.head.querySelector('script[data-seo-jsonld="route"]');
      if (stale && !serializedJsonLd) {
        stale.remove();
      }
    };
  }, [fullTitle, description, canonicalUrl, type, absoluteImage, serializedJsonLd]);

  return null;
}
