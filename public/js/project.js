// single-project page

const root = document.getElementById('detail-root');

const escapeHtml = (s) => String(s || '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function getId() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  return parts[parts.length - 1];
}

async function loadSite() {
  try {
    const r = await fetch('/api/site');
    const s = await r.json();
    document.getElementById('nav-name').textContent = s.siteName || 'Portfolio';
    document.getElementById('foot-name').textContent = s.ownerName || s.siteName || 'Portfolio';
  } catch (e) {}
}

async function loadProject() {
  const id = getId();
  try {
    const r = await fetch('/api/projects/' + encodeURIComponent(id));
    if (!r.ok) throw new Error('Project not found');
    const p = await r.json();
    document.title = p.title + ' · Portfolio';
    render(p);
  } catch (e) {
    root.innerHTML = `
      <div class="empty">
        <h3>${escapeHtml(e.message)}</h3>
        <p>The project may have been removed. <a href="/" style="color:var(--rose)">Go home</a>.</p>
      </div>`;
  }
}

function render(p) {
  const images = (p.images && p.images.length) ? p.images : [];

  const mainHtml = images.length
    ? `<div class="main"><img id="main-img" src="${escapeHtml(images[0])}" alt="${escapeHtml(p.title)}" onclick="openLightbox(this.src)" style="cursor:zoom-in" /></div>`
    : `<div class="main" style="display:grid;place-items:center;color:var(--ink-mute)">
         <svg width="80" height="80" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.4"/><circle cx="9" cy="11" r="1.6" fill="currentColor"/><path d="M3 17l5-5 4 4 3-3 6 6" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>
       </div>`;

  const thumbsHtml = images.length > 1
    ? `<div class="thumbs">${images.map((img, i) =>
         `<div class="thumb ${i === 0 ? 'active' : ''}" data-src="${escapeHtml(img)}" onclick="selectThumb(this)">
            <img src="${escapeHtml(img)}" alt="" loading="lazy" />
          </div>`).join('')}</div>`
    : '';

  const metaRows = [
    p.teacher ? { label: 'Teacher', value: p.teacher, icon: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M3 7l9-4 9 4-9 4-9-4z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 9.5V14c0 1.6 2.7 3 5 3s5-1.4 5-3V9.5" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>` } : null,
    p.category ? { label: 'Category', value: p.category, icon: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" fill="currentColor"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>` } : null,
    p.year ? { label: 'Year', value: p.year, icon: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M4 10h16M9 3v4M15 3v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>` } : null,
    { label: 'Photos', value: String(images.length), icon: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="14" height="11" rx="1.5" stroke="currentColor" stroke-width="1.6"/><rect x="7" y="9" width="14" height="11" rx="1.5" stroke="currentColor" stroke-width="1.6"/></svg>` }
  ].filter(Boolean);

  root.innerHTML = `
    <div class="detail-title">
      <div>
        <span class="hero-eyebrow" style="margin-bottom:18px">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" fill="#c98a82"/></svg>
          Project
        </span>
        <h1>${escapeHtml(p.title)}</h1>
      </div>
      <div class="detail-meta-list">
        ${metaRows.map(m => `
          <div class="row">
            <span class="key">${m.icon} ${escapeHtml(m.label)}</span>
            <span class="val">${escapeHtml(m.value)}</span>
          </div>`).join('')}
      </div>
    </div>

    <div class="gallery-strip">
      ${mainHtml}
      ${thumbsHtml}
    </div>

    ${p.description ? `
      <div class="description-card">
        <h3>The story</h3>
        <p>${escapeHtml(p.description)}</p>
      </div>` : ''}

    <div style="text-align:center; margin: 50px 0 30px">
      <a href="/#work" class="btn btn-ghost">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M19 12H5M11 18l-6-6 6-6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
        See more projects
      </a>
    </div>
  `;
}

function selectThumb(el) {
  document.querySelectorAll('.thumb').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  const src = el.getAttribute('data-src');
  const main = document.getElementById('main-img');
  if (main) main.src = src;
}

function openLightbox(src) {
  const lb = document.getElementById('lightbox');
  document.getElementById('lightbox-img').src = src;
  lb.classList.add('open');
}
function closeLightbox() {
  document.getElementById('lightbox').classList.remove('open');
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

loadSite();
loadProject();
