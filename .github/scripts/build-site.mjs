// Builds the showcase (GitHub Pages) from projects.json (build-data.mjs):
//   _site/index.html    every project with its GitHub data, pre-rendered (works without JavaScript)
//   _site/projects.json the open dataset, _site/sitemap.xml, app.js, style.css
// Names and descriptions come from the README and GitHub: everything is escaped.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const OUT = path.join(ROOT, '_site');
const REPO = 'https://github.com/LF3551/awesome-wireguard';
const PAGES = 'https://lf3551.github.io/awesome-wireguard/';
const AUTHOR = { '@type': 'Person', name: 'Aleksei Aleinikov', url: 'https://www.alekseialeinikov.com', sameAs: ['https://github.com/LF3551'] };

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const compact = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}k` : String(n));
const day = 86400000;

// "updated 3 days ago" style, relative to the data's date, so the page reads the same all week.
export function since(iso, now) {
  const days = Math.max(0, Math.round((now - new Date(iso)) / day));
  if (days < 1) return 'today';
  if (days < 45) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.round(days / 30);
  if (months < 18) return `${months} months ago`;
  return `${Math.round(days / 365)} years ago`;
}

export function datasetJsonLd(data) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'Awesome WireGuard: WireGuard and Tailscale projects with live GitHub data',
    description: `${data.count} WireGuard and Tailscale tools, servers, clients, libraries and guides, checked weekly, with GitHub stars, last commit, language and license for ${data.githubRepos} repositories.`,
    url: PAGES,
    sameAs: REPO,
    license: 'https://opensource.org/licenses/MIT',
    isAccessibleForFree: true,
    keywords: ['WireGuard', 'Tailscale', 'Headscale', 'VPN', 'mesh VPN', 'self-hosted', 'zero trust'],
    creator: AUTHOR,
    maintainer: AUTHOR,
    dateModified: data.generatedAt,
    distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${PAGES}projects.json` }],
  }).replace(/</g, '\\u003c');
}

export const sitemapXml = (data) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${PAGES}</loc><lastmod>${data.generatedAt.slice(0, 10)}</lastmod></url>\n</urlset>\n`;

function row(p, index, now) {
  const g = p.github && !p.github.error ? p.github : null;
  const search = [p.name, p.description, p.section, g?.language, ...(g?.topics || [])].filter(Boolean).join(' ').toLowerCase();
  const facts = [];
  if (g) {
    facts.push(`<span class="stars" title="GitHub stars">★ ${compact(g.stars)}</span>`);
    facts.push(`<span title="Last commit">updated ${esc(since(g.pushedAt, now))}</span>`);
    if (g.language) facts.push(`<span>${esc(g.language)}</span>`);
    if (g.license) facts.push(`<span>${esc(g.license)}</span>`);
  }
  if (g?.archived) facts.push('<span class="flag">archived</span>');
  else if (p.inactive) facts.push('<span class="flag">inactive</span>');
  return `<li class="project" data-section="${esc(p.section)}" data-search="${esc(search)}" data-order="${index}" data-stars="${g?.stars ?? -1}" data-pushed="${g ? new Date(g.pushedAt).getTime() : 0}">
  <a class="name" href="${esc(p.url)}" rel="noopener">${esc(p.name)}</a>
  <p class="desc">${esc(p.description)}</p>
  ${facts.length ? `<p class="facts">${facts.join('')}</p>` : ''}
</li>`;
}

// The star count is read once at build time; without it the button just has no number.
export async function fetchStars(repoUrl, token = process.env.GITHUB_TOKEN) {
  try {
    const api = repoUrl.replace('https://github.com/', 'https://api.github.com/repos/');
    const res = await fetch(api, { headers: { accept: 'application/vnd.github+json', ...(token ? { authorization: `Bearer ${token}` } : {}) } });
    if (!res.ok) return null;
    const count = (await res.json()).stargazers_count;
    return Number.isInteger(count) ? count : null;
  } catch {
    return null;
  }
}

export function renderPage(data, { stars = null } = {}) {
  const now = new Date(data.generatedAt).getTime();
  const sections = data.sections;
  const updatedThisMonth = data.projects.filter((p) => p.github?.pushedAt && now - new Date(p.github.pushedAt) < 31 * day).length;
  const date = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(now);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Awesome WireGuard: ${data.count} WireGuard and Tailscale tools, sorted by stars and activity</title>
<meta name="description" content="Search ${data.count} WireGuard and Tailscale projects: mesh VPNs, Headscale, self-hosted servers and web UIs, clients, libraries and guides. Sort by GitHub stars or recent activity; links checked weekly.">
<meta name="author" content="Aleksei Aleinikov">
<link rel="canonical" href="${PAGES}">
<meta property="og:title" content="Awesome WireGuard">
<meta property="og:description" content="${data.count} WireGuard and Tailscale projects with live GitHub data, checked weekly.">
<link rel="stylesheet" href="style.css">
<script type="application/ld+json">${datasetJsonLd(data)}</script>
</head>
<body>
<header class="top">
  <div class="wrap">
    <p class="crumb"><a href="${REPO}">LF3551/awesome-wireguard</a></p>
    <h1>Awesome WireGuard</h1>
    <p class="intro">WireGuard and Tailscale tools you can actually use: mesh VPNs, Headscale, self-hosted servers with web UIs, clients, libraries, deployment and guides. Links are checked every week; GitHub data is refreshed with them.</p>
    <dl class="figures">
      <div><dt>Projects</dt><dd>${data.count}</dd></div>
      <div><dt>GitHub stars between them</dt><dd>${compact(data.totalStars)}</dd></div>
      <div><dt>Updated in the last month</dt><dd>${updatedThisMonth}</dd></div>
      <div><dt>Data from</dt><dd><time datetime="${esc(data.generatedAt)}">${date}</time></dd></div>
    </dl>
    <p class="actions">
      <a class="button" href="${REPO}">Star the list on GitHub${Number.isInteger(stars) ? ` · ★ ${stars.toLocaleString('en-US')}` : ''}</a>
      <a class="button is-quiet" href="projects.json" download>Download projects.json</a>
      <a class="button is-quiet" href="${REPO}/blob/main/CONTRIBUTING.md">Add your project</a>
    </p>
  </div>
</header>

<main class="wrap">
  <form id="search" class="search" role="search" toolname="search_projects" tooldescription="Search WireGuard and Tailscale projects by name, description, language or topic, optionally within one section.">
    <label class="field">
      <span>Search</span>
      <input type="search" name="query" placeholder="headscale, web ui, kubernetes, rust…" autocomplete="off">
    </label>
    <label class="field">
      <span>Section</span>
      <select name="section">
        <option value="">All sections</option>
        ${sections.map((s) => `<option>${esc(s)}</option>`).join('')}
      </select>
    </label>
    <label class="field">
      <span>Sort</span>
      <select name="sort">
        <option value="list">As in the list</option>
        <option value="stars">Most stars</option>
        <option value="pushed">Recently updated</option>
      </select>
    </label>
  </form>
  <p class="status" id="status" aria-live="polite">${data.count} projects</p>

  ${sections.map((name) => `<section class="group" id="${slug(name)}" data-group="${esc(name)}">
    <h2>${esc(name)}</h2>
    <ul class="projects">${data.projects.map((p, i) => [p, i]).filter(([p]) => p.section === name).map(([p, i]) => row(p, i, now)).join('')}</ul>
  </section>`).join('')}
  <section class="group is-flat" hidden id="flat"><h2>All projects</h2><ul class="projects"></ul></section>
</main>

<section class="wrap cta" aria-labelledby="cta-title">
  <h2 id="cta-title">Found something useful?</h2>
  <p>A star on GitHub helps other people find this list. New entries and fixes are welcome too.</p>
  <p class="actions">
    <a class="button" href="${REPO}">Star on GitHub</a>
    <a class="button is-quiet" href="${REPO}/blob/main/CONTRIBUTING.md">Add an entry</a>
  </p>
</section>
<footer class="wrap foot">
  <p>Maintained by <a href="https://www.alekseialeinikov.com">Aleksei Aleinikov</a>. Built from <a href="${REPO}">the list on GitHub</a> and <a href="projects.json">its dataset</a> (MIT license). This page registers a WebMCP tool for AI agents, <code>search_projects</code>. More lists: <a href="https://lf3551.github.io/awesome-webmcp-sites/">Awesome WebMCP Sites</a>, <a href="https://github.com/LF3551/awesome-gcp">Awesome GCP</a>.</p>
</footer>
<script src="app.js" defer></script>
</body>
</html>
`;
}

if (process.argv[1] && process.argv[1].endsWith('build-site.mjs')) {
  const data = JSON.parse(readFileSync(process.argv[2] || 'projects.json', 'utf8'));
  mkdirSync(OUT, { recursive: true });
  writeFileSync(path.join(OUT, 'index.html'), renderPage(data, { stars: await fetchStars(REPO) }));
  writeFileSync(path.join(OUT, 'projects.json'), `${JSON.stringify(data, null, 2)}\n`);
  writeFileSync(path.join(OUT, 'sitemap.xml'), sitemapXml(data));
  for (const file of ['app.js', 'style.css']) copyFileSync(path.join(ROOT, 'site', file), path.join(OUT, file));
  writeFileSync(path.join(OUT, '.nojekyll'), '');
  console.log(`_site/ built: ${data.count} projects`);
}
