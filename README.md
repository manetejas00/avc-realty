# AVC Realty & Developers — Real Estate Listing Page (Demo) — next project

A responsive, editable static HTML listing page for **AVC Realty & Developers**.
Built as a single-listing page with photo gallery, floor plan, dimensions, amenities, and an inquiry route.
This version adds **dark/light mode** with a theme toggle and **dark/light logo variants**.

## Stack
- Plain HTML, CSS, and vanilla JS (no build step, no dependencies to install).
- Fonts loaded from Google Fonts (DM Sans). If offline/unavailable, falls back to system sans-serif.
- Photos loaded from Unsplash (remote). Replace with approved local assets for production.

## Files
- `index.html` — page markup (editable content)
- `styles.css` — styles / design tokens
- `app.js` — gallery/plan sync, inquiry form demo feedback, small interactions
- `assets/logo-on-light.png` — dark-ink logo for light backgrounds/theme
- `assets/logo-on-dark.png` — light-ink logo for dark backgrounds/theme
- `assets/logo-source-1.jpeg`, `assets/logo-source-2.jpeg`, `assets/logo.jpeg` — original source files from earlier version
- `assets/reference.webp` — visual reference used for composition direction

## Missing / required inputs before publishing (DO NOT guess)
The following must be supplied and verified before this page goes live. Sample/fictional values are used in the demo and are clearly labelled on-page.

1. **Approved listing identity**: project name, tower/wing, unit number, full postal address.
2. **Approved photography**: actual listing photographs (room-by-room), photographer rights/credits if required.
3. **Approved floor plan**: final plan drawing with verified room labels and measurements.
4. **Measurements & units**: confirmed carpet/built-up/super built-up areas (state which applies), room dimensions, measurement standard and unit (sq ft / sq m). Confirm RERA/carpet area basis as applicable.
5. **Price & price conditions**: asking price or "Price on request" decision; what is included/excluded (parking, clubhouse, floor rise, PLC, GST, stamp duty, registration, maintenance deposit, etc.); validity/subject-to-change note.
6. **Availability**: current status (ready/under construction), possession date or "provisional/subject to agreement", and any booking status.
7. **Amenities**: confirmed building/society and in-unit amenities (only those actually provided).
8. **Inquiry destination**: approved phone/WhatsApp number, email, office address, contact person/team, and working hours. Confirm consent/privacy wording for form enquiries.
9. **Legal/compliance copy**: RERA number, developer legal name, disclaimers, and any required statutory text.
10. **Brand assets**: final logo file (prefer SVG/PNG with transparency), brand colours/fonts if different from demo direction.

## Handling missing facts (required behaviour)
- **No price:** show `Price on request` (do not invent a number). Keep inquiry action visible.
- **Provisional availability:** show `Provisional`/`Subject to confirmation` with the known date/condition; never present as guaranteed.
- **Unknown measurement:** show `Not confirmed` / leave the field out rather than estimating.
- **Missing photo/plan:** use an explicit placeholder state ("Photograph/plan to be supplied"), not a stock image presented as the actual space.

## Notes
- The on-page listing content is **fictional demonstration content**. It is labelled on the page.
- No backend is connected. The inquiry form provides local/demo feedback only and opens the user's mail client via `mailto:` as a fallback. Connect to an approved backend/CRM before treating submissions as captured.
- Review at narrow (360px) and wide (1400px+) widths. Keyboard focus is visible; reduced-motion preference is respected.

## Documentation

- Agent and skill documentation UI: [docs/agent-system/ui/index.html](docs/agent-system/ui/index.html)
- Maintainer: https://github.com/manetejas00

