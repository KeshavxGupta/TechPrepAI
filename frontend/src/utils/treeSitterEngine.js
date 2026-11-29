const SUPPORTED = new Set(['python', 'cpp', 'java', 'javascript']);
let initPromise = null;
const langCache = new Map();
const parserCache = new Map();

function loadTreeSitterScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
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

function ensureInit() {
  if (!initPromise) {
    initPromise = loadTreeSitterScript()
      .then((Parser) =>
        Parser.init({
          locateFile: () => '/wasm/tree-sitter.wasm',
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
      language = await Parser.Language.load(`/wasm/tree-sitter-${lang}.wasm`);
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

function classifyTypeText(rawType, lang) {
  const t = (rawType || '').trim();
  if (!t) return null;
  if (lang === 'cpp') {
    if (t.startsWith('vector')) return 'vector';
    if (t.includes('map')) return 'map';
    if (t.includes('set') && !t.startsWith('bitset')) return 'set';
    if (t.startsWith('bitset')) return 'bitset';
    if (t.startsWith('priority_queue')) return 'pq';
    if (t.startsWith('queue') || t.startsWith('deque')) return 'queue';
    if (t.startsWith('stack')) return 'stack';
    if (t.startsWith('pair')) return 'pair';
    if (t === 'string' || t === 'std::string') return 'string';
    if (t.includes('ListNode')) return 'listnode';
    if (t.includes('TreeNode')) return 'treenode';
  } else if (lang === 'java') {
    if (t.endsWith('[]')) return 'array';
    if (t.includes('Map')) return 'map';
    if (t.includes('Set')) return 'set';
    if (t.includes('List')) return 'list';
    if (t.includes('Queue') || t.includes('Deque') || t.startsWith('Stack')) return 'queue';
    if (t === 'StringBuilder' || t === 'StringBuffer') return 'stringbuilder';
    if (t === 'String') return 'string';
    if (t === 'ListNode') return 'listnode';
    if (t === 'TreeNode') return 'treenode';
  } else if (lang === 'python') {
    if (t.includes('ListNode')) return 'listnode';
    if (t.includes('TreeNode')) return 'treenode';
    if (t.includes('deque')) return 'deque';
    if (t.includes('dict') || t.includes('Dict') || t.includes('Counter') || t.includes('defaultdict')) return 'dict';
    if (t.includes('set') || t.includes('Set')) return 'set';
    if (t.includes('list') || t.includes('List')) return 'list';
    if (t === 'str') return 'str';
  }
  return t;
}

function inferPythonExprType(node) {
  if (!node) return null;
  const k = node.type;
  if (k === 'list' || k === 'list_comprehension') return 'list';
  if (k === 'dictionary' || k === 'dictionary_comprehension') return 'dict';
  if (k === 'set' || k === 'set_comprehension') return 'set';
  if (k === 'string') return 'str';
  if (k === 'call') {
    const fn = node.childForFieldName('function')?.text || '';
    if (fn.endsWith('deque')) return 'deque';
    if (fn === 'set') return 'set';
    if (fn === 'dict' || fn.endsWith('defaultdict') || fn.endsWith('Counter')) return 'dict';
    if (fn === 'list') return 'list';
    if (fn === 'ListNode') return 'listnode';
    if (fn === 'TreeNode') return 'treenode';
    if (/^[A-Z]\w*$/.test(fn)) return fn;
  }
  return null;
}

/**
 * Parse code with Tree-sitter WASM and extract syntax errors, document symbols,
 * class members, and in-scope variable types.
 */
export function analyzeWithTreeSitter(lang, code) {
  const parser = parserCache.get(lang);
  if (!parser) return null;

  const tree = parser.parse(code);
  if (!tree) return null;

  const errors = [];
  const symbols = [];
  const varTypes = new Map();
  const classMembers = new Map(); // className -> [[name, insertText, detail, kind]]
  const locals = new Map(); // name -> detail

  const visit = (node, currentClass = null) => {
    if (!node) return;

    const isMissingNode = typeof node.isMissing === 'function' ? node.isMissing() : Boolean(node.isMissing);
    const isErrorNode = node.type === 'ERROR' || (typeof node.isError === 'function' ? node.isError() : Boolean(node.isError));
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

    const t = node.type;

    // Classes / structs
    if (t === 'class_definition' || t === 'class_declaration' || t === 'class_specifier' || t === 'struct_specifier') {
      const nameNode = node.childForFieldName('name');
      const cname = nameNode?.text;
      if (cname) {
        symbols.push({
          name: cname,
          kind: 'Class',
          startLine: node.startPosition.row + 1,
          startCol: node.startPosition.column + 1,
          endLine: node.endPosition.row + 1,
          endCol: node.endPosition.column + 1,
        });
        if (!classMembers.has(cname)) classMembers.set(cname, []);
        currentClass = cname;
      }
    }

    // Functions / methods
    if (t === 'function_definition' || t === 'method_declaration' || t === 'constructor_declaration') {
      const nameNode = node.childForFieldName('name') || node.childForFieldName('declarator');
      let fname = nameNode?.text || '';
      if (fname.includes('(')) fname = fname.split('(')[0].replace(/[*&\s]+/g, '').trim();
      if (fname) {
        symbols.push({
          name: fname,
          kind: currentClass ? 'Method' : 'Function',
          startLine: node.startPosition.row + 1,
          startCol: node.startPosition.column + 1,
          endLine: node.endPosition.row + 1,
          endCol: node.endPosition.column + 1,
        });
        locals.set(fname, currentClass ? `method of ${currentClass}` : 'function');
        if (currentClass && classMembers.has(currentClass)) {
          classMembers.get(currentClass).push([fname, `${fname}($1)`, `Method of ${currentClass}`, 'Method']);
        }
      }
    }

    // Python assignments & typed parameters
    if (lang === 'python') {
      if (t === 'assignment') {
        const left = node.childForFieldName('left');
        const right = node.childForFieldName('right');
        const typeAnn = node.childForFieldName('type');
        if (left?.type === 'identifier') {
          const inferred = classifyTypeText(typeAnn?.text, 'python') || inferPythonExprType(right);
          if (inferred) varTypes.set(left.text, inferred);
          locals.set(left.text, inferred || 'variable');
        }
      } else if (t === 'typed_parameter' || t === 'typed_default_parameter') {
        const pName = node.namedChildren[0]?.text;
        const pType = node.childForFieldName('type')?.text;
        if (pName) {
          const ct = classifyTypeText(pType, 'python');
          if (ct) varTypes.set(pName, ct);
          locals.set(pName, ct || 'parameter');
        }
      } else if (t === 'identifier' && node.parent?.type === 'parameters') {
        locals.set(node.text, 'parameter');
      }
    }

    // C++ / Java declarations & parameters
    if (lang === 'cpp' || lang === 'java') {
      if (t === 'declaration' || t === 'local_variable_declaration' || t === 'field_declaration' || t === 'parameter_declaration' || t === 'formal_parameter') {
        const typeNode = node.childForFieldName('type');
        let typeText = typeNode?.text || '';
        const declNode = node.childForFieldName('declarator');
        if (lang === 'java' && typeText === 'var' && declNode) {
          const rhsType = declNode.childForFieldName('value')?.childForFieldName('type')?.text;
          if (rhsType) typeText = rhsType;
        }
        const ct = classifyTypeText(typeText, lang);
        const identNode = declNode?.childForFieldName?.('name') || node.childForFieldName?.('name');
        const rawIdent = identNode?.text || (declNode?.text || '').split('=')[0].replace(/[*&\s\[\]]+/g, '').trim();
        if (rawIdent && /^[a-zA-Z_]\w*$/.test(rawIdent)) {
          if (ct) varTypes.set(rawIdent, ct);
          locals.set(rawIdent, typeText || 'variable');
          if (currentClass && t === 'field_declaration' && classMembers.has(currentClass)) {
            classMembers.get(currentClass).push([rawIdent, rawIdent, `${typeText} field`, 'Property']);
          }
        }
      }
    }

    for (let i = 0; i < node.childCount; i++) {
      visit(node.child(i), currentClass);
    }
  };

  visit(tree.rootNode, null);
  tree.delete();

  return { errors, symbols, varTypes, classMembers, locals };
}
