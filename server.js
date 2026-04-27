const express = require('express');
const session = require('express-session');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

const STORAGE_DIR = process.env.STORAGE_DIR || __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(STORAGE_DIR, 'data');
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(STORAGE_DIR, 'uploads');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(PROJECTS_FILE)) fs.writeFileSync(PROJECTS_FILE, '[]');

if (!fs.existsSync(CONFIG_FILE)) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify({
    adminPasswordHash: bcrypt.hashSync('admin123', 10),
    siteName: 'Manya Studio',
    ownerName: 'Manya',
    tagline: 'A small archive of editorial work, illustration, and slow ideas — made carefully.',
    about: "I'm a designer and student living between sketchbooks and screens. I love editorial layouts, slow type, the colour of late afternoon, and projects that take their time. This little corner is where I gather the work I love most.",
    photos: { hero: null, about: null, brand: null },
    contact: { email: '', instagram: '', arena: '' },
    sessionSecret: crypto.randomBytes(32).toString('hex')
  }, null, 2));
}

let config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
if (!config.photos) {
  config.photos = { hero: null, about: null, brand: null };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}
if (!config.contact) {
  config.contact = { email: '', instagram: '', arena: '' };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

const PHOTO_SLOTS = ['hero', 'about', 'brand'];

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }
}));

app.use('/uploads', express.static(UPLOAD_DIR));
app.use(express.static(path.join(__dirname, 'public')));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + crypto.randomBytes(6).toString('hex');
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, unique + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /jpeg|jpg|png|webp|gif/.test(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Only image files allowed'), ok);
  }
});

const readProjects  = () => JSON.parse(fs.readFileSync(PROJECTS_FILE, 'utf-8'));
const writeProjects = (p) => fs.writeFileSync(PROJECTS_FILE, JSON.stringify(p, null, 2));
const readConfig    = () => JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
const writeConfig   = (c) => fs.writeFileSync(CONFIG_FILE, JSON.stringify(c, null, 2));

function requireAuth(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  if (req.accepts('html') && !req.path.startsWith('/api/')) return res.redirect('/admin/login');
  return res.status(401).json({ error: 'Unauthorized' });
}

// Public API
app.get('/api/projects', (req, res) => {
  const projects = readProjects().sort((a, b) => b.createdAt - a.createdAt);
  res.json(projects);
});

app.get('/api/projects/:id', (req, res) => {
  const p = readProjects().find(x => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  res.json(p);
});

app.get('/api/site', (req, res) => {
  const c = readConfig();
  res.json({
    siteName: c.siteName,
    ownerName: c.ownerName,
    tagline: c.tagline,
    about: c.about,
    photos: c.photos || { hero: null, about: null, brand: null },
    contact: c.contact || { email: '', instagram: '', arena: '' }
  });
});

// Auth
app.post('/api/login', (req, res) => {
  const { password } = req.body;
  const c = readConfig();
  if (!password) return res.status(400).json({ error: 'Password required' });
  if (bcrypt.compareSync(password, c.adminPasswordHash)) {
    req.session.isAdmin = true;
    return res.json({ ok: true });
  }
  res.status(401).json({ error: 'Invalid password' });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', (req, res) => {
  res.json({ isAdmin: !!(req.session && req.session.isAdmin) });
});

// Admin
app.put('/api/site', requireAuth, (req, res) => {
  const c = readConfig();
  const { siteName, ownerName, tagline, about } = req.body;
  if (siteName !== undefined) c.siteName = siteName;
  if (ownerName !== undefined) c.ownerName = ownerName;
  if (tagline !== undefined) c.tagline = tagline;
  if (about !== undefined) c.about = about;
  writeConfig(c);
  res.json({ ok: true });
});

app.put('/api/contact', requireAuth, (req, res) => {
  const c = readConfig();
  if (!c.contact) c.contact = {};
  const { email, instagram, arena } = req.body;
  if (email !== undefined)     c.contact.email = String(email).trim();
  if (instagram !== undefined) c.contact.instagram = String(instagram).trim().replace(/^@/, '');
  if (arena !== undefined)     c.contact.arena = String(arena).trim();
  writeConfig(c);
  res.json({ ok: true, contact: c.contact });
});

app.post('/api/password', requireAuth, (req, res) => {
  const { current, next: newPw } = req.body;
  const c = readConfig();
  if (!bcrypt.compareSync(current || '', c.adminPasswordHash)) {
    return res.status(401).json({ error: 'Current password incorrect' });
  }
  if (!newPw || newPw.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }
  c.adminPasswordHash = bcrypt.hashSync(newPw, 10);
  writeConfig(c);
  res.json({ ok: true });
});

// Photo slots (hero / about / brand)
app.put('/api/photos/:slot', requireAuth, upload.single('image'), (req, res) => {
  const slot = req.params.slot;
  if (!PHOTO_SLOTS.includes(slot)) return res.status(400).json({ error: 'Unknown slot' });
  if (!req.file) return res.status(400).json({ error: 'No image uploaded' });
  const c = readConfig();
  if (!c.photos) c.photos = {};
  const old = c.photos[slot];
  if (old) {
    const oldPath = path.join(__dirname, old);
    if (fs.existsSync(oldPath)) try { fs.unlinkSync(oldPath); } catch (e) {}
  }
  c.photos[slot] = '/uploads/' + req.file.filename;
  writeConfig(c);
  res.json({ ok: true, slot, url: c.photos[slot] });
});

app.delete('/api/photos/:slot', requireAuth, (req, res) => {
  const slot = req.params.slot;
  if (!PHOTO_SLOTS.includes(slot)) return res.status(400).json({ error: 'Unknown slot' });
  const c = readConfig();
  if (!c.photos) c.photos = {};
  const old = c.photos[slot];
  if (old) {
    const oldPath = path.join(__dirname, old);
    if (fs.existsSync(oldPath)) try { fs.unlinkSync(oldPath); } catch (e) {}
  }
  c.photos[slot] = null;
  writeConfig(c);
  res.json({ ok: true });
});

app.post('/api/projects', requireAuth, upload.array('images', 20), (req, res) => {
  const { title, description, teacher, category, year } = req.body;
  if (!title || !title.trim()) return res.status(400).json({ error: 'Title required' });
  const project = {
    id: crypto.randomBytes(8).toString('hex'),
    title: title.trim(),
    description: (description || '').trim(),
    teacher: (teacher || '').trim(),
    category: (category || '').trim(),
    year: (year || '').trim(),
    images: (req.files || []).map(f => '/uploads/' + f.filename),
    createdAt: Date.now()
  };
  const projects = readProjects();
  projects.push(project);
  writeProjects(projects);
  res.json(project);
});

app.put('/api/projects/:id', requireAuth, upload.array('images', 20), (req, res) => {
  const projects = readProjects();
  const idx = projects.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const { title, description, teacher, category, year, keepImages } = req.body;
  const project = projects[idx];
  if (title !== undefined) project.title = title.trim();
  if (description !== undefined) project.description = description.trim();
  if (teacher !== undefined) project.teacher = teacher.trim();
  if (category !== undefined) project.category = category.trim();
  if (year !== undefined) project.year = year.trim();

  let kept = [];
  if (keepImages) { try { kept = JSON.parse(keepImages); } catch (e) {} }

  project.images.forEach(img => {
    if (!kept.includes(img)) {
      const p = path.join(__dirname, img);
      if (fs.existsSync(p)) try { fs.unlinkSync(p); } catch (e) {}
    }
  });
  const newImages = (req.files || []).map(f => '/uploads/' + f.filename);
  project.images = [...kept, ...newImages];
  writeProjects(projects);
  res.json(project);
});

app.delete('/api/projects/:id', requireAuth, (req, res) => {
  const projects = readProjects();
  const idx = projects.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  projects[idx].images.forEach(img => {
    const p = path.join(__dirname, img);
    if (fs.existsSync(p)) try { fs.unlinkSync(p); } catch (e) {}
  });
  projects.splice(idx, 1);
  writeProjects(projects);
  res.json({ ok: true });
});

// Pages
app.get('/admin/login', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin-login.html')));
app.get('/admin', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/project/:id', (req, res) => res.sendFile(path.join(__dirname, 'public', 'project.html')));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Server error' });
});

app.listen(PORT, () => {
  console.log(`\n  Portfolio running at http://localhost:${PORT}`);
  console.log(`  Admin panel:        http://localhost:${PORT}/admin`);
  console.log(`  Default password:   admin123  (change it from Settings tab)\n`);
});
