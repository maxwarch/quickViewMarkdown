---
title: Démonstration Complète QuickView Markdown
author: Maxime
date: 2026-12-18
tags: [markdown, mermaid, katex, gfm, quicklook]
---

# Démonstration Complète Markdown :rocket:

[[toc]]

## 1. Callouts & Admonitions

> [!NOTE]
> Bloc de note standard façon GitHub / Obsidian.

> [!TIP] Astuce pratique
> Vous pouvez utiliser les raccourcis clavier comme <kbd>⌘</kbd> + <kbd>Espace</kbd>.

> [!IMPORTANT]
> Les diagrammes Mermaid et les formules KaTeX fonctionnent **100% hors-ligne**.

> [!WARNING]
> Vérifiez toujours vos expressions LaTeX avant publication.

> [!CAUTION]+ Bloc dépliable par défaut
> Contenu détaillé dans un bloc dépliable `<details>`.

## 2. Diagrammes Mermaid

### Organigramme (Flowchart)

```mermaid
flowchart TD
    A[Fichier .md] --> B{Quick Look}
    B -->|Texte| C[markdown-it + GFM]
    B -->|Diagramme| D[Mermaid SVG]
    B -->|Maths| E[KaTeX]
    C & D & E --> F[Rendu Natif macOS]
```

### Diagramme de séquence

```mermaid
sequenceDiagram
    participant Finder
    participant Extension as QuickViewMarkdownExtension
    participant WebKit as WKWebView
    Finder->>Extension: preparePreviewOfFile(at: url)
    Extension->>WebKit: loadHTMLString(html, baseURL)
    WebKit-->>Finder: Aperçu prêt (Clair / Sombre)
```

## 3. Mathématiques (KaTeX)

En ligne : $e^{i\pi} + 1 = 0$ et $\alpha^2 + \beta^2 = \gamma^2$.

En bloc :

$$
f(x) = \int_{-\infty}^{\infty} \hat{f}(\xi)\,e^{2\pi i \xi x}\,d\xi
$$

## 4. Code avec coloration syntaxique

```typescript
interface MarkdownPreview {
  mermaid: boolean;
  katex: boolean;
  callouts: boolean;
}

export function describe(p: MarkdownPreview): string {
  return `Mermaid=${p.mermaid}, KaTeX=${p.katex}`;
}
```

## 5. Tableaux, Tâches, Formatage étendu

| Syntaxe | Résultat | Notes |
| :--- | :---: | ---: |
| `==surligné==` | ==surligné== | Mark |
| `~~barré~~` | ~~barré~~ | GFM |
| `H~2~O` / `10^6^` | H~2~O / 10^6^ | Sub / Sup |

- [x] CommonMark & GitHub Flavored Markdown
- [x] Diagrammes Mermaid
- [x] Formules KaTeX
- [ ] Prochaine idée à ajouter

*[GFM]: GitHub Flavored Markdown

Terme
: Définition associée au terme[^note1].

<details>
<summary>Bloc HTML natif dépliable</summary>

Contenu HTML imbriqué avec **Markdown** à l'intérieur.

</details>

[^note1]: Note de bas de page générée automatiquement.
