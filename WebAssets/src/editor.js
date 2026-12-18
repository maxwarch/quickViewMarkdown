import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Markdown } from 'tiptap-markdown';

let editor = null;
let currentMode = 'visual'; // 'visual' | 'source' | 'preview'
let preservedFrontmatter = '';
let suppressNextUpdate = false;

function splitFrontmatter(src) {
  const match = (src || '').match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return { frontmatter: '', body: src || '' };
  return { frontmatter: match[0], body: src.slice(match[0].length) };
}

function postBridge(payload) {
  if (window.webkit?.messageHandlers?.editorBridge) {
    window.webkit.messageHandlers.editorBridge.postMessage(payload);
  }
}

function getFullMarkdown() {
  if (currentMode === 'source') {
    const ta = document.getElementById('raw-markdown-editor');
    return ta ? ta.value : '';
  }
  if (!editor) return '';
  const body = editor.storage.markdown.getMarkdown();
  if (preservedFrontmatter) {
    const sep = preservedFrontmatter.endsWith('\n') ? '\n' : '\n\n';
    return preservedFrontmatter.trimEnd() + sep + body;
  }
  return body;
}

function notifyChanged() {
  if (suppressNextUpdate) return;
  postBridge({ type: 'contentChanged', markdown: getFullMarkdown() });
}

function updateToolbarState() {
  if (!editor) return;
  document.querySelectorAll('[data-cmd]').forEach((btn) => {
    const cmd = btn.getAttribute('data-cmd');
    let active = false;
    switch (cmd) {
      case 'bold': active = editor.isActive('bold'); break;
      case 'italic': active = editor.isActive('italic'); break;
      case 'strike': active = editor.isActive('strike'); break;
      case 'highlight': active = editor.isActive('highlight'); break;
      case 'code': active = editor.isActive('code'); break;
      case 'subscript': active = editor.isActive('subscript'); break;
      case 'superscript': active = editor.isActive('superscript'); break;
      case 'bulletList': active = editor.isActive('bulletList'); break;
      case 'orderedList': active = editor.isActive('orderedList'); break;
      case 'taskList': active = editor.isActive('taskList'); break;
      case 'blockquote': active = editor.isActive('blockquote'); break;
      case 'codeBlock': active = editor.isActive('codeBlock'); break;
      case 'link': active = editor.isActive('link'); break;
      default: break;
    }
    btn.classList.toggle('is-active', active);
  });

  const headingSelect = document.getElementById('heading-select');
  if (headingSelect) {
    let val = 'p';
    for (let lvl = 1; lvl <= 6; lvl++) {
      if (editor.isActive('heading', { level: lvl })) {
        val = `h${lvl}`;
        break;
      }
    }
    headingSelect.value = val;
  }

  const tableBar = document.getElementById('table-context-bar');
  if (tableBar) {
    tableBar.hidden = !editor.isActive('table');
  }
}

async function setMode(mode) {
  if (mode === currentMode) return;
  const fullMd = getFullMarkdown();

  const visualPane = document.getElementById('visual-editor-pane');
  const sourcePane = document.getElementById('source-editor-pane');
  const previewPane = document.getElementById('preview-pane');
  const styleButtons = document.getElementById('toolbar-style-groups');

  if (mode === 'visual') {
    const { frontmatter, body } = splitFrontmatter(fullMd);
    preservedFrontmatter = frontmatter;
    suppressNextUpdate = true;
    editor.commands.setContent(body, false);
    suppressNextUpdate = false;
    visualPane.hidden = false;
    sourcePane.hidden = true;
    previewPane.hidden = true;
    styleButtons.classList.remove('is-disabled');
    updateToolbarState();
  } else if (mode === 'source') {
    const ta = document.getElementById('raw-markdown-editor');
    ta.value = fullMd;
    visualPane.hidden = true;
    sourcePane.hidden = false;
    previewPane.hidden = true;
    styleButtons.classList.add('is-disabled');
  } else if (mode === 'preview') {
    visualPane.hidden = true;
    sourcePane.hidden = true;
    previewPane.hidden = false;
    styleButtons.classList.add('is-disabled');
    if (typeof window.renderMarkdown === 'function') {
      await window.renderMarkdown(fullMd);
    }
  }

  currentMode = mode;
  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-mode') === mode);
  });
}

function execCommand(cmd, arg) {
  if (!editor || currentMode !== 'visual') return;
  const chain = editor.chain().focus();
  switch (cmd) {
    case 'undo': chain.undo().run(); break;
    case 'redo': chain.redo().run(); break;
    case 'bold': chain.toggleBold().run(); break;
    case 'italic': chain.toggleItalic().run(); break;
    case 'strike': chain.toggleStrike().run(); break;
    case 'highlight': chain.toggleHighlight().run(); break;
    case 'code': chain.toggleCode().run(); break;
    case 'subscript': chain.toggleSubscript().run(); break;
    case 'superscript': chain.toggleSuperscript().run(); break;
    case 'bulletList': chain.toggleBulletList().run(); break;
    case 'orderedList': chain.toggleOrderedList().run(); break;
    case 'taskList': chain.toggleTaskList().run(); break;
    case 'blockquote': chain.toggleBlockquote().run(); break;
    case 'codeBlock': chain.toggleCodeBlock().run(); break;
    case 'hr': chain.setHorizontalRule().run(); break;
    case 'table':
      chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
      break;
    case 'addRowAfter': chain.addRowAfter().run(); break;
    case 'deleteRow': chain.deleteRow().run(); break;
    case 'addColumnAfter': chain.addColumnAfter().run(); break;
    case 'deleteColumn': chain.deleteColumn().run(); break;
    case 'deleteTable': chain.deleteTable().run(); break;
    case 'link': {
      if (editor.isActive('link')) {
        chain.unsetLink().run();
      } else {
        const href = window.prompt('URL du lien :', 'https://');
        if (href && href.trim()) {
          chain.setLink({ href: href.trim() }).run();
        }
      }
      break;
    }
    case 'mermaid': {
      chain
        .insertContent([
          {
            type: 'codeBlock',
            attrs: { language: 'mermaid' },
            content: [
              {
                type: 'text',
                text: 'flowchart TD\n    A[Début] --> B[Action]\n    B --> C[Fin]',
              },
            ],
          },
          { type: 'paragraph' },
        ])
        .run();
      break;
    }
    case 'math': {
      chain
        .insertContent([
          {
            type: 'paragraph',
            content: [{ type: 'text', text: '$$\nE = mc^2\n$$' }],
          },
        ])
        .run();
      break;
    }
    case 'callout': {
      const kind = (arg || 'NOTE').toUpperCase();
      chain
        .insertContent(`> [!${kind}]\n> `)
        .run();
      break;
    }
    default:
      break;
  }
  updateToolbarState();
}

function buildToolbar() {
  const toolbar = document.getElementById('editor-toolbar');
  if (!toolbar) return;

  toolbar.innerHTML = `
    <div id="toolbar-style-groups" class="toolbar-groups">
      <div class="tb-group">
        <button type="button" class="tb-btn" data-cmd="undo" title="Annuler (⌘Z)">↩</button>
        <button type="button" class="tb-btn" data-cmd="redo" title="Rétablir (⇧⌘Z)">↪</button>
      </div>
      <div class="tb-group">
        <select id="heading-select" class="tb-select" title="Style de paragraphe">
          <option value="p">Paragraphe</option>
          <option value="h1">Titre 1</option>
          <option value="h2">Titre 2</option>
          <option value="h3">Titre 3</option>
          <option value="h4">Titre 4</option>
          <option value="h5">Titre 5</option>
          <option value="h6">Titre 6</option>
        </select>
      </div>
      <div class="tb-group">
        <button type="button" class="tb-btn" data-cmd="bold" title="Gras (⌘B)"><b>G</b></button>
        <button type="button" class="tb-btn" data-cmd="italic" title="Italique (⌘I)"><i>I</i></button>
        <button type="button" class="tb-btn" data-cmd="strike" title="Barré"><s>S</s></button>
        <button type="button" class="tb-btn" data-cmd="highlight" title="Surligner"><mark>H</mark></button>
        <button type="button" class="tb-btn tb-mono" data-cmd="code" title="Code inline">&lt;/&gt;</button>
        <button type="button" class="tb-btn" data-cmd="subscript" title="Indice">x₂</button>
        <button type="button" class="tb-btn" data-cmd="superscript" title="Exposant">x²</button>
      </div>
      <div class="tb-group">
        <button type="button" class="tb-btn" data-cmd="bulletList" title="Liste à puces">• Liste</button>
        <button type="button" class="tb-btn" data-cmd="orderedList" title="Liste numérotée">1. Liste</button>
        <button type="button" class="tb-btn" data-cmd="taskList" title="Liste de tâches">☑ Tâches</button>
      </div>
      <div class="tb-group">
        <button type="button" class="tb-btn" data-cmd="blockquote" title="Citation">❝</button>
        <button type="button" class="tb-btn" data-cmd="codeBlock" title="Bloc de code">{ }</button>
        <button type="button" class="tb-btn" data-cmd="table" title="Insérer un tableau 3×3">⊞ Tableau</button>
        <button type="button" class="tb-btn" data-cmd="hr" title="Ligne horizontale">―</button>
        <button type="button" class="tb-btn" data-cmd="link" title="Lien">🔗</button>
      </div>
      <div class="tb-group">
        <select id="callout-select" class="tb-select" title="Insérer un Callout">
          <option value="">Callout…</option>
          <option value="NOTE">Note</option>
          <option value="TIP">Astuce (Tip)</option>
          <option value="IMPORTANT">Important</option>
          <option value="WARNING">Attention</option>
          <option value="CAUTION">Danger</option>
        </select>
        <button type="button" class="tb-btn" data-cmd="mermaid" title="Insérer un diagramme Mermaid">◇ Mermaid</button>
        <button type="button" class="tb-btn" data-cmd="math" title="Insérer une formule LaTeX">∑ Math</button>
      </div>
    </div>
    <div class="tb-mode-switch">
      <button type="button" class="tb-mode-btn is-active" data-mode="visual">Visuel</button>
      <button type="button" class="tb-mode-btn" data-mode="preview">Aperçu</button>
      <button type="button" class="tb-mode-btn" data-mode="source">Markdown</button>
    </div>
  `;

  toolbar.querySelectorAll('[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      execCommand(btn.getAttribute('data-cmd'));
    });
  });

  toolbar.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setMode(btn.getAttribute('data-mode'));
    });
  });

  const headingSelect = document.getElementById('heading-select');
  headingSelect?.addEventListener('change', (e) => {
    const val = e.target.value;
    if (!editor || currentMode !== 'visual') return;
    if (val === 'p') {
      editor.chain().focus().setParagraph().run();
    } else {
      const level = Number(val.slice(1));
      editor.chain().focus().toggleHeading({ level }).run();
    }
    updateToolbarState();
  });

  const calloutSelect = document.getElementById('callout-select');
  calloutSelect?.addEventListener('change', (e) => {
    const kind = e.target.value;
    if (kind) {
      execCommand('callout', kind);
      e.target.value = '';
    }
  });

  const tableBar = document.getElementById('table-context-bar');
  if (tableBar) {
    tableBar.innerHTML = `
      <span>Tableau :</span>
      <button type="button" class="tb-btn" data-tcmd="addRowAfter">+ Ligne</button>
      <button type="button" class="tb-btn" data-tcmd="deleteRow">- Ligne</button>
      <button type="button" class="tb-btn" data-tcmd="addColumnAfter">+ Colonne</button>
      <button type="button" class="tb-btn" data-tcmd="deleteColumn">- Colonne</button>
      <button type="button" class="tb-btn tb-danger" data-tcmd="deleteTable">Supprimer</button>
    `;
    tableBar.querySelectorAll('[data-tcmd]').forEach((btn) => {
      btn.addEventListener('click', () => execCommand(btn.getAttribute('data-tcmd')));
    });
  }
}

function initEditor(initialMarkdown) {
  const { frontmatter, body } = splitFrontmatter(initialMarkdown);
  preservedFrontmatter = frontmatter;

  buildToolbar();

  const mountEl = document.getElementById('tiptap-editor');
  editor = new Editor({
    element: mountEl,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
      }),
      Highlight,
      Subscript,
      Superscript,
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      Link.configure({ openOnClick: false }),
      Placeholder.configure({
        placeholder: 'Commencez à écrire en Markdown ou utilisez la barre de style…',
      }),
      Markdown.configure({
        html: true,
        tightLists: true,
        bulletListMarker: '-',
        transformPastedText: true,
        transformCopiedText: true,
      }),
    ],
    content: body,
    onUpdate: () => {
      updateToolbarState();
      notifyChanged();
    },
    onSelectionUpdate: () => {
      updateToolbarState();
    },
  });

  const rawTa = document.getElementById('raw-markdown-editor');
  rawTa?.addEventListener('input', () => {
    notifyChanged();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      postBridge({ type: 'saveRequested', markdown: getFullMarkdown() });
    }
  });

  updateToolbarState();
}

window.loadMarkdownDocument = function loadMarkdownDocument(markdownText) {
  const { frontmatter, body } = splitFrontmatter(markdownText || '');
  preservedFrontmatter = frontmatter;
  if (currentMode === 'source') {
    const rawTa = document.getElementById('raw-markdown-editor');
    if (rawTa) rawTa.value = markdownText || '';
  } else if (currentMode === 'preview') {
    if (typeof window.renderMarkdown === 'function') {
      window.renderMarkdown(markdownText || '');
    }
  } else if (editor) {
    suppressNextUpdate = true;
    editor.commands.setContent(body, false);
    suppressNextUpdate = false;
    updateToolbarState();
  }
};

window.getMarkdownDocument = function getMarkdownDocument() {
  return getFullMarkdown();
};

document.addEventListener('DOMContentLoaded', () => {
  const sourceEl = document.getElementById('md-source');
  const initial = sourceEl ? (sourceEl.value || sourceEl.textContent || '') : '';
  initEditor(initial);
});
