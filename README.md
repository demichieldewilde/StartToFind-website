# StartToFind marketing site

A fully static site (plain HTML/CSS/JS, no build step, no backend) — ready to host on GitHub Pages.

Every file in this folder is published on starttofind.com (it is served by Cloudflare, which also reads `_redirects`). Put internal notes and plans in `app_starttofind/docs/` (for example `website-seo.md`, `website-video-update-plan.md`), not here. `_redirects` sends `/README.md` to the home page.

## Pages

- `index.html` — home
- `product.html` — deep dive on what's already built in the app (screenshots + a short demo video)
- `pilot.html` — the free pilot (Vienna): try it yourself in the app, or sign up and we help you set up; FAQ, sign-up form
- `about.html` — mission, vision, values, story, the founder
- `blog.html` — blog index; one article per LinkedIn post (see "Blog" below). Not in the nav yet.

`css/content.css` holds the founder card and blog styles, kept apart from `style.css`.

## Blog

Each blog article goes online only after its LinkedIn post is live. Until then the article file exists but is a draft: `noindex`, a yellow draft banner, not in `sitemap.xml`, and its card on `blog.html` / `blog-de.html` is commented out.

| LinkedIn post | English | Deutsch | Status |
|---|---|---|---|
| 1. Why we started | `blog-why-start-to-find.html` | `blog-why-start-to-find-de.html` | live (LinkedIn 8 Dec 2026) |
| 2. One in two leave empty-handed | `blog-empty-handed.html` | `blog-empty-handed-de.html` | live (LinkedIn 16 December 2026) |
| 3. First testers | `blog-first-testers.html` | `blog-first-testers-de.html` | draft |

To publish one article (EN and DE together):

1. Fill in every `<span class="todo">` (date, LinkedIn link, extra text) and remove the draft banner.
2. Set `<meta name="robots">` to `index, follow`.
3. On `blog.html` and `blog-de.html`, uncomment its card, set the date, and remove the "first post is coming soon" line.
4. Add both URLs to `sitemap.xml` (with `lastmod` and the en / de-AT / x-default alternates, like the other posts).
5. Add the `BlogPosting` + `BreadcrumbList` JSON-LD and `article:published_time` to both files (copy them from `blog-empty-handed.html`), add the post to the `blogPost` list in the JSON-LD of `blog.html` / `blog-de.html`, and add a "Read more" link to it from the other posts. See `app_starttofind/docs/website-seo.md`.

The Blog link is in the nav and footer of every page (added with article 1).

Every page (EN + DE) also has:

- the **newsletter** form above the footer (`js/waitlist.js` → `POST /api/waitlist`; the API path and the `.waitlist` CSS classes keep the old name, old `#waitlist` links still land on it);
- the **feedback** button bottom right (`js/feedback.js` → `POST /api/site-feedback`): a problem or an idea, stored as an untrusted bug report / feature request in the app's report list (`app_starttofind/docs/feedback-reports.md`).

Both forms post to `<meta name="api-url">` (`https://api.starttofind.com`). For a local test add `?api=http://localhost:3000` to the page URL (localhost / 127.0.0.1 only). Deploy the backend before a website version that uses a new endpoint.

## Before you publish

1. **Contact email** — every "Apply" / "Email us" button currently points to `info@starttofind.com`. Search-and-replace across all four `.html` files if you want a different address.
2. **Partner names** — XISTA and Startup Austria are shown as plain text badges (no logos), since I don't have rights to their actual logo files. Swap in real logos if you get permission, or leave as-is.
3. Everything else (copy, stats, screenshots) is accurate to the app and business plan as of today — update it if either changes.

## Deploy to GitHub Pages

From this folder:

```bash
git init
git add .
git commit -m "StartToFind marketing site"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

Then in the repo on GitHub: **Settings → Pages → Source → Deploy from a branch → `main` / `/ (root)`**.

## SEO and custom domains

The canonical URLs, language alternates, social preview images, `robots.txt`, and `sitemap.xml` use the production domain `https://starttofind.com/`. If the production domain changes, replace that origin consistently in all HTML files (including the JSON-LD blocks), `robots.txt`, and `sitemap.xml` before launch.

Your site will be live at:

```
https://<your-username>.github.io/<your-repo>/
```

(If you name the repo `<your-username>.github.io` exactly, it serves from the root domain instead, e.g. `https://<your-username>.github.io/`.)

## Local preview

No build step needed — just serve the folder:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.
