import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PRACTICES } from '../src/data/practicesData.js';
import { ARTICLES } from '../src/data/articlesData.js';

const demoRoot = path.resolve(import.meta.dirname, '..');

test('index.html contains canonical, robots, Open Graph, Twitter Card, and valid JSON-LD', () => {
  const html = fs.readFileSync(path.join(demoRoot, 'index.html'), 'utf8');
  assert.match(html, /<link\s+rel="canonical"\s+href="https:\/\/huyenhocapp\.com\/demo\/"/);
  assert.match(html, /<meta\s+name="robots"\s+content="index,\s*follow"/);
  assert.match(html, /<meta\s+property="og:title"/);
  assert.match(html, /<meta\s+property="og:image"\s+content="https:\/\/huyenhocapp\.com\/demo\/images\/hero-vifc\.jpg"/);
  assert.match(html, /<meta\s+name="twitter:card"\s+content="summary_large_image"/);

  const jsonLdMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLdMatch, 'Missing JSON-LD script in index.html');
  const parsed = JSON.parse(jsonLdMatch[1]);
  assert.equal(parsed['@type'], 'LegalService');
  assert.equal(parsed.name, 'MIT Counsel');
});

test('sitemap.xml includes all core routes, practices, articles, and Firm Profile PDF', () => {
  const sitemap = fs.readFileSync(path.join(demoRoot, 'public/sitemap.xml'), 'utf8');
  const expected = [
    'https://huyenhocapp.com/demo/',
    'https://huyenhocapp.com/demo/firm',
    'https://huyenhocapp.com/demo/expertise',
    'https://huyenhocapp.com/demo/insights',
    'https://huyenhocapp.com/demo/activities',
    'https://huyenhocapp.com/demo/profile',
    'https://huyenhocapp.com/demo/contact',
    'https://huyenhocapp.com/demo/docs/MIT-Counsel-Firm-Profile-2026.pdf',
    ...PRACTICES.map((p) => `https://huyenhocapp.com/demo/expertise/${p.slug}`),
    ...ARTICLES.map((a) => `https://huyenhocapp.com/demo/insights/${a.slug}`),
  ];

  for (const url of expected) {
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), `Missing URL in sitemap.xml: ${url}`);
  }
});

test('robots.txt allows crawling and points to sitemap.xml', () => {
  const robots = fs.readFileSync(path.join(demoRoot, 'public/robots.txt'), 'utf8');
  assert.match(robots, /User-agent:\s*\*/);
  assert.match(robots, /Allow:\s*\//);
  assert.match(robots, /Sitemap:\s*https:\/\/huyenhocapp\.com\/demo\/sitemap\.xml/);
});
