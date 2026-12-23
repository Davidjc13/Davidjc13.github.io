# LaTeX CVs (Spanish & English)

- `cv-es.tex` — Spanish version (migrated from `David_Jiménez_Castro2026-11-1-1.pdf` preserving layout, circular portrait, EB Garamond serif typography, amber dividers, nested `ecaptureDtech` sidebar, footer pagination, AWS + Azure equivalents, and clickable Coursera verification links).
- `cv-en.tex` — English version with matching structure and typography.

Compiled outputs live in `assets/`:
- `assets/CV-EN.pdf` (served by default in English mode, also mirrored to `assets/CV.pdf`)
- `assets/CV-ES.pdf` (served when switched to Spanish mode)

## Recompiling to PDF

### Option 1 — Tectonic (installed at `~/.local/bin/tectonic.exe`)
```powershell
& "$env:USERPROFILE\.local\bin\tectonic.exe" --outdir .\cv .\cv\cv-es.tex
& "$env:USERPROFILE\.local\bin\tectonic.exe" --outdir .\cv .\cv\cv-en.tex
Copy-Item .\cv\cv-es.pdf .\assets\CV-ES.pdf -Force
Copy-Item .\cv\cv-en.pdf .\assets\CV-EN.pdf -Force
Copy-Item .\cv\cv-en.pdf .\assets\CV.pdf -Force
```

### Option 2 — Overleaf
Upload `cv-es.tex` (or `cv-en.tex`) together with `assets/imgs/cv_image.jpeg` to an Overleaf project (compiler: **pdfLaTeX** or **XeLaTeX**).

### Option 3 — Local `pdflatex` (MiKTeX / TeX Live)
Run twice so `LastPage` resolves (`1 / 2`, `2 / 2`):
```bash
cd cv
pdflatex -interaction=nonstopmode cv-es.tex && pdflatex -interaction=nonstopmode cv-es.tex
pdflatex -interaction=nonstopmode cv-en.tex && pdflatex -interaction=nonstopmode cv-en.tex
```
