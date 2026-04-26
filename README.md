# Portfolio

A small, soft-aesthetic portfolio site with an admin panel.

- **Frontend**: HTML, CSS, JavaScript (no frameworks)
- **Backend**: Node.js + Express (used purely for storage / file uploads)
- **Storage**: a JSON file (`data/projects.json`) and an `uploads/` folder

## Run

```bash
npm install
npm start
```

Open http://localhost:3000 — the public portfolio.
Open http://localhost:3000/admin — the admin panel.

**Default password: `admin123`** — change it from the *Settings* tab the first time you log in.

## What's there

- Home page with hero, gallery of projects, about section, footer
- Click any project card → full project page with image gallery, story, teacher, category, year
- Lightbox on the main image (click to zoom)
- Admin panel with three tabs:
  - **Projects** — list, edit, delete
  - **Add new** — title, teacher, category, year, description, multiple photos (drag & drop or click)
  - **Settings** — site name, your name, hero tagline, about paragraph, change password

## Files

```
portfolio/
  server.js              # Express server + REST API
  package.json
  data/
    config.json          # site settings + hashed password (auto-created)
    projects.json        # all projects (auto-created)
  uploads/               # uploaded images (auto-created)
  public/
    index.html           # gallery
    project.html         # single project view
    admin.html           # admin dashboard
    admin-login.html     # login screen
    css/style.css
    js/main.js
    js/project.js
    js/admin.js
```

## Customising the look

All colors, radii, and shadows live as CSS variables at the top of `public/css/style.css`:

```css
:root {
  --cream:        #faf5ee;
  --pink-soft:    #f4d9d4;
  --rose:         #b56e64;
  /* ... */
}
```
