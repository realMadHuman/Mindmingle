// Turns every source file in the repository into a static, browsable site.
// Output: dist/index.html + assets, dist/manifest.json (file list) and
// dist/files/<id>.json (one per source file, fetched on demand).
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import hljs from 'highlight.js';
import { marked } from 'marked';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const dist = path.join(here, 'dist');

// Mirrors .gitignore: things that are never part of the repository on GitHub.
const SKIP_DIRS = new Set([
  '.git', '.netlify', 'node_modules', 'dist', 'dist-ssr', 'build', 'out', 'coverage',
  '.nyc_output', 'logs', '.cache', '.parcel-cache', '.idea', '.vscode', 'data', 'tmp', 'temp',
]);
const isSkippedFile = (name) =>
  // Real environment files can hold secrets; only the templates are published.
  (/^\.env(\.|$)/.test(name) && name !== '.env.example') ||
  name === '.DS_Store' ||
  /\.(log|local|pid)$/.test(name);

const LANGUAGES = {
  js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript', ts: 'typescript',
  tsx: 'typescript', json: 'json', css: 'css', html: 'xml', svg: 'xml', md: 'markdown',
  toml: 'ini', example: 'ini', yml: 'yaml', yaml: 'yaml', sh: 'bash',
};
const MAX_HIGHLIGHT_BYTES = 100_000; // lockfiles are shown as plain text

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* walk(full);
    } else if (entry.isFile() && !isSkippedFile(entry.name)) {
      yield full;
    }
  }
}

function render(filePath, buffer) {
  if (buffer.includes(0)) return { binary: true };
  const text = buffer.toString('utf8');
  const ext = filePath.split('.').pop().toLowerCase();
  const language = LANGUAGES[ext];
  const code =
    language && buffer.length <= MAX_HIGHLIGHT_BYTES
      ? hljs.highlight(text, { language }).value
      : escapeHtml(text);
  const lines = text === '' ? 0 : text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  return { code, lines, ...(ext === 'md' && { doc: marked.parse(text) }) };
}

await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, 'files'), { recursive: true });
await cp(path.join(here, 'public'), dist, { recursive: true });

const files = [];
for await (const full of walk(root)) {
  const filePath = path.relative(root, full).split(path.sep).join('/');
  const buffer = await readFile(full);
  const id = createHash('sha1').update(filePath).update('\0').update(buffer).digest('hex').slice(0, 16);
  await writeFile(path.join(dist, 'files', `${id}.json`), JSON.stringify(render(filePath, buffer)));
  files.push({ path: filePath, size: buffer.length, id });
}
files.sort((a, b) => a.path.localeCompare(b.path));
await writeFile(path.join(dist, 'manifest.json'), JSON.stringify({ files }));
console.log(`Published ${files.length} source files.`);
