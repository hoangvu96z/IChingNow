import test from 'node:test';
import assert from 'node:assert/strict';
import { APPS_CATALOG, APPS_BY_ID } from '../src/data/appsCatalog.js';
import { BLOG_ARTICLES, BLOG_CATEGORIES } from '../src/data/blogArticles.js';
import { LIBRARY_TABS } from '../src/data/libraryTopics.js';
import {
  buildBlogHash,
  filterBlogArticles,
  getFeaturedBlogLayout,
  getRelatedArticles,
  mergeBlogArticles,
  parseHashRoute,
} from '../src/utils/homeModel.mjs';

test('APPS_CATALOG includes all 6 ecosystem apps with valid routes and descriptions', () => {
  const expectedIds = ['tuvi', 'iching', 'tarot', 'spiritnow', 'notenow', 'talkwithme'];
  assert.deepEqual(
    APPS_CATALOG.map((app) => app.id),
    expectedIds,
  );
  for (const app of APPS_CATALOG) {
    assert.ok(app.path.startsWith('/') && app.path.endsWith('/'), `${app.id} path`);
    assert.ok(app.description.length > 30, `${app.id} description`);
    assert.ok(app.highlights.length >= 3, `${app.id} highlights`);
  }
});

test('BLOG_ARTICLES cover all categories, reference valid apps, and have unique slugs', () => {
  const slugs = new Set();
  for (const article of BLOG_ARTICLES) {
    assert.equal(slugs.has(article.slug), false, `duplicate slug ${article.slug}`);
    slugs.add(article.slug);
    assert.ok(APPS_BY_ID[article.relatedAppId], `missing relatedAppId ${article.relatedAppId}`);
    assert.ok(article.sections.length >= 1, `missing sections for ${article.slug}`);
  }
  for (const category of BLOG_CATEGORIES) {
    if (category.id === 'all') continue;
    assert.ok(
      BLOG_ARTICLES.some((a) => a.category === category.id),
      `category ${category.id} has no articles`,
    );
  }
});

test('LIBRARY_TABS cross-reference valid blog slugs and apps', () => {
  const validSlugs = new Set(BLOG_ARTICLES.map((a) => a.slug));
  for (const tab of LIBRARY_TABS) {
    assert.ok(APPS_BY_ID[tab.appId], `invalid tab appId ${tab.appId}`);
    for (const sub of tab.subcategories) {
      assert.ok(sub.topics.length >= 2);
      for (const topic of sub.topics) {
        if (topic.blogSlug) {
          assert.ok(validSlugs.has(topic.blogSlug), `broken topic blogSlug ${topic.blogSlug}`);
        }
      }
    }
  }
});

test('homeModel filtering, featured magazine layout, related articles, and hash routing work cleanly', () => {
  const tuviOnly = filterBlogArticles(BLOG_ARTICLES, { category: 'tu-vi' });
  assert.ok(tuviOnly.length >= 2);
  assert.ok(tuviOnly.every((a) => a.category === 'tu-vi'));

  const searched = filterBlogArticles(BLOG_ARTICLES, { query: 'Tứ Hóa' });
  assert.ok(searched.length >= 1);

  const featured = getFeaturedBlogLayout(BLOG_ARTICLES);
  assert.ok(featured.lead);
  assert.equal(featured.stacked.length, 2);

  const related = getRelatedArticles(BLOG_ARTICLES, featured.lead.slug, featured.lead.category, 3);
  assert.equal(related.length, 3);
  assert.equal(related.some((item) => item.slug === featured.lead.slug), false);

  const hash = buildBlogHash(featured.lead.slug);
  assert.deepEqual(parseHashRoute(hash), { view: 'article', slug: featured.lead.slug });
  assert.deepEqual(parseHashRoute(''), { view: 'home', slug: null });

  const merged = mergeBlogArticles(
    [
      {
        slug: 'bai-admin-moi',
        title: 'Bài mới từ Admin',
        category: 'tu-vi',
        categoryLabel: 'Tử Vi Đẩu Số',
        excerpt: 'Mới',
        sections: [{ heading: '1. Mở', paragraphs: ['Test'] }],
      },
      {
        slug: featured.lead.slug,
        title: 'Bản cập nhật từ Admin',
        category: featured.lead.category,
        categoryLabel: featured.lead.categoryLabel,
        excerpt: 'Override',
        sections: [{ heading: '1. Mới', paragraphs: ['Updated'] }],
      },
    ],
    BLOG_ARTICLES,
  );
  assert.equal(merged[0].slug, 'bai-admin-moi');
  assert.equal(merged.filter((a) => a.slug === featured.lead.slug).length, 1);
  assert.equal(merged.find((a) => a.slug === featured.lead.slug).title, 'Bản cập nhật từ Admin');
});

test('Tết 2027 hub route and seasonal articles are wired correctly', async () => {
  assert.deepEqual(parseHashRoute('#tet-2027'), { view: 'tet', slug: null });
  const { TET_ARTICLES, TET_CATEGORY } = await import('../src/data/tetArticles.js');
  assert.ok(BLOG_CATEGORIES.some((c) => c.id === TET_CATEGORY.id));
  assert.ok(TET_ARTICLES.length >= 6);
  for (const article of TET_ARTICLES) {
    assert.equal(article.category, 'tet-2027');
    assert.ok(BLOG_ARTICLES.some((a) => a.slug === article.slug), `${article.slug} merged into BLOG_ARTICLES`);
    assert.ok(article.keyTakeaways.length >= 3);
  }
  const overview = TET_ARTICLES.find((a) => a.slug === 'tong-quan-nam-dinh-mui-2027-thien-ha-thuy');
  assert.match(overview.excerpt, /06\/02\/2027/);
});
