// gallery + site config loader

const galleryEl = document.getElementById('gallery');

const escapeHtml = (s) => String(s || '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

async function loadSite() {
  try {
    const r = await fetch('/api/site');
    const s = await r.json();
    document.title = (s.siteName || 'Portfolio') + ' · ' + (s.ownerName || '');
    document.getElementById('nav-name').textContent = s.siteName || 'Portfolio';
    document.getElementById('foot-name').textContent = s.ownerName || s.siteName || 'Portfolio';
    if (s.tagline) document.getElementById('hero-tag').textContent = s.tagline;
    if (s.about)   document.getElementById('about-text').textContent = s.about;
  } catch (e) { /* keep defaults */ }
}

async function loadProjects() {
  try {
    const r = await fetch('/api/projects');
    const projects = await r.json();
    document.getElementById('stat-projects').textContent = projects.length;
    renderGallery(projects);
  } catch (e) {
    galleryEl.innerHTML = `<div class="empty"><h3>Couldn't load projects</h3><p>${escapeHtml(e.message)}</p></div>`;
  }
}

function renderGallery(projects) {
  if (!projects.length) {
    galleryEl.innerHTML = `
      <div class="empty" style="grid-column:1 / -1">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="#d8c5ad" stroke-width="1.6"/>
          <circle cx="9" cy="11" r="1.6" fill="#d8c5ad"/>
          <path d="M3 17l5-5 4 4 3-3 6 6" stroke="#d8c5ad" stroke-width="1.6" fill="none"/>
        </svg>
        <h3>Nothing here yet</h3>
        <p>Add your first project from the <a href="/admin" style="color:var(--rose)">admin panel</a>.</p>
      </div>`;
    return;
  }

  galleryEl.innerHTML = projects.map((p) => {
    const cover = p.images && p.images[0];
    const coverHtml = cover
      ? `<img src="${escapeHtml(cover)}" alt="${escapeHtml(p.title)}" loading="lazy" />`
      : `<div class="placeholder">
           <svg width="56" height="56" viewBox="0 0 24 24" fill="none">
             <rect x="3" y="5" width="18" height="14" rx="2" stroke="#fff" stroke-width="1.4"/>
             <circle cx="9" cy="11" r="1.6" fill="#fff"/>
             <path d="M3 17l5-5 4 4 3-3 6 6" stroke="#fff" stroke-width="1.4" fill="none"/>
           </svg>
         </div>`;
    const count = (p.images || []).length;
    const meta = [p.category, p.year].filter(Boolean).join(' · ');
    return `
      <a href="/project/${p.id}" class="card">
        <div class="card-cover">
          ${coverHtml}
          ${p.category ? `<span class="badge">${escapeHtml(p.category)}</span>` : ''}
          ${count > 1 ? `
            <span class="photo-count">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="14" height="11" rx="1.5" stroke="currentColor" stroke-width="1.6"/><rect x="7" y="9" width="14" height="11" rx="1.5" stroke="currentColor" stroke-width="1.6" fill="#fff"/></svg>
              ${count}
            </span>` : ''}
        </div>
        <div class="card-body">
          <h3>${escapeHtml(p.title)}</h3>
          ${meta ? `<div class="meta">${escapeHtml(meta)}</div>` : ''}
          ${p.teacher ? `<div class="meta">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M3 7l9-4 9 4-9 4-9-4z" stroke="#9a857c" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 9.5V14c0 1.6 2.7 3 5 3s5-1.4 5-3V9.5" stroke="#9a857c" stroke-width="1.5" fill="none"/></svg>
            ${escapeHtml(p.teacher)}
          </div>` : ''}
          <div class="arrow">
            view project
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </div>
        </div>
      </a>`;
  }).join('');
}

loadSite();
loadProjects();
