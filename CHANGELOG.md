# Changelog

Toutes les modifications notables de **QuickViewMarkdown** sont documentées dans ce fichier.
Ce projet suit le format [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-18

### Ajouté
- Application macOS compagnon `QuickViewMarkdown.app` avec aperçu `WKWebView` (Mermaid SVG, KaTeX, Highlight.js, GFM, Callouts).
- Extension Quick Look `QuickViewMarkdownExtension.appex` (`QLPreviewProvider` avec `JavaScriptCore` natif) pour l'aperçu instantané dans le Finder via la barre d'espace.
- Prise en charge complète : CommonMark, GFM (tables, tâches, barré), callouts GitHub/Obsidian, frontmatter YAML, formules KaTeX, coloration syntaxique Highlight.js, notes de bas de page, définitions, abréviations, emojis, surlignage, exposant/indice, sommaire (`[[toc]]`), et mode Clair/Sombre automatique.
- Script `scripts/bump-version.sh` pour incrémenter facilement la version (`patch`, `minor`, `major`).
