// gallery + site config + scroll polish

const bentoEl = document.getElementById('bento');
const navEl   = document.getElementById('nav');

const escapeHtml = (s) => String(s || '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Year
document.getElementById('year').textContent = new Date().getFullYear();

// Site config
async function loadSite() {
  try {
    const r = await fetch('/api/site');
    const s = await r.json();
    document.title = (s.siteName || 'Portfolio') + (s.ownerName ? ' · ' + s.ownerName : '');
    document.getElementById('nav-name').textContent  = s.siteName || 'Portfolio';
    document.getElementById('foot-name').textContent = s.ownerName || s.siteName || 'Portfolio';
    document.getElementById('foot-brand').textContent = s.siteName || 'Portfolio';
    if (s.tagline) document.getElementById('hero-tag').textContent = s.tagline;
    if (s.about)   document.getElementById('about-text').textContent = s.about;
    if (s.ownerName) document.getElementById('about-sig').textContent = '— ' + s.ownerName;
    applyPhotos(s.photos || {});
    applyContact(s.contact || {});
  } catch (e) {}
}

function applyContact(c) {
  // CTA button — only show if email is set, otherwise hide
  const cta = document.getElementById('cta-hello');
  if (cta) {
    if (c.email) {
      cta.href = 'mailto:' + c.email;
      cta.style.display = '';
    } else {
      cta.style.display = 'none';
    }
  }

  // Footer "Elsewhere" — render only the links that have values
  const wrap = document.getElementById('foot-elsewhere');
  if (!wrap) return;
  const links = [];
  if (c.email) {
    links.push(`<a href="mailto:${escapeHtml(c.email)}">Email</a>`);
  }
  if (c.instagram) {
    const handle = String(c.instagram).replace(/^@/, '');
    links.push(`<a href="https://instagram.com/${escapeHtml(handle)}" target="_blank" rel="noopener">Instagram</a>`);
  }
  if (c.arena) {
    const v = String(c.arena);
    const href = /^https?:\/\//i.test(v) ? v : 'https://www.are.na/' + v.replace(/^@/, '');
    links.push(`<a href="${escapeHtml(href)}" target="_blank" rel="noopener">Are.na</a>`);
  }
  wrap.innerHTML = links.length
    ? links.join('')
    : '<span class="muted small">Add socials in admin →</span>';
}

function applyPhotos(photos) {
  const heroEl = document.querySelector('.hero-portrait');
  if (heroEl) {
    const existing = heroEl.querySelector('.portrait-img');
    if (photos.hero) {
      if (existing) existing.src = photos.hero;
      else {
        const img = document.createElement('img');
        img.className = 'portrait-img';
        img.src = photos.hero;
        img.alt = '';
        heroEl.insertBefore(img, heroEl.firstChild);
      }
      const glyph = heroEl.querySelector('.glyph');
      if (glyph) glyph.style.display = 'none';
    } else if (existing) {
      existing.remove();
      const glyph = heroEl.querySelector('.glyph');
      if (glyph) glyph.style.display = '';
    }
  }
  const aboutEl = document.querySelector('.about-img');
  if (aboutEl) {
    const existing = aboutEl.querySelector('.portrait-img');
    if (photos.about) {
      if (existing) existing.src = photos.about;
      else {
        const img = document.createElement('img');
        img.className = 'portrait-img';
        img.src = photos.about;
        img.alt = '';
        aboutEl.insertBefore(img, aboutEl.firstChild);
      }
      const glyph = aboutEl.querySelector('.glyph');
      if (glyph) glyph.style.display = 'none';
    } else if (existing) {
      existing.remove();
      const glyph = aboutEl.querySelector('.glyph');
      if (glyph) glyph.style.display = '';
    }
  }
  document.querySelectorAll('.brand-mark').forEach(mark => {
    const svg = mark.querySelector('svg');
    let img = mark.querySelector('img');
    if (photos.brand) {
      if (svg) svg.style.display = 'none';
      if (!img) {
        img = document.createElement('img');
        img.alt = '';
        mark.appendChild(img);
      }
      img.src = photos.brand;
    } else {
      if (img) img.remove();
      if (svg) svg.style.display = '';
    }
  });
}

// Marquee
function buildMarquee() {
  const items = ['Editorial', 'Illustration', 'Print', 'Branding', 'Stories', 'Slow Design'];
  const star = `<svg class="star" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.5 7L22 11l-6 5 2 8-6-4-6 4 2-8-6-5 7.5-2z"/></svg>`;
  const block = items.map(t => `<span class="marquee-item">${t}${star}</span>`).join('');
  document.getElementById('marquee').innerHTML = block + block + block + block;
}

// Projects → bento
async function loadProjects() {
  try {
    const r = await fetch('/api/projects');
    const projects = await r.json();
    document.getElementById('stat-projects').textContent = String(projects.length).padStart(2, '0');
    renderBento(projects);
  } catch (e) {
    bentoEl.innerHTML = `<div class="empty"><h3>Couldn't load the work</h3><p>${escapeHtml(e.message)}</p></div>`;
  }
}

// Pattern of sizes for the bento grid (repeats)
function sizeFor(i) {
  const pattern = ['size-large', '', 'size-tall', 'size-wide', '', ''];
  return pattern[i % pattern.length];
}

function renderBento(projects) {
  if (!projects.length) {
    bentoEl.innerHTML = `
      <div class="empty">
        <div class="ic-circle">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" stroke="#b56e64" stroke-width="1.5"/>
            <circle cx="9" cy="11" r="1.6" fill="#b56e64"/>
            <path d="M3 17l5-5 4 4 3-3 6 6" stroke="#b56e64" stroke-width="1.5" fill="none"/>
          </svg>
        </div>
        <h3>The shelf is still empty</h3>
        <p>Add your first project from the <a href="/admin" style="color:var(--rose); border-bottom:1px solid currentColor">admin panel</a> to see it bloom here.</p>
      </div>`;
    return;
  }

  bentoEl.innerHTML = projects.map((p, i) => {
    const cover = p.images && p.images[0];
    const count = (p.images || []).length;
    const meta = [p.year, p.category].filter(Boolean).join(' · ');
    const size = sizeFor(i);

    const coverHtml = cover
      ? `<div class="cover"><img src="${escapeHtml(cover)}" alt="${escapeHtml(p.title)}" loading="lazy"/></div>`
      : `<div class="cover"></div>
         <div class="placeholder">
           <svg width="64" height="64" viewBox="0 0 24 24" fill="none" aria-hidden="true">
             <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.4"/>
             <circle cx="9" cy="11" r="1.6" fill="currentColor"/>
             <path d="M3 17l5-5 4 4 3-3 6 6" stroke="currentColor" stroke-width="1.4" fill="none"/>
           </svg>
         </div>`;

    return `
      <a href="/project/${p.id}" class="b-card ${size} reveal" style="transition-delay:${(i % 4) * 60}ms">
        ${coverHtml}
        <div class="scrim"></div>
        <div class="meta-top">
          ${p.category ? `<span class="chip">${escapeHtml(p.category)}</span>` : `<span></span>`}
          ${count > 1 ? `<span class="photo-count">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3" y="5" width="14" height="11" rx="1.5" stroke="currentColor" stroke-width="1.6"/>
              <rect x="7" y="9" width="14" height="11" rx="1.5" stroke="currentColor" stroke-width="1.6"/>
            </svg>${count}</span>` : ''}
        </div>
        <div class="label">
          <h3>${escapeHtml(p.title)}</h3>
          <div class="row">
            ${meta ? `<span>${escapeHtml(meta)}</span>` : ''}
            ${p.teacher ? `<span>w/ ${escapeHtml(p.teacher)}</span>` : ''}
          </div>
          <span class="arrow">
            view project
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
        </div>
      </a>`;
  }).join('');

  // attach reveal observer for newly inserted cards
  observeReveals();
}

// Scroll-reveal observer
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

// Nav scroll style
function onScroll() {
  if (window.scrollY > 12) navEl.classList.add('scrolled');
  else navEl.classList.remove('scrolled');
}
window.addEventListener('scroll', onScroll, { passive: true });

// init
buildMarquee();
loadSite();
loadProjects();
observeReveals();
onScroll();
