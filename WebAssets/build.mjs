import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname);
const outDir = path.resolve(root, '..', 'SharedWebResources');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.join(outDir, 'fonts'), { recursive: true });

await build({
  entryPoints: [path.join(root, 'src', 'renderer.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['safari17'],
  outfile: path.join(outDir, 'renderer.bundle.js'),
});

await build({
  entryPoints: [path.join(root, 'src', 'core-renderer.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['safari16'],
  outfile: path.join(outDir, 'core-renderer.bundle.js'),
});

await build({
  entryPoints: [path.join(root, 'src', 'editor.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['safari17'],
  outfile: path.join(outDir, 'editor.bundle.js'),
});

fs.copyFileSync(
  path.join(root, 'src', 'styles.css'),
  path.join(outDir, 'styles.css')
);

fs.copyFileSync(
  path.join(root, 'src', 'editor.css'),
  path.join(outDir, 'editor.css')
);

fs.copyFileSync(
  path.join(root, 'node_modules', 'mermaid', 'dist', 'mermaid.min.js'),
  path.join(outDir, 'mermaid.min.js')
);

fs.copyFileSync(
  path.join(root, 'node_modules', 'highlight.js', 'styles', 'github-adaptive.min.css'),
  path.join(outDir, 'github-adaptive.min.css')
);

fs.copyFileSync(
  path.join(root, 'node_modules', 'katex', 'dist', 'katex.min.css'),
  path.join(outDir, 'katex.min.css')
);

const katexFontsDir = path.join(root, 'node_modules', 'katex', 'dist', 'fonts');
for (const file of fs.readdirSync(katexFontsDir)) {
  if (file.endsWith('.woff2') || file.endsWith('.woff') || file.endsWith('.ttf')) {
    fs.copyFileSync(
      path.join(katexFontsDir, file),
      path.join(outDir, 'fonts', file)
    );
  }
}

console.log('Built SharedWebResources successfully.');
