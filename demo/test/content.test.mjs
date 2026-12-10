import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ACTIVITIES, FIRM_INFO, NEWS_EVENTS } from '../src/data/firmData.js';
import { PRACTICES } from '../src/data/practicesData.js';
import { ARTICLES } from '../src/data/articlesData.js';

const publicDir = path.resolve(import.meta.dirname, '../public');

test('all referenced firm, activity, news, video, and PDF assets exist in public/', () => {
  const paths = [
    FIRM_INFO.emblemImage,
    FIRM_INFO.heroImage,
    FIRM_INFO.videoUrl,
    FIRM_INFO.pdfUrl,
    'images/managing-partner-wilson.jpg',
    ...ACTIVITIES.map((a) => a.image),
    ...NEWS_EVENTS.map((n) => n.image),
    ...ARTICLES.map((a) => a.coverImage),
  ];

  for (const rel of paths) {
    const full = path.join(publicDir, rel);
    assert.ok(fs.existsSync(full), `Missing asset: ${rel}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 1000, `Asset too small/empty: ${rel}`);
  }
});

test('practice areas have unique slugs and structured services', () => {
  assert.ok(PRACTICES.length >= 12);
  const slugs = new Set();
  for (const p of PRACTICES) {
    assert.ok(p.slug && !slugs.has(p.slug), `Duplicate or empty slug: ${p.slug}`);
    slugs.add(p.slug);
    assert.ok(p.groups.length > 0, `Practice missing service groups: ${p.slug}`);
    assert.ok(p.pdfPage >= 1 && p.pdfPage <= 36, `Invalid PDF page for ${p.slug}`);
  }
  assert.equal(PRACTICES.filter((p) => p.featured).length, 6);
});

test('articles have valid slugs, takeaways, sections, and PDF page references', () => {
  assert.ok(ARTICLES.length >= 8);
  const slugs = new Set();
  for (const art of ARTICLES) {
    assert.ok(art.slug && !slugs.has(art.slug), `Duplicate or empty article slug: ${art.slug}`);
    slugs.add(art.slug);
    assert.ok(art.keyTakeaways.length >= 2, `Article missing key takeaways: ${art.slug}`);
    assert.ok(art.sections.length >= 2, `Article missing sections: ${art.slug}`);
    assert.ok(art.pdfPageRef >= 1 && art.pdfPageRef <= 36, `Invalid PDF ref for ${art.slug}`);
  }
});
