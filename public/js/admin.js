// admin dashboard

const escapeHtml = (s) => String(s || '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// State for the project form
let pendingFiles = []; // newly added File objects
let keptImages   = []; // existing image URLs to keep (when editing)

// Tabs ----------------------------------------------------------------
const tabs = document.querySelectorAll('.tab');
const panels = {
  projects: document.getElementById('panel-projects'),
  new:      document.getElementById('panel-new'),
  photos:   document.getElementById('panel-photos'),
  settings: document.getElementById('panel-settings'),
};

tabs.forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));

function switchTab(name) {
  tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  Object.entries(panels).forEach(([k, el]) => el.style.display = (k === name ? '' : 'none'));
  if (name === 'projects') loadProjects();
  if (name === 'settings') loadSite();
  if (name === 'photos')   loadPhotos();
  if (name === 'new' && !document.getElementById('edit-id').value) resetForm(false);
}

// Logout --------------------------------------------------------------
document.getElementById('logout').addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  window.location.href = '/admin/login';
});

// Projects list -------------------------------------------------------
async function loadProjects() {
  const list = document.getElementById('proj-list');
  list.innerHTML = '<p class="muted">Loading…</p>';
  try {
    const r = await fetch('/api/projects');
    const projects = await r.json();
    if (!projects.length) {
      list.innerHTML = `
        <div class="empty" style="grid-column:1/-1">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="5" width="18" height="14" rx="2" stroke="#d8c5ad" stroke-width="1.6"/>
            <circle cx="9" cy="11" r="1.6" fill="#d8c5ad"/>
            <path d="M3 17l5-5 4 4 3-3 6 6" stroke="#d8c5ad" stroke-width="1.6" fill="none"/>
          </svg>
          <h3>No projects yet</h3>
          <p>Click <strong>Add new</strong> to add your first.</p>
        </div>`;
      return;
    }
    list.innerHTML = projects.map(p => {
      const cover = p.images && p.images[0];
      return `
        <div class="proj-row">
          <div class="pic">
            ${cover ? `<img src="${escapeHtml(cover)}" alt="" />` : ''}
          </div>
          <div class="info">
            <h4>${escapeHtml(p.title)}</h4>
            <div class="small">
              ${p.category ? escapeHtml(p.category) + ' · ' : ''}${(p.images || []).length} photo${p.images.length === 1 ? '' : 's'}
            </div>
          </div>
          <div class="actions">
            <button class="btn btn-ghost btn-sm" onclick="editProject('${p.id}')">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M3 17v4h4l11-11-4-4L3 17z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 6l4 4" stroke="currentColor" stroke-width="1.5"/></svg>
              Edit
            </button>
            <button class="btn btn-danger btn-sm" onclick="removeProject('${p.id}', '${escapeHtml(p.title).replace(/'/g, "\\'")}')">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M5 7h14M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              Delete
            </button>
            <a href="/project/${p.id}" target="_blank" class="btn btn-soft btn-sm">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M14 4h6v6M10 14L20 4M19 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              View
            </a>
          </div>
        </div>`;
    }).join('');
  } catch (e) {
    list.innerHTML = `<div class="error-msg">${escapeHtml(e.message)}</div>`;
  }
}

window.removeProject = async function(id, title) {
  if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
  try {
    const r = await fetch('/api/projects/' + id, { method: 'DELETE' });
    if (!r.ok) throw new Error('Delete failed');
    loadProjects();
  } catch (e) { alert(e.message); }
};

window.editProject = async function(id) {
  try {
    const r = await fetch('/api/projects/' + id);
    const p = await r.json();
    document.getElementById('edit-id').value = p.id;
    document.getElementById('title').value       = p.title || '';
    document.getElementById('teacher').value     = p.teacher || '';
    document.getElementById('category').value    = p.category || '';
    document.getElementById('year').value        = p.year || '';
    document.getElementById('description').value = p.description || '';
    pendingFiles = [];
    keptImages = (p.images || []).slice();
    renderPreview();
    document.getElementById('form-title').innerHTML = 'Edit <span class="accent" style="font-style:italic;color:var(--rose)">project</span>';
    document.getElementById('submit-btn').lastChild.textContent = '';
    document.getElementById('submit-btn').firstChild.textContent = 'Update project ';
    switchTab('new');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (e) { alert(e.message); }
};

// Image picker --------------------------------------------------------
const picker = document.getElementById('picker');
const imageInput = document.getElementById('image-input');
const preview = document.getElementById('preview');

imageInput.addEventListener('change', (e) => {
  for (const f of e.target.files) pendingFiles.push(f);
  imageInput.value = '';
  renderPreview();
});

['dragenter','dragover'].forEach(ev => picker.addEventListener(ev, (e) => {
  e.preventDefault(); e.stopPropagation(); picker.classList.add('dragover');
}));
['dragleave','drop'].forEach(ev => picker.addEventListener(ev, (e) => {
  e.preventDefault(); e.stopPropagation(); picker.classList.remove('dragover');
}));
picker.addEventListener('drop', (e) => {
  for (const f of e.dataTransfer.files) {
    if (f.type.startsWith('image/')) pendingFiles.push(f);
  }
  renderPreview();
});

function renderPreview() {
  const items = [];
  keptImages.forEach((url, i) => {
    items.push(`
      <div class="img-box">
        <img src="${escapeHtml(url)}" alt="" />
        <button type="button" class="remove-img" onclick="removeKept(${i})" aria-label="Remove">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        </button>
      </div>`);
  });
  pendingFiles.forEach((f, i) => {
    const url = URL.createObjectURL(f);
    items.push(`
      <div class="img-box">
        <img src="${url}" alt="" />
        <button type="button" class="remove-img" onclick="removePending(${i})" aria-label="Remove">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        </button>
      </div>`);
  });
  preview.innerHTML = items.join('');
}

window.removeKept = (i) => { keptImages.splice(i, 1); renderPreview(); };
window.removePending = (i) => { pendingFiles.splice(i, 1); renderPreview(); };

// Project form submit -------------------------------------------------
document.getElementById('project-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('form-msg');
  msg.innerHTML = '';

  const id = document.getElementById('edit-id').value;
  const fd = new FormData();
  fd.append('title',       document.getElementById('title').value);
  fd.append('teacher',     document.getElementById('teacher').value);
  fd.append('category',    document.getElementById('category').value);
  fd.append('year',        document.getElementById('year').value);
  fd.append('description', document.getElementById('description').value);
  if (id) fd.append('keepImages', JSON.stringify(keptImages));
  pendingFiles.forEach(f => fd.append('images', f));

  const url = id ? '/api/projects/' + id : '/api/projects';
  const method = id ? 'PUT' : 'POST';

  try {
    const r = await fetch(url, { method, body: fd });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'Save failed');
    msg.innerHTML = `<div class="success-msg">Saved! ${id ? 'Project updated.' : 'New project added.'}</div>`;
    resetForm();
    setTimeout(() => switchTab('projects'), 700);
  } catch (e) {
    msg.innerHTML = `<div class="error-msg">${escapeHtml(e.message)}</div>`;
  }
});

document.getElementById('reset-form').addEventListener('click', () => resetForm());

function resetForm(showMsg = true) {
  document.getElementById('project-form').reset();
  document.getElementById('edit-id').value = '';
  pendingFiles = [];
  keptImages = [];
  renderPreview();
  document.getElementById('form-title').innerHTML = 'Add a <span class="accent" style="font-style:italic;color:var(--rose)">new project</span>';
  if (!showMsg) document.getElementById('form-msg').innerHTML = '';
}

// Settings ------------------------------------------------------------
async function loadSite() {
  try {
    const r = await fetch('/api/site');
    const s = await r.json();
    document.getElementById('s-siteName').value  = s.siteName  || '';
    document.getElementById('s-ownerName').value = s.ownerName || '';
    document.getElementById('s-tagline').value   = s.tagline   || '';
    document.getElementById('s-about').value     = s.about     || '';
    const c = s.contact || {};
    const ce = document.getElementById('c-email');     if (ce) ce.value = c.email || '';
    const ci = document.getElementById('c-instagram'); if (ci) ci.value = c.instagram || '';
    const ca = document.getElementById('c-arena');     if (ca) ca.value = c.arena || '';
  } catch (e) {}
}

const contactForm = document.getElementById('contact-form');
if (contactForm) contactForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('settings-msg');
  msg.innerHTML = '';
  try {
    const r = await fetch('/api/contact', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email:     document.getElementById('c-email').value,
        instagram: document.getElementById('c-instagram').value,
        arena:     document.getElementById('c-arena').value,
      })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'Save failed');
    msg.innerHTML = '<div class="success-msg">Socials saved.</div>';
  } catch (e) {
    msg.innerHTML = `<div class="error-msg">${escapeHtml(e.message)}</div>`;
  }
});

document.getElementById('site-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('settings-msg');
  msg.innerHTML = '';
  try {
    const r = await fetch('/api/site', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        siteName:  document.getElementById('s-siteName').value,
        ownerName: document.getElementById('s-ownerName').value,
        tagline:   document.getElementById('s-tagline').value,
        about:     document.getElementById('s-about').value,
      })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'Save failed');
    msg.innerHTML = '<div class="success-msg">Settings saved.</div>';
  } catch (e) {
    msg.innerHTML = `<div class="error-msg">${escapeHtml(e.message)}</div>`;
  }
});

document.getElementById('pw-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('settings-msg');
  msg.innerHTML = '';
  try {
    const r = await fetch('/api/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        current: document.getElementById('pw-current').value,
        next:    document.getElementById('pw-new').value,
      })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'Update failed');
    msg.innerHTML = '<div class="success-msg">Password updated.</div>';
    document.getElementById('pw-form').reset();
  } catch (e) {
    msg.innerHTML = `<div class="error-msg">${escapeHtml(e.message)}</div>`;
  }
});

// Photos --------------------------------------------------------------
const PHOTO_SLOTS = ['hero', 'about', 'brand'];

async function loadPhotos() {
  try {
    const r = await fetch('/api/site');
    const s = await r.json();
    const photos = s.photos || {};
    PHOTO_SLOTS.forEach(slot => renderPhotoSlot(slot, photos[slot]));
  } catch (e) {
    document.getElementById('photos-msg').innerHTML = `<div class="error-msg">${escapeHtml(e.message)}</div>`;
  }
}

function renderPhotoSlot(slot, url) {
  const frame = document.querySelector(`.photo-slot[data-slot="${slot}"] .slot-frame`);
  if (!frame) return;
  if (url) {
    frame.innerHTML = `<img src="${escapeHtml(url)}?t=${Date.now()}" alt="" />`;
  } else {
    const icon = slot === 'brand'
      ? '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="10" r="2.8" stroke="currentColor" stroke-width="1.6"/><path d="M7 18c1-2.5 3-3.5 5-3.5s4 1 5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
      : slot === 'about'
      ? '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="11" r="1.6" fill="currentColor"/><path d="M3 17l5-5 4 4 3-3 6 6" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>'
      : '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="9" r="3.2" stroke="currentColor" stroke-width="1.6"/><path d="M5 20c1.5-4 4-6 7-6s5.5 2 7 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    frame.innerHTML = `<div class="empty-glyph">${icon}<span>Click to upload</span></div>`;
  }
}

PHOTO_SLOTS.forEach(slot => {
  const input = document.getElementById('photo-' + slot);
  if (!input) return;
  input.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    const msg = document.getElementById('photos-msg');
    msg.innerHTML = '';
    try {
      const r = await fetch('/api/photos/' + slot, { method: 'PUT', body: fd });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Upload failed');
      renderPhotoSlot(slot, data.url);
      msg.innerHTML = `<div class="success-msg">${slot[0].toUpperCase() + slot.slice(1)} photo updated.</div>`;
    } catch (err) {
      msg.innerHTML = `<div class="error-msg">${escapeHtml(err.message)}</div>`;
    }
    input.value = '';
  });
});

document.querySelectorAll('[data-remove]').forEach(btn => {
  btn.addEventListener('click', async () => {
    const slot = btn.dataset.remove;
    if (!confirm(`Remove the ${slot} photo?`)) return;
    const msg = document.getElementById('photos-msg');
    msg.innerHTML = '';
    try {
      const r = await fetch('/api/photos/' + slot, { method: 'DELETE' });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Delete failed');
      renderPhotoSlot(slot, null);
      msg.innerHTML = '<div class="success-msg">Photo removed.</div>';
    } catch (err) {
      msg.innerHTML = `<div class="error-msg">${escapeHtml(err.message)}</div>`;
    }
  });
});

// Init
loadProjects();
