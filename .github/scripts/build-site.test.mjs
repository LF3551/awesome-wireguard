import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDataset, repoOf } from './build-data.mjs';
import { compact, datasetJsonLd, esc, renderPage, since, sitemapXml } from './build-site.mjs';

const README = `# Awesome WireGuard

## Contents

- [Mesh VPNs](#mesh-vpns)

## Mesh VPNs

- [Headscale](https://github.com/juanfont/headscale) - Self-hosted Tailscale control server.
- [Docs <b>](https://example.com/docs) - Guide with <script>.

## Inactive projects

- [Old](https://github.com/someone/old) - Old project.

## FAQ

- [Not a project](https://example.com/faq) - Text.
`;
const fake = async (repo) => ({ repo, stars: repo.endsWith('headscale') ? 46616 : 3, forks: 1, pushedAt: '2026-12-01T00:00:00Z', archived: false, language: 'Go', license: 'BSD-3-Clause', topics: [] });

test('repoOf: only repository URLs on GitHub', () => {
  assert.equal(repoOf('https://github.com/juanfont/headscale'), 'juanfont/headscale');
  assert.equal(repoOf('https://github.com/a/b.git/'), 'a/b');
  assert.equal(repoOf('https://github.com/a/b/tree/main/docs'), null);
  assert.equal(repoOf('https://example.com/a/b'), null);
});

test('buildDataset: projects with GitHub data; list sections that are not projects left out', async () => {
  const d = await buildDataset(README, fake);
  assert.deepEqual(d.projects.map((p) => p.name), ['Headscale', 'Docs <b>', 'Old']);
  assert.equal(d.githubRepos, 2);
  assert.equal(d.totalStars, 46619);
  assert.equal(d.projects[2].inactive, true);
  assert.equal(d.projects[1].github, null);
});

test('renderPage: escaped text, live data, and the page tool', async () => {
  const d = await buildDataset(README, fake);
  d.generatedAt = '2026-12-08T06:00:00Z';
  const html = renderPage(d);
  assert.match(html, /Docs &lt;b&gt;/);
  assert.doesNotMatch(html, /Guide with <script>/);
  assert.match(html, /★ 47k/);
  assert.match(html, /updated 7 days ago/);
  assert.match(html, /toolname="search_projects"/);
  assert.match(html, /rel="noopener">Headscale</, 'plain links, no nofollow');
});

test('helpers', () => {
  assert.equal(compact(46616), '47k');
  assert.equal(compact(2750), '2.8k');
  assert.equal(compact(999), '999');
  const now = Date.parse('2026-12-08T00:00:00Z');
  assert.equal(since('2026-12-08T00:00:00Z', now), 'today');
  assert.equal(since('2026-11-20T00:00:00Z', now), '18 days ago');
  assert.equal(since('2026-10-01T00:00:00Z', now), '2 months ago');
  assert.equal(since('2024-01-01T00:00:00Z', now), '3 years ago');
  const json = JSON.parse(datasetJsonLd({ count: 1, githubRepos: 1, generatedAt: '2026-12-08T00:00:00Z' }));
  assert.equal(json.creator.name, 'Aleksei Aleinikov');
  assert.match(sitemapXml({ generatedAt: '2026-12-08T00:00:00Z' }), /2026-12-08/);
  assert.equal(esc('"<>'), '&quot;&lt;&gt;');
});
