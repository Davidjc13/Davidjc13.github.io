# David Jiménez Castro — Portfolio (`davidjc13.github.io`)

Personal portfolio for **David Jiménez Castro** — **AI Engineer | LLMOps, Agentic Systems & AI QA**.

Built with zero-dependency **HTML5, CSS3, and ES Modules JavaScript** for direct deployment on GitHub Pages, with built-in **English (default) / Spanish** language switching (`?lang=en` / `?lang=es`).

## Structure

- `index.html` — Semantic layout for Hero, Production AI Approach, Projects, Experience, Categorized Tech Stack, Education & Certifications, and About/Contact.
- `css/tokens.css` — Design system tokens (surfaces, borders, contrast palette, typography).
- `css/styles.css` — Responsive layout, components, and motion preferences.
- `js/i18n.js` — Full `en` / `es` copy dictionary, CV path mapping, and URL/localStorage language persistence.
- `js/main.js` — Language toggle, mobile drawer, scroll-spy, reveal observer, and copy-email interaction.
- `assets/` — Profile photo, company/university logos, and `CV.pdf`.
- `vault/` & `worker/` — Personal Game Vault SPA and Cloudflare Worker backend (independent of the main portfolio).

## Local Preview

```bash
python -m http.server 8000
```

Open `http://localhost:8000` (English default) or `http://localhost:8000/?lang=es` (Spanish).

## Updating Content

- **Copy & translations:** Edit `TRANSLATIONS.en` and `TRANSLATIONS.es` in `js/i18n.js` (and keep default English fallback text in `index.html` synced).
- **Certifications:** Replace the placeholder slots in `#education` (`index.html`) and `education.cert*` in `js/i18n.js` with your credential titles, issuers, dates, and verification links.
- **Bilingual CVs:** Update `meta.cvHref` per language in `js/i18n.js` once `assets/CV-EN.pdf` and `assets/CV-ES.pdf` are added.
