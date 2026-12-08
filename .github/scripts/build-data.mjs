// Builds projects.json: every entry of the list with live data from GitHub for repositories
// (stars, forks, last push, language, license, archived). Run weekly and after list changes.
//   GITHUB_TOKEN=... node .github/scripts/build-data.mjs [projects.json]
import { readFileSync, writeFileSync } from 'node:fs';
import { parseEntries } from './validate-pr.mjs';

// Sections that describe the list rather than list projects.
export const NOT_PROJECTS = new Set(['Contents', 'Choosing a tool', 'Use the data', 'FAQ', 'Contributing']);
export const repoOf = (url) => {
  const m = /^https:\/\/github\.com\/([^/]+)\/([^/#?]+?)(?:\.git)?\/?$/i.exec(url);
  return m ? `${m[1]}/${m[2]}` : null;
};

async function github(repo) {
  const res = await fetch(`https://api.github.com/repos/${repo}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'awesome-wireguard-data',
      ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
    },
  });
  if (!res.ok) return { error: `HTTP ${res.status}` };
  const r = await res.json();
  return {
    repo: r.full_name,
    stars: r.stargazers_count,
    forks: r.forks_count,
    pushedAt: r.pushed_at,
    archived: r.archived,
    language: r.language,
    license: r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : null,
    topics: (r.topics || []).slice(0, 8),
  };
}

export async function buildDataset(readme, fetchRepo = github) {
  const entries = parseEntries(readme).filter((e) => !NOT_PROJECTS.has(e.section));
  const projects = [];
  for (let i = 0; i < entries.length; i += 8) {
    const batch = entries.slice(i, i + 8);
    projects.push(...await Promise.all(batch.map(async (e) => {
      const repo = repoOf(e.url);
      return {
        name: e.name,
        url: e.url,
        section: e.section,
        description: e.desc,
        inactive: e.section === 'Inactive projects',
        github: repo ? await fetchRepo(repo) : null,
      };
    })));
  }
  const stars = projects.reduce((n, p) => n + (p.github?.stars || 0), 0);
  return {
    source: 'https://github.com/LF3551/awesome-wireguard',
    generatedAt: new Date().toISOString(),
    count: projects.length,
    active: projects.filter((p) => !p.inactive).length,
    githubRepos: projects.filter((p) => p.github && !p.github.error).length,
    totalStars: stars,
    sections: [...new Set(projects.map((p) => p.section))],
    projects,
  };
}

if (process.argv[1] && process.argv[1].endsWith('build-data.mjs')) {
  const data = await buildDataset(readFileSync('README.md', 'utf8'));
  writeFileSync(process.argv[2] || 'projects.json', `${JSON.stringify(data, null, 2)}\n`);
  console.log(`${data.count} projects, ${data.githubRepos} on GitHub, ${data.totalStars} stars`);
}
