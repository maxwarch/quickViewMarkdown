# AGENTS.md — QuickViewMarkdown

## Présentation du projet

**QuickViewMarkdown** est une application macOS et une extension Quick Look (`com.apple.quicklook.preview`) permettant de prévisualiser des fichiers Markdown directement dans le Finder (touche `Espace`) avec un rendu riche 100 % hors-ligne :

- **CommonMark & GFM** : titres avec ancres, tableaux, listes de tâches, texte barré, liens automatiques, typographie.
- **Diagrammes Mermaid** (`mermaid.min.js`).
- **Mathématiques LaTeX** via **KaTeX** (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`) avec polices locales.
- **Coloration syntaxique** via **Highlight.js** (thème adaptatif Clair/Sombre).
- **Extensions** : Callouts GitHub/Obsidian (`> [!NOTE]`, etc., y compris dépliables `+`/`-`), Frontmatter YAML, surlignage (`==`), exposant/indice (`^`/`~`), notes de bas de page, définitions, abréviations, emojis, sommaire (`[[toc]]` + sommaire flottant), HTML sécurisé (`DOMPurify`).

## Architecture du dépôt

- `App/` : Application macOS compagnon (`Quick Markdown Editor.app`) utilisant `WKWebView` et l'éditeur WYSIWYG TipTap ([MarkdownWebView.swift](App/MarkdownWebView.swift)).
- `Extension/` : Extension Quick Look (`QuickViewMarkdownExtension.appex`) en mode `QLPreviewProvider` (`QLIsDataBasedPreview = true`) exécutant `core-renderer.bundle.js` via `JavaScriptCore` ([PreviewViewController.swift](Extension/PreviewViewController.swift)).
  - **Important** : `WKWebView` est bloqué par la sandbox `quicklook-preview` sur macOS ; ne pas repasser l'extension en `QLIsDataBasedPreview = false` avec `WKWebView`.
- `ShareExtension/` : Extension de partage (`QuickViewMarkdownShare.appex`, `com.apple.share-services`) permettant de copier le contenu Markdown brut original depuis le bouton Partager de Quick Look ([ShareViewController.swift](ShareExtension/ShareViewController.swift)).
- `Shared/` : Code Swift partagé ([HTMLTemplate.swift](Shared/HTMLTemplate.swift)).
- `WebAssets/` : Sources JS/CSS (`src/renderer.js`, `src/core-renderer.js`, `src/styles.css`) et script de build `build.mjs` (`esbuild`).
- `SharedWebResources/` : Ressources web compilées embarquées dans les deux cibles Xcode.
- `VERSION` : Numéro de version sémantique courant (`MAJOR.MINOR.PATCH`).
- `CHANGELOG.md` : Historique des versions.
- `scripts/bump-version.sh` : Script d'incrémentation de version, commit et tag Git.

## Procédure obligatoire de l'agent à chaque modification / release

**C'est l'agent (et non l'utilisateur) qui gère intégralement le versioning, la compilation, l'installation locale et la publication GitHub.**

> **RÈGLE CRITIQUE :** Ne JAMAIS incrémenter la version (`bump-version.sh`), ni créer de tag, ni faire de `git push`, ni publier de release GitHub (`gh release create`) tant que l'utilisateur n'a pas testé et validé la modification localement !

À chaque modification du code :

### Phase 1 — Développement & Test local (avant validation utilisateur)

1. **Assets Web (si `WebAssets/` modifié)** :
   ```bash
   node WebAssets/build.mjs
   ```
2. **Compilation & Installation locale sur le Mac** :
   ```bash
   DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcodebuild \
     -project QuickViewMarkdown.xcodeproj \
     -scheme QuickViewMarkdown \
     -configuration Release \
     -derivedDataPath build \
     build
   rm -rf "/Applications/QuickViewMarkdown.app" "/Applications/Quick Markdown Editor.app"
   cp -R "build/Build/Products/Release/Quick Markdown Editor.app" "/Applications/Quick Markdown Editor.app"
   /System/Library/Frameworks/CoreServices.framework/Versions/Current/Frameworks/LaunchServices.framework/Versions/Current/Support/lsregister -f -R -trusted "/Applications/Quick Markdown Editor.app"
   pluginkit -a "/Applications/Quick Markdown Editor.app/Contents/PlugIns/QuickViewMarkdownExtension.appex"
   pluginkit -a "/Applications/Quick Markdown Editor.app/Contents/PlugIns/QuickViewMarkdownShare.appex"
   pluginkit -e use -i com.maximekuil.QuickViewMarkdown.Extension
   pluginkit -e use -i com.maximekuil.QuickViewMarkdown.Share
   qlmanage -r && qlmanage -r cache
   ```
3. **Attendre la validation de l'utilisateur** avant de passer à la Phase 2.

### Phase 2 — Versioning & Release GitHub (uniquement après validation utilisateur)

1. **Changelog** :
   - Ajouter une section `## [X.Y.Z] - YYYY-MM-DD` en haut de `CHANGELOG.md` décrivant les changements.
2. **Commit des changements fonctionnels** :
   - Commiter les modifications sur `main`.
3. **Incrémentation de version & Tag** :
   - Choisir `patch` (correctif), `minor` (nouvelle fonctionnalité) ou `major` (changement majeur) et exécuter :
     ```bash
     ./scripts/bump-version.sh <patch|minor|major>
     ```
   - Ce script met à jour `VERSION`, `App/Info.plist`, `Extension/Info.plist` et `QuickViewMarkdown.xcodeproj/project.pbxproj`, puis crée le commit `chore(release): vX.Y.Z` et le tag `vX.Y.Z`.
4. **Recompilation finale (avec le nouveau numéro de version) & Installation locale** :
   - Relancer la compilation et l'installation de la Phase 1 pour que `/Applications/QuickViewMarkdown.app` embarque le bon `CFBundleShortVersionString`.
5. **Publication GitHub (dépôt public `maxwarch/quickViewMarkdown`)** :
   ```bash
   git push origin main --tags
   gh release create "v$(cat VERSION)" --title "v$(cat VERSION)" --notes-file CHANGELOG.md
   ```
