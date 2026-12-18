# Quick Markdown Editor (avec Quick Look macOS)

**Quick Markdown Editor** est un **éditeur visuel Markdown (WYSIWYG)** natif pour **macOS**, livré avec son extension **Quick Look** (`Coup d'œil` dans le Finder avec la touche `Espace`) et son extension de partage pour copier le Markdown brut original — le tout **100 % hors-ligne**.

---

## Fonctionnalités

### Éditeur visuel (`Quick Markdown Editor.app`)
- **Édition WYSIWYG générant du vrai Markdown** (basé sur TipTap / ProseMirror) : éditez directement en version rendue tout en sauvegardant un fichier `.md` standard.
- **Barre de style complète** : Annuler/Rétablir, titres `H1..H6`, gras, italique, barré, surlignage, code inline, indice/exposant, listes à puces, numérotées et tâches cochables, citations, callouts, blocs de code, séparateur, liens, diagrammes Mermaid, formules LaTeX, et tableaux éditables avec barre contextuelle (`+ Ligne`, `+ Colonne`, etc.).
- **3 modes synchronisés** : `Visuel` (WYSIWYG), `Aperçu` (rendu complet Mermaid SVG + KaTeX + Callouts) et `Markdown` brut.
- **Gestion de fichiers** : Nouveau (`⌘N`), Ouvrir (`⌘O`), Enregistrer (`⌘S`), Enregistrer sous (`⇧⌘S`), copie du fichier pour le Finder, et conservation du frontmatter YAML.

### Extension Quick Look & Rendu Markdown (`Coup d'œil` Finder)

- **CommonMark & GitHub Flavored Markdown (GFM)** : titres avec ancres, tableaux, listes de tâches (`- [x]`), texte barré (`~~`), liens automatiques, typographie.
- **Diagrammes Mermaid** (`mermaid.js`) : organigrammes (`flowchart`), diagrammes de séquence, Gantt, classes, états, ER, mindmap, etc. *(rendu SVG complet dans l'application compagnon ; bloc source formaté dans Quick Look)*.
- **Mathématiques LaTeX (KaTeX)** : formules en ligne (`$...$`, `\(...\)`) et en bloc (`$$...$$`, `\[...\]`) avec polices KaTeX embarquées.
- **Coloration syntaxique (Highlight.js)** : ~190 langages pris en charge avec thème adaptatif GitHub Clair / Sombre.
- **Extensions Markdown** :
  - **Callouts / Admonitions** GitHub et Obsidian (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`, y compris dépliables `+` / `-`).
  - **Frontmatter YAML** affiché dans une carte repliable en haut du document.
  - **Surlignage** (`==texte==`), **exposant / indice** (`^` / `~`), **notes de bas de page** (`[^1]`), **listes de définitions**, **abréviations**, **emojis** (`:rocket:`), **sommaire** (`[[toc]]`), et **HTML sécurisé** (`<details>`, `<summary>`, `<kbd>`, etc.).
- **Copie du Markdown brut depuis Quick Look** : via le bouton **Partager → Copier le Markdown** (`QuickViewMarkdownShare.appex`), copiez le contenu Markdown original du fichier (et non le HTML rendu) directement dans le presse-papiers.
- **Mode Clair / Sombre automatique** selon l'apparence système de macOS.

---

## Utilisation

1. Sélectionnez n'importe quel fichier `.md`, `.markdown`, `.mdx`, `.rmd` ou `.qmd` dans le **Finder**.
2. Appuyez sur **Espace** pour afficher l'aperçu instantané.
3. Pour copier le **Markdown brut original**, cliquez sur le bouton **Partager** en haut à droite de la fenêtre Quick Look puis choisissez **Copier le Markdown**.
4. Pour copier le fichier lui-même et le coller dans un autre dossier du Finder, utilisez **⌘C** puis **⌘V** (ou ouvrez le fichier dans `QuickViewMarkdown.app` et cliquez sur **Copier le fichier**).

---

## Compilation & Installation depuis les sources

### Prérequis
- macOS 14.0+ (testé sur macOS 15 Sequoia)
- Xcode 16+
- Node.js (uniquement pour recompiler `WebAssets/` si modifié)

### Étapes

```bash
# 1. Cloner le dépôt
git clone https://github.com/maxwarch/quickViewMarkdown.git
cd quickViewMarkdown

# 2. (Optionnel) Recompiler les assets web JS/CSS
cd WebAssets && npm install && cd ..
node WebAssets/build.mjs

# 3. Compiler l'application et ses extensions
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcodebuild \
  -project QuickViewMarkdown.xcodeproj \
  -scheme QuickViewMarkdown \
  -configuration Release \
  -derivedDataPath build \
  build

# 4. Installer dans /Applications et activer les extensions
rm -rf "/Applications/Quick Markdown Editor.app"
cp -R "build/Build/Products/Release/Quick Markdown Editor.app" "/Applications/Quick Markdown Editor.app"
/System/Library/Frameworks/CoreServices.framework/Versions/Current/Frameworks/LaunchServices.framework/Versions/Current/Support/lsregister -f -R -trusted "/Applications/Quick Markdown Editor.app"
pluginkit -a "/Applications/Quick Markdown Editor.app/Contents/PlugIns/QuickViewMarkdownExtension.appex"
pluginkit -a "/Applications/Quick Markdown Editor.app/Contents/PlugIns/QuickViewMarkdownShare.appex"
pluginkit -e use -i com.maximekuil.QuickViewMarkdown.Extension
pluginkit -e use -i com.maximekuil.QuickViewMarkdown.Share
qlmanage -r && qlmanage -r cache
```

Si les extensions n'apparaissent pas immédiatement, vérifiez dans **Réglages Système → Général → Éléments d'ouverture et extensions → Coup d'œil / Partage**.

---

## Architecture

- `App/` : Application macOS compagnon (`QuickViewMarkdown.app`) avec rendu `WKWebView`.
- `Extension/` : Extension Quick Look (`QuickViewMarkdownExtension.appex`, `QLPreviewProvider`) exécutant `core-renderer.bundle.js` via `JavaScriptCore`.
- `ShareExtension/` : Extension de partage (`QuickViewMarkdownShare.appex`) pour copier le Markdown brut original depuis Quick Look.
- `Shared/` : Code Swift partagé (`HTMLTemplate.swift`).
- `WebAssets/` & `SharedWebResources/` : Moteur `markdown-it`, plugins, `KaTeX`, `Highlight.js`, `Mermaid`, `js-yaml` et feuilles de style embarquées.
