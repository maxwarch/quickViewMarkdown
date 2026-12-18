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
    // Ignore invalid YAML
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

function calloutPlugin(md) {
  md.core.ruler.after('block', 'callouts', (state) => {
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== 'blockquote_open') continue;

      let depth = 1;
      let closeIdx = -1;
      for (let j = i + 1; j < tokens.length; j++) {
        if (tokens[j].type === 'blockquote_open') depth++;
        else if (tokens[j].type === 'blockquote_close') {
          depth--;
          if (depth === 0) {
            closeIdx = j;
            break;
          }
        }
      }
      if (closeIdx === -1) continue;

      // Find first inline token inside the first paragraph
      const pOpen = tokens[i + 1];
      const inline = tokens[i + 2];
      if (!pOpen || pOpen.type !== 'paragraph_open' || !inline || inline.type !== 'inline') continue;

      const match = inline.content.match(/^\[!([A-Za-z0-9_-]+)\]([+-])?(?:[ \t]+([^\n]+))?(?:\n([\s\S]*))?/);
      if (!match) continue;

      const rawType = match[1].toLowerCase();
      const fold = match[2] || '';
      const customTitle = match[3] ? match[3].trim() : '';
      const rest = match[4] || '';

      const type = CALLOUT_ALIASES[rawType] || 'note';
      const iconKey = CALLOUT_ICONS[type] ? type : (type === 'danger' || type === 'failure' || type === 'bug' ? 'caution' : 'note');
      const title = customTitle || rawType.charAt(0).toUpperCase() + rawType.slice(1);

      tokens[i].type = 'callout_open';
      tokens[i].tag = fold ? 'details' : 'div';
      tokens[i].meta = { type, fold, title, iconKey };
      tokens[closeIdx].type = 'callout_close';
      tokens[closeIdx].tag = fold ? 'details' : 'div';

      if (rest.trim()) {
        inline.content = rest;
        if (inline.children) {
          // Re-parse inline on next pass or update content
          inline.children = [];
          md.inline.parse(rest, md, state.env, inline.children);
        }
      } else {
        // Remove empty first paragraph
        const pCloseIdx = i + 3;
        if (tokens[pCloseIdx] && tokens[pCloseIdx].type === 'paragraph_close') {
          tokens.splice(i + 1, 3);
        }
      }
    }
  });

  md.renderer.rules.callout_open = (tokens, idx) => {
    const { type, fold, title, iconKey } = tokens[idx].meta;
    const tag = fold ? 'details' : 'div';
    const openAttr = fold === '+' ? ' open' : '';
    const titleTag = fold ? 'summary' : 'div';
    return `<${tag} class="callout callout-${type}"${openAttr}>\n<${titleTag} class="callout-title"><span class="callout-icon">${CALLOUT_ICONS[iconKey]}</span><span>${escapeHtml(title)}</span></${titleTag}>\n<div class="callout-body">\n`;
  };

  md.renderer.rules.callout_close = (tokens, idx) => {
    const tag = tokens[idx].tag || 'div';
    return `</div>\n</${tag}>\n`;
  };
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
    .use(calloutPlugin)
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
      </div>
      <pre><code class="hljs language-${escapeHtml(displayLang)}">${highlighted}</code></pre>
    </div>\n`;
  };

  return md;
}

const mdParser = createMarkdownParser();

globalThis.renderMarkdownToHTML = function renderMarkdownToHTML(markdownText) {
  const { frontmatter, body } = extractFrontmatter(markdownText || '');
  const fmHtml = frontmatter ? renderFrontmatterHtml(frontmatter) : '';
  const rawHtml = mdParser.render(body);
  return fmHtml + rawHtml;
};
