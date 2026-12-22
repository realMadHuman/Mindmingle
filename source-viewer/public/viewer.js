const GITHUB = 'https://github.com/realMadHuman/Mindmingle';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const href = (path) => `#/${path.split('/').map(encodeURIComponent).join('/')}`;
const formatSize = (bytes) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`);

const root = { name: '', path: '', dirs: new Map(), files: [] };
const folders = new Map([['', root]]);
const files = new Map();
const cache = new Map();
let navigation = 0;

function buildIndex(list) {
  for (const file of list) {
    const parts = file.path.split('/');
    const name = parts.pop();
    let folder = root;
    for (const part of parts) {
      if (!folder.dirs.has(part)) {
        const path = folder.path ? `${folder.path}/${part}` : part;
        const child = { name: part, path, dirs: new Map(), files: [] };
        folder.dirs.set(part, child);
        folders.set(path, child);
      }
      folder = folder.dirs.get(part);
    }
    const entry = { ...file, name };
    folder.files.push(entry);
    files.set(file.path, entry);
  }
}

const countFiles = (folder) =>
  folder.files.length + [...folder.dirs.values()].reduce((sum, dir) => sum + countFiles(dir), 0);

const fileLink = (file, label = file.name) => {
  const link = el('a', { href: href(file.path), textContent: label });
  link.dataset.path = file.path;
  return link;
};

function treeList(folder) {
  const list = el('ul');
  for (const dir of folder.dirs.values()) {
    const details = el('details', {}, el('summary', { textContent: dir.name }), treeList(dir));
    details.dataset.path = dir.path;
    list.append(el('li', {}, details));
  }
  for (const file of folder.files) list.append(el('li', {}, fileLink(file)));
  return list;
}

function syncTree(path) {
  for (const link of document.querySelectorAll('aside a[data-path]')) {
    if (link.dataset.path === path) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  for (const details of $('tree').querySelectorAll('details')) {
    if (path === details.dataset.path || path.startsWith(`${details.dataset.path}/`)) details.open = true;
  }
  $('tree').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
}

function renderCrumbs(path) {
  const parts = path ? path.split('/') : [];
  const nodes = [el('a', { href: '#/', textContent: 'Mindmingle' })];
  parts.forEach((part, i) => {
    nodes.push(el('span', { className: 'slash', textContent: '/' }));
    nodes.push(
      i === parts.length - 1
        ? el('strong', { textContent: part })
        : el('a', { href: href(parts.slice(0, i + 1).join('/')), textContent: part })
    );
  });
  $('crumbs').replaceChildren(...nodes);
}

const githubLink = (kind, path) =>
  el('a', {
    className: 'button',
    href: `${GITHUB}/${kind}/main/${path.split('/').map(encodeURIComponent).join('/')}`,
    target: '_blank',
    rel: 'noopener',
    textContent: 'Open on GitHub',
  });

function copyButton(code) {
  const button = el('button', { className: 'button', type: 'button', textContent: 'Copy code' });
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Copy failed';
    }
    setTimeout(() => (button.textContent = 'Copy code'), 1600);
  });
  return button;
}

const message = (title, text) =>
  el('div', { className: 'message' }, el('h1', { textContent: title }), el('p', { textContent: text }));

async function load(file) {
  if (!cache.has(file.id)) {
    const response = await fetch(`/files/${file.id}.json`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    cache.set(file.id, await response.json());
  }
  return cache.get(file.id);
}

function folderTable(folder) {
  const rows = el('ul', { className: 'listing' });
  const row = (link, meta, className) =>
    rows.append(el('li', { className }, link, el('span', { textContent: meta })));
  for (const dir of folder.dirs.values()) {
    const count = countFiles(dir);
    row(el('a', { href: href(dir.path), textContent: dir.name }), `${count} ${count === 1 ? 'file' : 'files'}`, 'dir');
  }
  for (const file of folder.files) row(fileLink(file), formatSize(file.size), 'file');
  return rows;
}

async function showFolder(folder, isCurrent) {
  $('actions').replaceChildren(githubLink('tree', folder.path));
  $('view').replaceChildren(folderTable(folder));
  const readme = folder.files.find((file) => file.name.toLowerCase() === 'readme.md');
  if (!readme) return;
  const { doc } = await load(readme);
  if (isCurrent() && doc) $('view').append(el('article', { className: 'readme', innerHTML: doc }));
}

async function showFile(file, isCurrent) {
  $('actions').replaceChildren(githubLink('blob', file.path));
  const slow = setTimeout(() => {
    if (isCurrent()) $('view').replaceChildren(el('div', { className: 'skeleton' }));
  }, 150);
  try {
    const { binary, code, lines } = await load(file);
    if (!isCurrent()) return;
    if (binary) {
      $('view').replaceChildren(message('No text to show', 'This is a binary file. Open it on GitHub to see it.'));
      return;
    }
    const codeNode = el('code', { innerHTML: code });
    const gutter = el('span', {
      className: 'gutter',
      textContent: Array.from({ length: lines }, (_, i) => i + 1).join('\n'),
    });
    gutter.setAttribute('aria-hidden', 'true');
    const pre = el('pre', { className: 'code', tabIndex: 0 }, gutter, codeNode);
    pre.setAttribute('aria-label', file.path);
    $('view').replaceChildren(
      el('p', { className: 'meta', textContent: `${lines} ${lines === 1 ? 'line' : 'lines'}, ${formatSize(file.size)}` }),
      pre
    );
    $('actions').prepend(copyButton(codeNode));
  } finally {
    clearTimeout(slow);
  }
}

async function route() {
  const current = ++navigation;
  const isCurrent = () => current === navigation;
  let path = '';
  try {
    path = decodeURIComponent(location.hash.replace(/^#\/?/, '')).replace(/\/$/, '');
  } catch {
    path = location.hash;
  }
  document.title = path ? `${path} - Mindmingle source code` : 'Mindmingle source code';
  renderCrumbs(path);
  syncTree(path);
  window.scrollTo(0, 0);
  $('view').setAttribute('aria-busy', 'true');
  try {
    if (folders.has(path)) await showFolder(folders.get(path), isCurrent);
    else if (files.has(path)) await showFile(files.get(path), isCurrent);
    else {
      $('actions').replaceChildren();
      $('view').replaceChildren(message('File not found', 'Nothing in the repository has this path. Pick a file from the list.'));
    }
  } catch {
    if (isCurrent()) {
      $('view').replaceChildren(message('This file did not load', 'Check your connection, then reload the page.'));
    }
  }
  if (isCurrent()) $('view').setAttribute('aria-busy', 'false');
}

function search() {
  const query = $('search').value.trim().toLowerCase();
  $('tree').hidden = Boolean(query);
  $('results').hidden = !query;
  if (!query) return;
  const matches = [...files.values()].filter((file) => file.path.toLowerCase().includes(query));
  $('results').replaceChildren(
    matches.length
      ? el('ul', {}, ...matches.map((file) => el('li', {}, fileLink(file, file.path))))
      : el('p', { textContent: 'No file matches. Try part of a file or folder name.' })
  );
}

$('search').addEventListener('input', search);
$('search').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') $('results').querySelector('a')?.click();
});
$('results').addEventListener('click', (event) => {
  if (!event.target.closest('a')) return;
  $('search').value = '';
  search();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.target === $('search')) return;
  event.preventDefault();
  $('search').focus();
});

try {
  const response = await fetch('/manifest.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  buildIndex((await response.json()).files);
  $('tree').replaceChildren(treeList(root));
  window.addEventListener('hashchange', route);
  await route();
} catch {
  $('view').replaceChildren(message('The file list did not load', 'Check your connection, then reload the page.'));
}
