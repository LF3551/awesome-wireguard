// Search, filters and sorting for the showcase, and its WebMCP tool. Data comes from
// projects.json; text from the list is only ever set with textContent.
(() => {
  const form = document.getElementById('search');
  const { query, section, sort } = form.elements;
  const status = document.getElementById('status');
  const rows = [...document.querySelectorAll('.project')];
  const groups = [...document.querySelectorAll('.group:not(.is-flat)')];
  const flat = document.getElementById('flat');
  const homes = new Map(rows.map((row) => [row, row.parentElement]));

  function apply() {
    const words = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const only = section.value;
    const order = sort.value;
    let shown = 0;
    for (const row of rows) {
      const match = (!only || row.dataset.section === only) && words.every((w) => row.dataset.search.includes(w));
      row.hidden = !match;
      if (match) shown++;
    }
    if (order === 'list') {
      // Back to the list's sections, in the list's order.
      for (const row of [...rows].sort((a, b) => a.dataset.order - b.dataset.order)) homes.get(row).appendChild(row);
      flat.hidden = true;
      for (const group of groups) group.hidden = !group.querySelector('.project:not([hidden])');
    } else {
      const key = order === 'stars' ? 'stars' : 'pushed';
      const list = flat.querySelector('ul');
      for (const row of [...rows].sort((a, b) => Number(b.dataset[key]) - Number(a.dataset[key]))) list.appendChild(row);
      for (const group of groups) group.hidden = true;
      flat.hidden = false;
      flat.querySelector('h2').textContent = order === 'stars' ? 'Most stars' : 'Recently updated';
    }
    status.textContent = shown === rows.length ? `${rows.length} projects` : `${shown} of ${rows.length} projects`;
    const params = new URLSearchParams();
    if (query.value.trim()) params.set('q', query.value.trim());
    if (only) params.set('section', only);
    if (order !== 'list') params.set('sort', order);
    history.replaceState(null, '', params.size ? `?${params}` : location.pathname);
  }

  const initial = new URLSearchParams(location.search);
  query.value = initial.get('q') || '';
  section.value = initial.get('section') || '';
  sort.value = ['stars', 'pushed'].includes(initial.get('sort')) ? initial.get('sort') : 'list';
  query.addEventListener('input', apply);
  section.addEventListener('change', apply);
  sort.addEventListener('change', apply);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    apply();
    if (event.agentInvoked && typeof event.respondWith === 'function') {
      const criteria = { query: query.value, section: section.value, sort: sort.value === 'pushed' ? 'updated' : sort.value };
      event.respondWith(data.then((d) => JSON.stringify(searchProjects(d, criteria))));
    }
  });
  if (query.value || section.value || sort.value !== 'list') apply();

  // --- WebMCP: agents can search the list ---
  const data = fetch('projects.json').then((r) => r.json());
  function searchProjects(d, { query: q = '', section: sec = '', sort: by = 'stars', limit = 20 } = {}) {
    const words = String(q).toLowerCase().split(/\s+/).filter(Boolean);
    const found = d.projects.filter((p) => (!sec || p.section === sec) && words.every((w) =>
      [p.name, p.description, p.section, p.github?.language, ...(p.github?.topics || [])].filter(Boolean).join(' ').toLowerCase().includes(w)));
    if (by === 'stars') found.sort((a, b) => (b.github?.stars ?? -1) - (a.github?.stars ?? -1));
    if (by === 'updated') found.sort((a, b) => new Date(b.github?.pushedAt || 0) - new Date(a.github?.pushedAt || 0));
    return found.slice(0, Math.min(Number(limit) || 20, 50)).map((p) => ({
      name: p.name, url: p.url, section: p.section, description: p.description,
      stars: p.github?.stars ?? null, lastCommit: p.github?.pushedAt ?? null, archived: p.github?.archived ?? false, inactive: p.inactive,
    }));
  }
  const tool = {
    name: 'search_projects',
    description: 'Search a curated list of WireGuard and Tailscale projects (mesh VPNs, Headscale, servers and web UIs, clients, libraries, guides) by words in the name, description, language or topics. Returns each project with its URL, section, GitHub stars and last commit.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Words to match, for example "headscale web ui" or "rust".' },
        section: { type: 'string', description: 'Limit to one section of the list, for example "Self-hosted servers and web UIs".' },
        sort: { type: 'string', enum: ['stars', 'updated', 'list'], description: 'Order of the results (default: stars).' },
        limit: { type: 'number', description: 'At most this many results (default 20, max 50).' },
      },
    },
    execute: async (args = {}) => ({ content: [{ type: 'text', text: JSON.stringify(searchProjects(await data, args)) }] }),
  };
  const mc = document.modelContext || navigator.modelContext;
  if (mc && typeof mc.registerTool === 'function') mc.registerTool(tool);
  else if (mc && typeof mc.provideContext === 'function') mc.provideContext({ tools: [tool] });
})();
