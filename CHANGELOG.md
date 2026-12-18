# Changelog

Toutes les modifications notables de **QuickViewMarkdown** sont documentées dans ce fichier.
Ce projet suit le format [Semantic Versioning](https://semver.org/).

## [1.2.0] - 2026-12-18

### Ajouté
- Extension de partage macOS (`QuickViewMarkdownShare.appex` / **Copier le Markdown**) accessible directement depuis le bouton **Partager** de Quick Look pour copier le contenu Markdown brut original dans le presse-papiers.

### Corrigé
- Retrait du bouton HTML inopérant dans Quick Look (bloqué par `QuickLookUIService`).
- Désactivation de la sandbox sur l'application hôte `QuickViewMarkdown.app` et copie via `osascript` pour que le bouton **Copier le fichier** de l'application compagnon fonctionne sur n'importe quel dossier.

## [1.1.0] - 2026-12-18

### Ajouté
- Bouton flottant **Copier le fichier** en haut à droite de l'aperçu Quick Look permettant de copier le fichier `.md` dans le presse-papiers macOS (`NSURL`) pour le coller directement dans le Finder (`⌘V`).
- Schéma d'URL `quickviewmarkdown://copy-file?path=...` géré par `QuickViewMarkdown.app` sans voler le focus au Finder (`NSApp.hide(nil)`).
- Bouton **Copier le fichier** dans la barre d'outils de l'application compagnon lorsqu'un fichier est ouvert.

## [1.0.0] - 2026-12-18

### Ajouté
- Application macOS compagnon `QuickViewMarkdown.app` avec aperçu `WKWebView` (Mermaid SVG, KaTeX, Highlight.js, GFM, Callouts).
- Extension Quick Look `QuickViewMarkdownExtension.appex` (`QLPreviewProvider` avec `JavaScriptCore` natif) pour l'aperçu instantané dans le Finder via la barre d'espace.
- Prise en charge complète : CommonMark, GFM (tables, tâches, barré), callouts GitHub/Obsidian, frontmatter YAML, formules KaTeX, coloration syntaxique Highlight.js, notes de bas de page, définitions, abréviations, emojis, surlignage, exposant/indice, sommaire (`[[toc]]`), et mode Clair/Sombre automatique.
- Script `scripts/bump-version.sh` pour incrémenter facilement la version (`patch`, `minor`, `major`).
