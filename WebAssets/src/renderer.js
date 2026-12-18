import MarkdownIt from 'markdown-it';
import markdownItAbbr from 'markdown-it-abbr';
import markdownItAnchor from 'markdown-it-anchor';
import markdownItDeflist from 'markdown-it-deflist';
import { full as markdownItEmoji } from 'markdown-it-emoji';
import markdownItFootnote from 'markdown-it-footnote';
import markdownItMark from 'markdown-it-mark';
import markdownItSub from 'markdown-it-sub';
import markdownItSup from 'markdown-it-sup';
import markdownItTaskLists from 'markdown-it-task-lists';
import markdownItTexmath from 'markdown-it-texmath';
import markdownItTocDoneRight from 'markdown-it-toc-done-right';
import katex from 'katex';
import hljs from 'highlight.js';
import DOMPurify from 'dompurify';
import yaml from 'js-yaml';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(s) {
  return encodeURIComponent(
    String(s)
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
  );
}

function extractFrontmatter(src) {
  const match = src.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return { frontmatter: null, body: src };
  try {
    const parsed = yaml.load(match[1]);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { frontmatter: parsed, body: src.slice(match[0].length) };
    }
  } catch {
    // Not valid YAML frontmatter; leave as normal markdown
  }
  return { frontmatter: null, body: src };
}

function renderFrontmatterHtml(fm) {
  const entries = Object.entries(fm);
  if (entries.length === 0) return '';

  const rows = entries
    .map(([key, val]) => {
      let formatted;
      if (Array.isArray(val)) {
        formatted = val
          .map((item) => `<span class="fm-tag">${escapeHtml(String(item))}</span>`)
          .join(' ');
      } else if (val instanceof Date) {
        formatted = escapeHtml(val.toISOString().split('T')[0]);
      } else if (val && typeof val === 'object') {
        formatted = `<code>${escapeHtml(JSON.stringify(val))}</code>`;
      } else {
        formatted = escapeHtml(val == null ? '' : String(val));
      }
      return `<tr><th>${escapeHtml(key)}</th><td>${formatted}</td></tr>`;
    })
    .join('');

  return `<details class="frontmatter-card">
    <summary>Metadata (${entries.length})</summary>
    <table class="frontmatter-table"><tbody>${rows}</tbody></table>
  </details>`;
}

const CALLOUT_ALIASES = {
  note: 'note',
  info: 'info',
  tip: 'tip',
  hint: 'tip',
  important: 'important',
  warning: 'warning',
  caution: 'caution',
  attention: 'warning',
  danger: 'danger',
  error: 'danger',
  bug: 'bug',
  example: 'example',
  quote: 'quote',
  cite: 'quote',
  abstract: 'abstract',
  summary: 'abstract',
  tldr: 'abstract',
  todo: 'todo',
  success: 'success',
  check: 'success',
  done: 'success',
  question: 'question',
  help: 'question',
  faq: 'question',
  failure: 'failure',
  fail: 'failure',
  missing: 'failure',
};

const CALLOUT_ICONS = {
  note: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>',
  tip: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M8 1.5c-2.363 0-4 1.69-4 3.75 0 .984.424 1.625.984 2.304l.214.253c.223.264.47.556.673.848.284.411.537.896.621 1.49a.75.75 0 0 1-1.484.211c-.04-.282-.163-.547-.37-.847a8.456 8.456 0 0 0-.542-.68c-.084-.1-.173-.205-.268-.32C3.201 7.75 2.5 6.766 2.5 5.25 2.5 2.31 4.863 0 8 0s5.5 2.31 5.5 5.25c0 1.516-.701 2.5-1.328 3.259-.095.115-.184.22-.268.319-.207.245-.383.453-.541.681-.208.3-.33.565-.37.847a.751.751 0 0 1-1.485-.212c.084-.593.337-1.078.621-1.489.203-.292.45-.584.673-.848.075-.088.147-.173.213-.253.561-.679.985-1.32.985-2.304 0-2.06-1.637-3.75-4-3.75ZM5.75 12h4.5a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1 0-1.5ZM6 15.25a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 0 1.5h-2.5a.75.75 0 0 1-.75-.75Z"/></svg>',
  important: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v9.5A1.75 1.75 0 0 1 14.25 13H8.06l-2.573 2.573A1.458 1.458 0 0 1 3 14.543V13H1.75A1.75 1.75 0 0 1 0 11.25Zm1.75-.25a.25.25 0 0 0-.25.25v9.5c0 .138.112.25.25.25h2a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h6.5a.25.25 0 0 0 .25-.25v-9.5a.25.25 0 0 0-.25-.25Zm7 2.25v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"/></svg>',
  warning: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"/></svg>',
  caution: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M4.47.22A.749.749 0 0 1 5 0h6c.199 0 .389.079.53.22l4.25 4.25c.141.14.22.331.22.53v6a.749.749 0 0 1-.22.53l-4.25 4.25A.749.749 0 0 1 11 16H5a.749.749 0 0 1-.53-.22L.22 11.53A.749.749 0 0 1 0 11V5c0-.199.079-.389.22-.53Zm.84 1.28L1.5 5.31v5.38l3.81 3.81h5.38l3.81-3.81V5.31L10.69 1.5ZM8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4Zm0 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>',
};

function transformCallouts(container) {
  const blockquotes = container.querySelectorAll('blockquote');
  for (const bq of blockquotes) {
    const firstP = bq.querySelector(':scope > p:first-child');
    if (!firstP) continue;
    const rawHtml = firstP.innerHTML;
    const match = rawHtml.match(/^\[!([A-Za-z0-9_-]+)\]([+-])?(?:\s+([^\n<]+))?(?:<br\s*\/?>|\n)?([\s\S]*)/i);
    if (!match) continue;

    const rawType = match[1].toLowerCase();
    const fold = match[2] || '';
    const customTitle = match[3] ? match[3].trim() : '';
    const restOfFirstP = match[4] || '';

    const type = CALLOUT_ALIASES[rawType] || 'note';
    const iconKey = CALLOUT_ICONS[type] ? type : (type === 'danger' || type === 'failure' || type === 'bug' ? 'caution' : 'note');
    const title = customTitle || rawType.charAt(0).toUpperCase() + rawType.slice(1);

    const wrapper = document.createElement(fold ? 'details' : 'div');
    wrapper.className = `callout callout-${type}`;
    if (fold === '+') wrapper.setAttribute('open', '');

    const header = document.createElement(fold ? 'summary' : 'div');
    header.className = 'callout-title';
    header.innerHTML = `<span class="callout-icon">${CALLOUT_ICONS[iconKey]}</span><span>${escapeHtml(title)}</span>`;
    wrapper.appendChild(header);

    const body = document.createElement('div');
    body.className = 'callout-body';

    if (restOfFirstP.trim()) {
      const p = document.createElement('p');
      p.innerHTML = restOfFirstP;
      body.appendChild(p);
    }

    while (firstP.nextSibling) {
      body.appendChild(firstP.nextSibling);
    }
    wrapper.appendChild(body);
    bq.replaceWith(wrapper);
  }
}

function createMarkdownParser() {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    breaks: false,
  });

  md.use(markdownItAnchor, { slugify })
    .use(markdownItTocDoneRight, { slugify, listType: 'ul' })
    .use(markdownItFootnote)
    .use(markdownItTaskLists, { enabled: true, label: true, labelAfter: true })
    .use(markdownItDeflist)
    .use(markdownItAbbr)
    .use(markdownItMark)
    .use(markdownItSub)
    .use(markdownItSup)
    .use(markdownItEmoji)
    .use(markdownItTexmath, {
      engine: katex,
      delimiters: ['dollars', 'brackets'],
      katexOptions: { throwOnError: false, strict: false },
    });

  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx];
    const info = token.info ? token.info.trim() : '';
    const lang = info.split(/\s+/)[0].toLowerCase();
    const code = token.content;

    if (lang === 'mermaid') {
      return `<div class="mermaid-wrapper"><pre class="mermaid" data-mermaid-src="${escapeHtml(code)}">${escapeHtml(code)}</pre></div>\n`;
    }

    let highlighted = '';
    let displayLang = lang || 'text';
    if (lang && hljs.getLanguage(lang)) {
      try {
        highlighted = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
      } catch {
        highlighted = escapeHtml(code);
      }
    } else {
      try {
        const auto = hljs.highlightAuto(code);
        highlighted = auto.value;
        if (!lang && auto.language) {
          displayLang = auto.language;
        }
      } catch {
        highlighted = escapeHtml(code);
      }
    }

    return `<div class="code-block">
      <div class="code-header">
        <span class="code-lang">${escapeHtml(displayLang)}</span>
        <button class="copy-btn" type="button" aria-label="Copier le code">Copier</button>
      </div>
      <pre><code class="hljs language-${escapeHtml(displayLang)}">${highlighted}</code></pre>
    </div>\n`;
  };

  return md;
}

const mdParser = createMarkdownParser();

async function renderMermaidDiagrams(container) {
  if (typeof window.mermaid === 'undefined') return;
  const nodes = container.querySelectorAll('pre.mermaid');
  if (nodes.length === 0) return;

  const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  window.mermaid.initialize({
    startOnLoad: false,
    theme: isDark ? 'dark' : 'default',
    securityLevel: 'loose',
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif',
  });

  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    const src = el.getAttribute('data-mermaid-src') || el.textContent || '';
    const id = `mermaid-svg-${i}-${Date.now()}`;
    try {
      const { svg } = await window.mermaid.render(id, src);
      const rendered = document.createElement('div');
      rendered.className = 'mermaid-rendered';
      rendered.setAttribute('data-mermaid-src', src);
      rendered.innerHTML = svg;
      el.replaceWith(rendered);
    } catch (err) {
      document.getElementById(`d${id}`)?.remove();
      document.getElementById(id)?.remove();
      const errBox = document.createElement('div');
      errBox.className = 'mermaid-error';
      errBox.innerHTML = `<div class="mermaid-error-title">Erreur Mermaid</div><pre class="mermaid-error-msg">${escapeHtml(err?.message || String(err))}</pre><pre class="mermaid-error-src">${escapeHtml(src)}</pre>`;
      el.replaceWith(errBox);
    }
  }
}

function buildFloatingToc(container) {
  const existing = document.getElementById('floating-toc-root');
  if (existing) existing.remove();

  const headings = Array.from(container.querySelectorAll('h1, h2, h3, h4')).filter((h) => h.id);
  if (headings.length < 2) return;

  const root = document.createElement('div');
  root.id = 'floating-toc-root';
  root.className = 'floating-toc';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'toc-toggle-btn';
  toggle.title = 'Table des matières';
  toggle.innerHTML = '<svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor"><path d="M2 4a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm3.75-1.5a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5h-8.5Zm0 5a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5h-8.5Zm0 5a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5h-8.5ZM3 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0Zm-1 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"/></svg><span>Sommaire</span>';

  const panel = document.createElement('nav');
  panel.className = 'toc-panel';
  panel.hidden = true;

  const list = document.createElement('ul');
  for (const h of headings) {
    const level = Number(h.tagName.slice(1));
    const li = document.createElement('li');
    li.className = `toc-level-${level}`;
    const a = document.createElement('a');
    a.href = `#${h.id}`;
    a.textContent = h.textContent;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      h.scrollIntoView({ behavior: 'smooth', block: 'start' });
      panel.hidden = true;
    });
    li.appendChild(a);
    list.appendChild(li);
  }
  panel.appendChild(list);

  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
  });

  root.appendChild(toggle);
  root.appendChild(panel);
  document.body.appendChild(root);
}

function wireCopyButtons(container) {
  container.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const codeEl = btn.closest('.code-block')?.querySelector('pre code');
      if (!codeEl) return;
      try {
        await navigator.clipboard.writeText(codeEl.textContent || '');
        const old = btn.textContent;
        btn.textContent = 'Copié ✓';
        setTimeout(() => {
          btn.textContent = old;
        }, 1400);
      } catch {
        btn.textContent = 'Erreur';
      }
    });
  });
}

async function renderMarkdown(markdownText) {
  const container = document.getElementById('markdown-body');
  if (!container) return;

  const { frontmatter, body } = extractFrontmatter(markdownText || '');
  const fmHtml = frontmatter ? renderFrontmatterHtml(frontmatter) : '';
  const rawHtml = mdParser.render(body);

  const cleanHtml = DOMPurify.sanitize(fmHtml + rawHtml, {
    ADD_TAGS: ['details', 'summary', 'input', 'math', 'semantics', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub', 'mfrac', 'msqrt', 'mroot', 'mtable', 'mtr', 'mtd', 'mtext', 'mspace', 'annotation', 'button'],
    ADD_ATTR: ['type', 'checked', 'disabled', 'open', 'aria-hidden', 'aria-label', 'xmlns', 'encoding', 'mathvariant', 'data-mermaid-src'],
  });

  container.innerHTML = cleanHtml;
  transformCallouts(container);
  wireCopyButtons(container);
  buildFloatingToc(container);
  await renderMermaidDiagrams(container);
}

window.renderMarkdown = renderMarkdown;

if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', async () => {
    const container = document.getElementById('markdown-body');
    if (!container) return;
    const rendered = container.querySelectorAll('.mermaid-rendered');
    for (const node of rendered) {
      const src = node.getAttribute('data-mermaid-src');
      if (!src) continue;
      const pre = document.createElement('pre');
      pre.className = 'mermaid';
      pre.setAttribute('data-mermaid-src', src);
      pre.textContent = src;
      node.replaceWith(pre);
    }
    await renderMermaidDiagrams(container);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const sourceEl = document.getElementById('md-source');
  if (sourceEl) {
    renderMarkdown(sourceEl.value || sourceEl.textContent || '');
  }
});
