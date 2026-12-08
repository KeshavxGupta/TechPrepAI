/**
 * Tree-sitter WASM Parser Manager.
 * Works in both Browser (via /wasm/tree-sitter.js) and Node.js (for automated tests).
 * Caches parsed trees per (docKey, version) so all providers share one AST parse.
 */

const SUPPORTED = new Set(['python', 'cpp', 'java', 'javascript']);
let initPromise = null;
const langCache = new Map();
const parserCache = new Map();
const treeCache = new Map(); // docKey -> { version, lang, code, tree }

function isNodeEnv() {
  return typeof window === 'undefined' && typeof process !== 'undefined' && Boolean(process.versions?.node);
}

function loadTreeSitterScript() {
  if (isNodeEnv()) {
    const modName = 'node:' + 'module';
    return import(/* @vite-ignore */ modName).then(({ createRequire }) => {
      const req = createRequire(import.meta.url);
      return req('../../../node_modules/web-tree-sitter/tree-sitter.js');
    });
  }
  if (window.TreeSitter) return Promise.resolve(window.TreeSitter);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-tree-sitter="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.TreeSitter));
      existing.addEventListener('error', reject);
      return;
    }
    const script = document.createElement('script');
    script.src = '/wasm/tree-sitter.js';
    script.async = true;
    script.dataset.treeSitter = 'true';
    script.onload = () => resolve(window.TreeSitter);
    script.onerror = () => reject(new Error('Failed to load /wasm/tree-sitter.js'));
    document.head.appendChild(script);
  });
}

function resolveWasmUrl(fileName) {
  if (isNodeEnv()) {
    const dirHref = new URL(/* @vite-ignore */ '.', import.meta.url).pathname;
    const base = decodeURIComponent(dirHref).replace(/^\/([A-Za-z]:)/, '$1');
    return `${base}../../../public/wasm/${fileName}`;
  }
  return `/wasm/${fileName}`;
}

function ensureInit() {
  if (!initPromise) {
    initPromise = loadTreeSitterScript()
      .then((Parser) =>
        Parser.init({
          locateFile: () => resolveWasmUrl('tree-sitter.wasm'),
        }).then(() => Parser)
      )
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  return initPromise;
}

export async function ensureLanguageParser(lang) {
  if (!SUPPORTED.has(lang)) return null;
  if (parserCache.has(lang)) return parserCache.get(lang);
  try {
    const Parser = await ensureInit();
    let language = langCache.get(lang);
    if (!language) {
      language = await Parser.Language.load(resolveWasmUrl(`tree-sitter-${lang}.wasm`));
      langCache.set(lang, language);
    }
    const parser = new Parser();
    parser.setLanguage(language);
    parserCache.set(lang, parser);
    return parser;
  } catch {
    return null;
  }
}

export function getCachedParser(lang) {
  return parserCache.get(lang) || null;
}

/**
 * Returns a cached Tree-sitter Tree for (docKey, version, lang, code).
 * Do NOT call tree.delete() on the returned tree; cache manages lifecycle.
 */
export function getParsedTree(lang, code, docKey = 'default', version = null) {
  const parser = parserCache.get(lang);
  if (!parser) return null;

  const cached = treeCache.get(docKey);
  if (cached && cached.lang === lang) {
    if (version !== null && cached.version === version) return cached.tree;
    if (version === null && cached.code === code) return cached.tree;
  }

  const tree = parser.parse(code);
  if (!tree) return null;

  if (cached?.tree) {
    try {
      cached.tree.delete();
    } catch {}
  }
  treeCache.set(docKey, { version, lang, code, tree });
  return tree;
}

export function extractSyntaxErrors(tree) {
  if (!tree?.rootNode) return [];
  const errors = [];
  const walk = (node) => {
    if (!node) return;
    const isMissingNode = typeof node.isMissing === 'function' ? node.isMissing() : Boolean(node.isMissing);
    const isErrorNode = node.type === 'ERROR';
    if (isErrorNode || isMissingNode) {
      errors.push({
        startLine: node.startPosition.row + 1,
        startCol: node.startPosition.column + 1,
        endLine: Math.max(node.startPosition.row + 1, node.endPosition.row + 1),
        endCol: Math.max(node.startPosition.column + 2, node.endPosition.column + 1),
        message: isMissingNode ? `Missing expected syntax near '${node.type}'` : 'Syntax error',
      });
      if (isErrorNode) return;
    }
    for (let i = 0; i < node.childCount; i++) {
      walk(node.child(i));
    }
  };
  walk(tree.rootNode);
  return errors;
}
