# Mail Signature Builder

Build email signatures that render correctly in **both Gmail and Outlook**, fill them in from a
form, preview the result, and copy HTML you can paste straight into your mail client.

Runs entirely in the browser. No account, no server, nothing uploaded.

**Live site:** https://aman-dhakar-191.github.io/mailsignbuilder/

---

## What it does

- **Pick a template** — six bundled starters, or build your own.
- **Fill in a form** — the inputs are generated from whatever fields the template declares.
  Leave a field blank and anything depending on it is dropped from the signature entirely,
  rather than leaving a stray label or an empty line.
- **Drag-and-drop editor** — drag blocks (text, contact line, image, social icons, button,
  divider, spacer) into rows and columns. Undo/redo, live preview, autosave.
- **Live preview** — rendered in a sandboxed iframe at Gmail, Outlook-pane and mobile widths.
- **Compatibility checks** — a linter that reports what is known to break in Gmail or Outlook.
- **Export four ways** — copy the formatted signature, copy the HTML source, download a `.htm`
  file for Outlook desktop, or follow the per-client setup steps in the app.
- **Save and share** — templates persist in your browser, export/import as JSON, or copy a share
  link that carries the whole template in the URL.

Images are referenced by **URL** — there is no backend to upload files to. Paste a public
`https` link to a photo or logo and the app checks that it actually loads.

---

## Why the exported HTML looks so old-fashioned

Outlook on Windows renders mail through the **Microsoft Word HTML engine**, not a browser engine.
It ignores flexbox, grid, `float`, `position`, `<style>` blocks, webfonts, background images and
several CSS shorthands. A signature built the way you would build a web page falls apart there.

So the exporter deliberately emits markup from a different era:

| Rule | Reason |
| --- | --- |
| Nested `<table>` for all layout, never `<div>` | Word does not lay out block elements reliably |
| Every style inline, longhand only (`padding-top`, not `padding`) | Gmail strips `<style>`; Word drops some shorthands |
| HTML attributes alongside CSS (`width=`, `align=`, `bgcolor=`) | Outlook trusts attributes over CSS |
| `font-family` repeated on every text cell | Word does not inherit fonts into table cells |
| Web-safe fonts only | Mail clients cannot load webfonts |
| PNG icons, never SVG | Outlook cannot render SVG at all |
| Spacing via cell padding and spacer rows, never `margin` | Margins collapse unpredictably in Word |

`src/lib/render.ts` is where this is enforced, and the test suite asserts the output contains no
`<div>`, no `class=`, no `<style>` and none of the unsupported properties.

### The honesty caveat

**No browser can emulate Outlook's Word rendering engine**, and this app does not pretend to. The
width toggle in the preview is a *width* simulation, not a client simulation.

What actually protects you is the compatibility panel — it inspects the generated markup and your
template and reports real problems: SVG images, `http` or unreachable image URLs, non-web-safe
fonts, over-wide signatures, three-column rows, and any unsupported CSS that slipped through.

Before rolling a signature out widely, send yourself a test email and look at it in the clients
your recipients actually use. Nothing substitutes for that.

---

## Running it locally

```bash
npm install
npm run dev          # http://localhost:5173/mailsignbuilder/
npm run test         # unit tests
npm run build        # production build into dist/
npm run preview:starters   # render all starters to preview-starters.html
```

> **Note on local development:** the bundled icons and sample images resolve to the *deployed*
> URL when you run on localhost, so they will not load on a dev server. That is deliberate — a
> signature must never bake in a `localhost` URL, because no recipient could load it. Everything
> else works normally.

---

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes `dist/`
to GitHub Pages. The workflow enables Pages itself via `configure-pages`' `enablement` input, so
a fresh fork deploys without anyone opening the repository settings first.

If that step ever fails with *"Get Pages site failed"*, enable it by hand instead: **Settings →
Pages → Build and deployment → Source: GitHub Actions**.

`vite.config.ts` sets `base: '/mailsignbuilder/'` so assets resolve under the project-pages
subpath. Set `BASE_PATH=/` to build for a custom domain or a user-pages site. Routing uses
`HashRouter`, so deep links work on static hosting without a 404 fallback.

---

## Project layout

```
src/
  types/template.ts      data model (plain JSON, so it round-trips through URLs and files)
  lib/
    render.ts            template + values -> email-safe HTML   <- the critical file
    lint.ts              Gmail/Outlook compatibility checks
    tokens.ts            {{field}} substitution and empty-value handling
    assets.ts            absolute URLs for the self-hosted icons
    storage.ts           localStorage plus validation of untrusted input
    share.ts             template <-> share-link encoding (deflate + base64url)
    clipboard.ts         rich-HTML copy, with a fallback for older browsers
  data/starterTemplates.ts
  components/
    gallery/  browse, import, share, save-a-copy
    fill/     generated form and image-URL input
    preview/  sandboxed iframe, lint panel, export bar, setup instructions
    editor/   dnd-kit palette, canvas, inspector, field manager, theme
scripts/preview-starters.ts   renders every starter to a static page for review
```

## Security notes

Values typed into the form end up inside generated HTML, so everything is escaped on the way out,
and URLs are restricted to `http`, `https`, `mailto` and `tel` — a `javascript:` or `data:` URL
pasted into a link field is dropped rather than emitted. Templates arriving from a share link or
an imported file are structurally validated before use, and the preview iframe runs with an empty
`sandbox` attribute so nothing in a signature can execute.
