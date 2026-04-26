// project detail

const root  = document.getElementById('detail-root');
const navEl = document.getElementById('nav');

const escapeHtml = (s) => String(s || '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

document.getElementById('year').textContent = new Date().getFullYear();

function getId() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  return parts[parts.length - 1];
}

async function loadSite() {
  try {
    const r = await fetch('/api/site');
    const s = await r.json();
    document.getElementById('nav-name').textContent  = s.siteName || 'Portfolio';
    const footEl = document.getElementById('foot-name');
    if (footEl) footEl.textContent = s.ownerName || s.siteName || 'Portfolio';
    const brandPhoto = s.photos && s.photos.brand;
    if (brandPhoto) {
      document.querySelectorAll('.brand-mark').forEach(mark => {
        const svg = mark.querySelector('svg');
        if (svg) svg.style.display = 'none';
        let img = mark.querySelector('img');
        if (!img) {
          img = document.createElement('img');
          img.alt = '';
          mark.appendChild(img);
        }
        img.src = brandPhoto;
      });
    }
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
        <div class="ic-circle">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="#b56e64" stroke-width="1.6"/>
            <path d="M9 9l6 6M15 9l-6 6" stroke="#b56e64" stroke-width="1.6" stroke-linecap="round"/>
          </svg>
        </div>
        <h3>${escapeHtml(e.message)}</h3>
        <p>This project may have been removed. <a href="/" style="color:var(--rose); border-bottom:1px solid currentColor">Go home</a>.</p>
      </div>`;
  }
}

// pattern of sizes for the detail image grid
function gridSize(i, total) {
  if (total === 1) return 'span-6';
  if (total === 2) return 'span-3';
  // pattern repeats every 5 images, varied
  const pat = ['span-4', 'span-2', 'span-2', 'span-4', 'span-3'];
  return pat[i % pat.length];
}

function render(p) {
  const all = (p.images && p.images.length) ? p.images : [];
  const hero = all[0];
  const rest = all.slice(1);

  const heroHtml = hero
    ? `<div class="detail-hero-img reveal" onclick="openLightbox('${escapeHtml(hero)}')">
         <img src="${escapeHtml(hero)}" alt="${escapeHtml(p.title)}"/>
       </div>`
    : `<div class="detail-hero-img reveal">
         <div class="ph">
           <svg width="80" height="80" viewBox="0 0 24 24" fill="none" aria-hidden="true">
             <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.4"/>
             <circle cx="9" cy="11" r="1.6" fill="currentColor"/>
             <path d="M3 17l5-5 4 4 3-3 6 6" stroke="currentColor" stroke-width="1.4" fill="none"/>
           </svg>
         </div>
       </div>`;

  const metaRows = [];
  if (p.teacher)  metaRows.push({ label: 'Teacher',  value: p.teacher,  icon: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M3 7l9-4 9 4-9 4-9-4z" stroke="currentColor" stroke-width="1.5"/><path d="M7 9.5V14c0 1.6 2.7 3 5 3s5-1.4 5-3V9.5" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>` });
  if (p.category) metaRows.push({ label: 'Category', value: p.category, icon: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" fill="currentColor"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>` });
  if (p.year)     metaRows.push({ label: 'Year',     value: p.year,     icon: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none"><rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M4 10h16M9 3v4M15 3v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>` });
  metaRows.push({ label: 'Photos', value: String(all.length), icon: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="14" height="11" rx="1.5" stroke="currentColor" stroke-width="1.6"/><rect x="7" y="9" width="14" height="11" rx="1.5" stroke="currentColor" stroke-width="1.6"/></svg>` });

  const blurb = p.description ? p.description.split(/\n\n|\.\s/).slice(0, 1).join('') + (p.description.length > 100 ? '…' : '') : '';

  root.innerHTML = `
    <div class="detail-title-grid">
      <div class="reveal">
        <div class="eyebrow" style="margin-bottom:18px"><span class="dot"></span>${escapeHtml(p.category || 'Project')}</div>
        <h1>${escapeHtml(p.title)}</h1>
        ${blurb ? `<p class="blurb" style="margin-top:18px; max-width:520px">${escapeHtml(blurb)}</p>` : ''}
      </div>
      <div class="meta-card reveal delay-1">
        ${metaRows.map(m => `
          <div class="row">
            <span class="key">${m.icon} ${escapeHtml(m.label)}</span>
            <span class="val">${escapeHtml(m.value)}</span>
          </div>`).join('')}
      </div>
    </div>

    ${heroHtml}

    ${p.description ? `
      <div class="story reveal">
        <div class="label"><span class="dot" style="width:6px;height:6px;border-radius:50%;background:var(--rose);display:inline-block"></span>The story</div>
        <p>${escapeHtml(p.description)}</p>
      </div>` : ''}

    ${rest.length ? `
      <div class="detail-grid">
        ${rest.map((img, i) => `
          <div class="gi ${gridSize(i, rest.length)} reveal" style="transition-delay:${(i % 4) * 60}ms" onclick="openLightbox('${escapeHtml(img)}')">
            <img src="${escapeHtml(img)}" alt="" loading="lazy"/>
          </div>`).join('')}
      </div>` : ''}

    <div style="text-align:center; margin: 40px 0 30px">
      <a href="/#work" class="btn btn-ghost">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M19 12H5M11 18l-6-6 6-6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        See more projects
      </a>
    </div>
  `;

  observeReveals();
}

window.openLightbox = function(src) {
  document.getElementById('lightbox-img').src = src;
  document.getElementById('lightbox').classList.add('open');
  document.body.style.overflow = 'hidden';
};
window.closeLightbox = function(e) {
  if (e && e.target.tagName === 'IMG' && e.target.id === 'lightbox-img') return;
  document.getElementById('lightbox').classList.remove('open');
  document.body.style.overflow = '';
};
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

let observer;
function observeReveals() {
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          observer.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  }
  document.querySelectorAll('.reveal:not(.in)').forEach(el => observer.observe(el));
}

window.addEventListener('scroll', () => {
  if (window.scrollY > 12) navEl.classList.add('scrolled');
  else navEl.classList.remove('scrolled');
}, { passive: true });

loadSite();
loadProject();
