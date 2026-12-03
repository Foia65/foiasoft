# Plan: Fix Absolute Paths for GitHub Pages Portability

## Goal

Eliminate all root-absolute paths (`/assets/...`, `/apps/...`, etc.) so the site works identically on:
- GitHub Pages project site: `https://user.github.io/repository-name/`
- GitHub Pages user site: `https://user.github.io/`
- Custom domain: `https://example.com/`

## Audit Results

### Files examined (7 HTML, 1 CSS, 1 JS)

| File | Status | Issues |
|------|--------|--------|
| `index.html` | CLEAN | All paths relative from root |
| `apps/depth-of-field-master.html` | CLEAN | All paths relative from `apps/` |
| `apps/personal-best-running.html` | CLEAN | No external references |
| `apps/voicesafe.html` | CLEAN | No external references |
| `apps/nd-slow-shutter.html` | CLEAN | No external references |
| `apps/health-to-go.html` | CLEAN | No external references |
| `includes/about-contact.css` | CLEAN | No `url()` references |
| `includes/i18n-about-contact.js` | CLEAN | No path references |
| **`includes/about-contact.html`** | **BROKEN** | 3 root-absolute image paths |

### Issue Detail: `includes/about-contact.html`

Three image `src` attributes use root-absolute paths:

| Line | Current | Problem |
|------|---------|---------|
| 12 | `/assets/about/purpose-over-clutter.png` | Root-absolute; breaks on project sites |
| 17 | `/assets/about/craft-and-clarity.png` | Root-absolute; breaks on project sites |
| 22 | `/assets/about/privacy-by-design.png` | Root-absolute; breaks on project sites |

### Fragment Loading Complication

`includes/about-contact.html` is fetched via `fetch()` and injected via `innerHTML` from two page locations:
1. `index.html` (root): `fetch('includes/about-contact.html')`
2. `apps/depth-of-field-master.html` (apps/): `fetch('../includes/about-contact.html')`

When injected via `innerHTML`, relative URLs in the fragment resolve against the **current document URL**, not the fragment file's location. No single static relative path works from both locations.

## Design Decision

**Fragment paths relative to the fragment's own location**, resolved at fetch time using `response.url` via `new URL(value, response.url)`. This is location-independent: `response.url` is always the fragment's own URL regardless of which page loads it.

Fragment path convention: paths in `includes/about-contact.html` are relative to the `includes/` directory, e.g. `../assets/about/purpose-over-clutter.png`.

## Files to Modify

### 1. `includes/about-contact.html`
Change all three `/assets/about/*.png` paths to paths relative to `includes/`:

| Line | Current | Replacement |
|------|---------|-------------|
| 12 | `/assets/about/purpose-over-clutter.png` | `../assets/about/purpose-over-clutter.png` |
| 17 | `/assets/about/craft-and-clarity.png` | `../assets/about/craft-and-clarity.png` |
| 22 | `/assets/about/privacy-by-design.png` | `../assets/about/privacy-by-design.png` |

### 2. `includes/i18n-about-contact.js`
Add a reusable `loadFragment(url, containerId)` function:

- Fetches the fragment URL
- Parses response text into a temporary DOM via `DOMParser`
- Walks elements with `src` or `href` attributes
- **Distinguishes resource references from navigation links:** only rewrites `src` on `img`, `source`, `script`, `link[rel="stylesheet"]`; preserves `href` on `<a>` elements unchanged
- Skips absolute URLs (`http`, `https`), fragment-only URLs (`#`), and special schemes (`mailto:`, `tel:`, `data:`)
- Resolves relative URLs against `response.url` (falls back to the requested fragment URL if `response.url` is unavailable) using `new URL(value, base).href`
- Sets resolved absolute URL on the attribute
- Serializes fragment and sets `containerId.innerHTML`
- Returns a Promise resolving after successful insertion, rejecting on fetch/parse failure

### 3. `index.html`
Replace inline `fetch()` + `innerHTML` block (lines ~711-717) with `loadFragment('includes/about-contact.html', 'shared-sections').then(() => setLang(lang))`, with explicit `.catch()` for fetch errors.

### 4. `apps/depth-of-field-master.html`
Replace inline `fetch()` + `innerHTML` block (lines ~708-714) with `loadFragment('../includes/about-contact.html', 'shared-sections').then(() => setLang(lang))`, with explicit `.catch()`.

## Files NOT Modified

- `includes/about-contact.css` — No `url()` references
- `apps/personal-best-running.html`, `apps/voicesafe.html`, `apps/nd-slow-shutter.html`, `apps/health-to-go.html` — Placeholder pages, no external references

## Verification Checklist

- [ ] `index.html` loads `includes/about-contact.css`, `includes/i18n-about-contact.js`, fetches `includes/about-contact.html` — all relative from root
- [ ] `index.html` app card images (`assets/..._icon.png`) — all relative from root
- [ ] `apps/depth-of-field-master.html` loads `../includes/about-contact.css`, `../includes/i18n-about-contact.js`, fetches `../includes/about-contact.html` — all relative from `apps/`
- [ ] `apps/depth-of-field-master.html` image assets (`../assets/...`) — all relative from `apps/`
- [ ] `apps/depth-of-field-master.html` links to `../index.html#apps`, `#about`, `#contact` — relative
- [ ] Fragment image URLs resolve correctly when loaded from both root and `apps/` via `response.url`-based resolution
- [ ] No `src="/` or `href="/` root-absolute paths remain in any HTML file
- [ ] No `url("/` CSS references remain in `about-contact.css`
- [ ] Language switching works after fragment injection on both page types
- [ ] External `href` links (`<a>`) remain unchanged, including fragment-only and special schemes
- [ ] Browser console and network tab show no 404s for fragment images on any page
- [ ] Failed `fetch()` produces visible error (not silently swallowed)

## Verification Procedure (GitHub Pages project site simulation)

Test under a simulated subpath `https://localhost:PORT/repository-name/`:

1. Open `https://localhost:PORT/repository-name/` — verify About/Contact section loads with images visible
2. Switch language to IT and back — verify translations apply to injected fragment
3. Navigate to `https://localhost:PORT/repository-name/apps/depth-of-field-master.html` — verify About/Contact section loads with images visible
4. Switch language on app page — verify translations apply
5. Check browser console for errors and network tab for 404s
6. Repeat on user-site root (`https://localhost:PORT/`) and custom domain if available

## Risks / Limitations

- Fragment path resolution is a runtime JS fix. If JS is disabled, images in the About section won't load from `apps/` pages on project sites. Acceptable since the site already depends on JS for i18n and section injection.
- `DOMParser` and `URL()` constructor are required; both widely supported in modern browsers.
- No repository name hardcoded anywhere; paths portable between project sites, user sites, and custom domains.
