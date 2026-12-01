# RED SWITCH — Official Website

Static production website for **RED SWITCH** (`https://redswitchstudios.com/`), a visual production studio creating brand films, music videos, commercials, and visual campaigns.

## Brand Identity

- **Primary Deep Red:** `#640508` (with Switch Red interactive accent `#DC0915`)
- **Warm Cream:** `#E9C7AF`
- **Black:** `#000000`
- **Typography:** `Cinzel` (display/headings) & `Inter` (body/UI)

## Site Structure

- `index.html` — Landing page with orbital switch preloader, showreel hero, studio manifesto, and client marquee (`L1.jpg`–`L14.jpg`).
- `work.html` — Portfolio screening room with category filters and video lightbox (`assets/videos/*.mp4`, `About 1.mp4`).
- `services.html` — Studio capabilities (Brand Films, Music Videos, Product Campaigns).
- `about.html` — Studio story, creative approach, and production showcase.
- `contact.html` — Consultation entry and project inquiry form.
- `brainstorm.html` — Multi-step Project Discovery wizard with brief review and PDF generation (`jsPDF`).
- `visual-gallery.html` — Masonry visual gallery (`yash/yash_0.webp`–`yash_76.webp`) with lightbox.
- `archive.html` & `project.html` — Selected case studies and project detail template.
- `404.html` — Red Switch branded error page for GitHub Pages.

## Shared Assets & Tooling

- `tailwind-build.css` & `input.css` — Compiled shared utility classes, brand tokens, and CTA styles (`tailwind.config.js`).
- `cursor.css` & `cursor.js` — Custom red-aura pointer on fine-pointer desktop devices (disabled automatically on touchscreens).
- `assets/` — Active Red Switch logos, switch preloader graphics, and case-study media.
- `CNAME`, `robots.txt`, `sitemap.xml` — GitHub Pages custom domain (`redswitchstudios.com`) and SEO configuration.

## Local Preview & CSS Build

Serve the repository root with any static HTTP server for local preview (zero server-side runtime dependencies are required).

To rebuild `tailwind-build.css` from `input.css` locally, install devDependencies (`npm install`) and run Tailwind CLI against `./input.css` → `./tailwind-build.css` (do not commit `node_modules/` or `tailwindcss.exe`).

## Contact & Channels

- **Email:** `create@redswitchstudios.com`
- **Instagram:** `https://www.instagram.com/redswitch.studios/`
- **WhatsApp:** `https://wa.me/916290094957`

## Active Development Branches

- `origin/main` — Live GitHub Pages production (`redswitchstudios.com`).
- `feat/supabase-otp-forms` — Email OTP verification + Supabase/Resend integration (staged for Phase 3 integration).
