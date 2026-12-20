# Adding a Project to the Screening Room

Every project on `work.html` and `project.html?id=<slug>` is driven by a single data object in `assets/js/screening-room-data.js` — no HTML or CSS changes are required.

## Folder Structure

Create a folder under `assets/portfolio/<slug>/`:

```text
assets/portfolio/<slug>/
  cover/        # Hero + card cover WebP derivatives
  film/         # Poster WebP (+ local *.mp4 for preview; gitignored for large masters)
  photography/  # Full-size optimized WebP gallery images
  bts/          # Behind-the-scenes stills (optional; leave empty to hide section)
  thumbnails/   # Lightweight 600w WebP thumbnails for fast grid loading
```

## Data Entry Recipe

Add one object to `PROJECTS` in `assets/js/screening-room-data.js`:

- `id`: URL slug (e.g. `'duet-saree'`)
- `year`: Verified integer year, or `null` to omit
- `cover`: `{ src, srcset, width, height, alt }`
- `heroImage`: `{ src, position, alt }`
- `video`: `{ src, poster, duration, label, aspect, preview, localOnly }` — or `null` to hide the film section
- `sections`: include `'film'`, `'stills'`, and/or `'bts'` — any empty or omitted section is automatically hidden
- `productionDetails` / `credits`: verified facts only (do not fabricate client names, crew roles, awards, or dates)
