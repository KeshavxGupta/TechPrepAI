/**
 * Lexical Scope Tree, Nested Generic Type Parser, and Expression Type Resolver.
 * Replaces fragile regex/flat-map inference with real Tree-sitter AST traversal.
 */

import { getMembersForType } from './knowledgeBase.js';

function splitTopLevelCommas(str) {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '<' || ch === '[' || ch === '(') depth++;
    else if (ch === '>' || ch === ']' || ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function normalizeBaseType(rawBase, lang) {
  const b = (rawBase || '')
    .replace(/^std::/, '')
    .replace(/^java\.util\./, '')
    .replace(/^java\.lang\./, '')
    .replace(/[*&\s]+$/g, '')
    .trim();

  if (lang === 'java') {
    if (b === 'List' || b === 'ArrayList' || b === 'LinkedList') return 'list';
    if (b === 'Queue') return 'queue';
    if (b === 'Deque' || b === 'ArrayDeque') return 'deque';
    if (b === 'PriorityQueue') return 'priorityqueue';
    if (b === 'Stack') return 'stack';
    if (b === 'Map' || b === 'HashMap' || b === 'LinkedHashMap') return 'hashmap';
    if (b === 'TreeMap') return 'treemap';
    if (b === 'Set' || b === 'HashSet' || b === 'LinkedHashSet') return 'hashset';
    if (b === 'TreeSet') return 'treeset';
    if (b === 'String') return 'string';
    if (b === 'StringBuilder' || b === 'StringBuffer') return 'stringbuilder';
    if (b === 'ListNode') return 'listnode';
    if (b === 'TreeNode') return 'treenode';
    if (b === 'Integer' || b === 'int') return 'int';
    if (b === 'Long' || b === 'long') return 'long';
    if (b === 'Double' || b === 'double') return 'double';
    if (b === 'Boolean' || b === 'boolean') return 'boolean';
    if (b === 'Character' || b === 'char') return 'char';
    return b;
  }

  if (lang === 'cpp') {
    if (b === 'vector') return 'vector';
    if (b === 'string') return 'string';
    if (b === 'unordered_map') return 'unordered_map';
    if (b === 'map' || b === 'multimap') return 'map';
    if (b === 'unordered_set') return 'unordered_set';
    if (b === 'set' || b === 'multiset') return 'set';
    if (b === 'stack') return 'stack';
    if (b === 'queue') return 'queue';
    if (b === 'deque') return 'deque';
    if (b === 'priority_queue') return 'priority_queue';
    if (b === 'pair') return 'pair';
    if (b === 'bitset') return 'bitset';
    if (b === 'ListNode') return 'listnode';
    if (b === 'TreeNode') return 'treenode';
    return b;
  }

  if (lang === 'python') {
    if (b === 'list' || b === 'List') return 'list';
    if (b === 'dict' || b === 'Dict' || b === 'defaultdict' || b === 'Counter' || b === 'OrderedDict') return 'dict';
    if (b === 'set' || b === 'Set') return 'set';
    if (b === 'str') return 'str';
    if (b === 'deque') return 'deque';
    if (b === 'ListNode') return 'listnode';
    if (b === 'TreeNode') return 'treenode';
    return b;
  }

  return b;
}

/**
 * Parses nested generic types such as:
 * - C++: `unordered_map<int, vector<int>>`, `vector<vector<int>>`
 * - Java: `Map<Integer, List<Integer>>`, `int[][]`
 * - Python: `List[ListNode]`, `Dict[str, List[int]]`, `Optional[TreeNode]`
 */
export function parseTypeExpr(rawType, lang) {
  if (!rawType || typeof rawType !== 'string') return null;
  let t = rawType.trim().replace(/^const\s+/, '').replace(/[&\s]+$/, '');
  if (!t || t === 'auto' || t === 'var' || t === 'void') return null;

  if (t.endsWith('[]')) {
    const inner = parseTypeExpr(t.slice(0, -2), lang);
    return { base: 'array', args: inner ? [inner] : [], raw: rawType.trim() };
  }

  const angleIdx = t.indexOf('<');
  const bracketIdx = lang === 'python' ? t.indexOf('[') : -1;
  const openIdx = angleIdx !== -1 ? angleIdx : bracketIdx;
  const closeChar = angleIdx !== -1 ? '>' : ']';

  if (openIdx > 0 && t.endsWith(closeChar)) {
    const rawBase = t.slice(0, openIdx).trim();
    const innerStr = t.slice(openIdx + 1, -1).trim();
    const args = splitTopLevelCommas(innerStr).map((a) => parseTypeExpr(a, lang)).filter(Boolean);
    if (lang === 'python' && (rawBase === 'Optional' || rawBase === 'Union') && args.length > 0) {
      return args[0];
    }
    return { base: normalizeBaseType(rawBase, lang), args, raw: rawType.trim() };
  }

  const clean = t.replace(/\*+$/, '').trim();
  return { base: normalizeBaseType(clean, lang), args: [], raw: rawType.trim() };
}

export function formatTypeNode(typeNode) {
  if (!typeNode) return 'unknown';
  if (typeNode.raw) return typeNode.raw;
  if (!typeNode.args?.length) return typeNode.base;
  return `${typeNode.base}<${typeNode.args.map(formatTypeNode).join(', ')}>`;
}

function createScope(kind, name, node, parent = null) {
  return {
    kind,
    name,
    startLine: node ? node.startPosition.row + 1 : 1,
    startCol: node ? node.startPosition.column + 1 : 1,
    endLine: node ? node.endPosition.row + 1 : 1e9,
    endCol: node ? node.endPosition.column + 1 : 1e9,
    parent,
    symbols: new Map(), // name -> SymbolInfo
    children: [],
  };
}

function addSymbol(scope, sym) {
  const existing = scope.symbols.get(sym.name);
  if (existing && existing.symbolKind === 'variable' && sym.symbolKind === 'variable') {
    existing.reassignments = existing.reassignments || [];
    existing.reassignments.push({ line: sym.line, typeNode: sym.typeNode });
    if (sym.typeNode) existing.typeNode = sym.typeNode;
    return existing;
  }
  scope.symbols.set(sym.name, { references: [], ...sym });
  return sym;
}

function inferPythonExprNode(node, scope, line) {
  if (!node) return null;
  const t = node.type;
  if (t === 'list' || t === 'list_comprehension') return { base: 'list', args: [], raw: 'list' };
  if (t === 'dictionary' || t === 'dictionary_comprehension') return { base: 'dict', args: [], raw: 'dict' };
  if (t === 'set' || t === 'set_comprehension') return { base: 'set', args: [], raw: 'set' };
  if (t === 'string') return { base: 'str', args: [], raw: 'str' };
  if (t === 'integer') return { base: 'int', args: [], raw: 'int' };
  if (t === 'float') return { base: 'float', args: [], raw: 'float' };
  if (t === 'true' || t === 'false') return { base: 'bool', args: [], raw: 'bool' };
  if (t === 'identifier') {
    const sym = resolveSymbolInScope(scope, node.text, line);
    return sym?.typeNode || null;
  }
  if (t === 'call') {
    const fnText = node.childForFieldName('function')?.text || '';
    const short = fnText.split('.').pop();
    if (short === 'deque') return { base: 'deque', args: [], raw: 'collections.deque' };
    if (short === 'defaultdict' || short === 'Counter' || short === 'dict' || short === 'OrderedDict') {
      return { base: 'dict', args: [], raw: short };
    }
    if (short === 'set') return { base: 'set', args: [], raw: 'set' };
    if (short === 'list') return { base: 'list', args: [], raw: 'list' };
    if (short === 'str') return { base: 'str', args: [], raw: 'str' };
    if (short === 'ListNode') return { base: 'listnode', args: [], raw: 'ListNode' };
    if (short === 'TreeNode') return { base: 'treenode', args: [], raw: 'TreeNode' };
    const sym = resolveSymbolInScope(scope, short, line);
    if (sym?.symbolKind === 'class') return { base: sym.name, args: [], raw: sym.name };
    if (sym?.returnTypeNode) return sym.returnTypeNode;
  }
  return null;
}

function inferJsExprNode(node, scope, line) {
  if (!node) return null;
  const t = node.type;
  if (t === 'array') return { base: 'Array', args: [], raw: 'Array' };
  if (t === 'string' || t === 'template_string') return { base: 'string', args: [], raw: 'string' };
  if (t === 'number') return { base: 'number', args: [], raw: 'number' };
  if (t === 'new_expression') {
    const ctor = node.childForFieldName('constructor')?.text || '';
    if (ctor === 'ListNode') return { base: 'listnode', args: [], raw: 'ListNode' };
    if (ctor === 'TreeNode') return { base: 'treenode', args: [], raw: 'TreeNode' };
    if (ctor) return { base: ctor, args: [], raw: ctor };
  }
  if (t === 'identifier') {
    return resolveSymbolInScope(scope, node.text, line)?.typeNode || null;
  }
  return null;
}

export function resolveSymbolInScope(scope, name, line = 1e9) {
  let cur = scope;
  while (cur) {
    const sym = cur.symbols.get(name);
    if (sym) {
      if (sym.reassignments?.length) {
        let best = sym.typeNode;
        for (const r of sym.reassignments) {
          if (r.line <= line && r.typeNode) best = r.typeNode;
        }
        return { ...sym, typeNode: best };
      }
      return sym;
    }
    cur = cur.parent;
  }
  return null;
}

export function findInnermostScope(rootScope, line, col = 1) {
  let best = rootScope;
  const visit = (s) => {
    const afterStart = line > s.startLine || (line === s.startLine && col >= s.startCol);
    const beforeEnd =
      line < s.endLine ||
      (line === s.endLine && (col <= s.endCol || s.kind === 'function' || s.kind === 'class'));
    if (s.kind === 'global' || (afterStart && beforeEnd)) {
      best = s;
      for (const ch of s.children) visit(ch);
    }
  };
  visit(rootScope);
  return best;
}

/**
 * Builds the full lexical Scope Tree + Symbol Table from a Tree-sitter Tree.
 */
export function buildScopeModel(tree, lang) {
  if (!tree?.rootNode) return null;
  const rootScope = createScope('global', 'module', tree.rootNode, null);
  const allSymbols = []; // flat list for quick symbol search & document outline
  const classes = new Map(); // className -> Scope (holds fields & methods)
  const identifiers = []; // { name, line, col, endCol } for references/rename

  const registerSym = (scope, sym) => {
    const stored = addSymbol(scope, sym);
    allSymbols.push({ ...stored, scope });
    return stored;
  };

  const extractParams = (fnNode, fnScope) => {
    const paramsNode = fnNode.childForFieldName('parameters') || fnNode.childForFieldName('declarator')?.childForFieldName?.('parameters');
    const paramList = [];
    if (!paramsNode) return paramList;

    for (let i = 0; i < paramsNode.namedChildCount; i++) {
      const p = paramsNode.namedChild(i);
      if (!p) continue;
      let pName = null;
      let pTypeNode = null;
      if (lang === 'python') {
        if (p.type === 'identifier') pName = p.text;
        else if (p.type === 'typed_parameter' || p.type === 'typed_default_parameter') {
          pName = p.namedChildren[0]?.text;
          pTypeNode = parseTypeExpr(p.childForFieldName('type')?.text, 'python');
        } else if (p.type === 'default_parameter') {
          pName = p.childForFieldName('name')?.text;
        }
        if (pName === 'self' || pName === 'cls') continue;
      } else if (lang === 'cpp' || lang === 'java') {
        const typeText = p.childForFieldName('type')?.text || '';
        pTypeNode = parseTypeExpr(typeText, lang);
        const decl = p.childForFieldName('declarator');
        pName = decl?.childForFieldName?.('name')?.text || p.childForFieldName('name')?.text || (decl?.text || '').replace(/[*&\s\[\]]+/g, '').trim();
      } else if (lang === 'javascript') {
        pName = p.type === 'identifier' ? p.text : p.childForFieldName('left')?.text;
      }

      if (pName && /^[a-zA-Z_]\w*$/.test(pName)) {
        paramList.push({ name: pName, typeNode: pTypeNode });
        registerSym(fnScope, {
          name: pName,
          symbolKind: 'parameter',
          typeNode: pTypeNode,
          line: p.startPosition.row + 1,
          col: p.startPosition.column + 1,
          endLine: p.endPosition.row + 1,
          endCol: p.endPosition.column + 1,
        });
      }
    }
    return paramList;
  };

  const visit = (node, scope, currentClass = null) => {
    if (!node) return;
    const t = node.type;
    const line = node.startPosition.row + 1;

    if (t === 'identifier' || t === 'field_identifier' || t === 'type_identifier') {
      identifiers.push({
        name: node.text,
        line,
        col: node.startPosition.column + 1,
        endCol: node.endPosition.column + 1,
      });
    }

    // Imports (Python: import heapq, from collections import deque)
    if (lang === 'python' && (t === 'import_statement' || t === 'import_from_statement')) {
      for (let i = 0; i < node.namedChildCount; i++) {
        const ch = node.namedChild(i);
        if (ch.type === 'dotted_name' || ch.type === 'aliased_import') {
          const modName = ch.childForFieldName('alias')?.text || ch.childForFieldName('name')?.text || ch.text.split('.').pop();
          if (modName) {
            registerSym(scope, {
              name: modName,
              symbolKind: 'import',
              typeNode: { base: modName, args: [], raw: `module ${modName}` },
              line,
              col: ch.startPosition.column + 1,
              endLine: ch.endPosition.row + 1,
              endCol: ch.endPosition.column + 1,
            });
          }
        }
      }
    }

    // Class / Struct definitions
    if (t === 'class_definition' || t === 'class_declaration' || t === 'class_specifier' || t === 'struct_specifier') {
      const cname = node.childForFieldName('name')?.text;
      if (cname) {
        registerSym(scope, {
          name: cname,
          symbolKind: 'class',
          typeNode: { base: cname, args: [], raw: cname },
          line,
          col: node.startPosition.column + 1,
          endLine: node.endPosition.row + 1,
          endCol: node.endPosition.column + 1,
        });
        const classScope = createScope('class', cname, node, scope);
        scope.children.push(classScope);
        classes.set(cname, classScope);
        for (let i = 0; i < node.childCount; i++) visit(node.child(i), classScope, cname);
        return;
      }
    }

    // Function / Method definitions
    if (t === 'function_definition' || t === 'method_declaration' || t === 'constructor_declaration' || t === 'function_declaration') {
      const decl = node.childForFieldName('declarator');
      let fname = node.childForFieldName('name')?.text || decl?.childForFieldName?.('declarator')?.text || decl?.text || '';
      if (fname.includes('(')) fname = fname.split('(')[0].replace(/[*&\s]+/g, '').trim();
      const rawRet = node.childForFieldName('return_type')?.text || node.childForFieldName('type')?.text || '';
      const returnTypeNode = parseTypeExpr(rawRet, lang);

      const fnScope = createScope('function', fname || 'anonymous', node, scope);
      scope.children.push(fnScope);
      const params = extractParams(node, fnScope);

      if (fname && /^[a-zA-Z_]\w*$/.test(fname)) {
        registerSym(scope, {
          name: fname,
          symbolKind: currentClass ? 'method' : 'function',
          typeNode: returnTypeNode,
          returnTypeNode,
          params,
          ownerClass: currentClass,
          line,
          col: node.startPosition.column + 1,
          endLine: node.endPosition.row + 1,
          endCol: node.endPosition.column + 1,
        });
      }
      for (let i = 0; i < node.childCount; i++) {
        const ch = node.child(i);
        if (ch.type !== 'parameters' && ch.type !== 'formal_parameters') visit(ch, fnScope, currentClass);
      }
      return;
    }

    // Block / Loop scopes for proper shadowing (C++, Java, JS)
    if (t === 'for_statement' || t === 'enhanced_for_statement' || t === 'for_range_loop' || t === 'while_statement') {
      const loopScope = createScope('block', t, node, scope);
      scope.children.push(loopScope);
      if (lang === 'python' && t === 'for_statement') {
        const left = node.childForFieldName('left');
        if (left?.type === 'identifier') {
          registerSym(loopScope, {
            name: left.text,
            symbolKind: 'variable',
            typeNode: null,
            line,
            col: left.startPosition.column + 1,
            endLine: left.endPosition.row + 1,
            endCol: left.endPosition.column + 1,
          });
        }
      }
      for (let i = 0; i < node.childCount; i++) visit(node.child(i), loopScope, currentClass);
      return;
    }

    // Python assignments (including `self.field = ...`)
    if (lang === 'python' && t === 'assignment') {
      const left = node.childForFieldName('left');
      const right = node.childForFieldName('right');
      const typeAnn = node.childForFieldName('type');
      const inferred = parseTypeExpr(typeAnn?.text, 'python') || inferPythonExprNode(right, scope, line);
      if (left?.type === 'identifier') {
        registerSym(scope, {
          name: left.text,
          symbolKind: 'variable',
          typeNode: inferred,
          line,
          col: left.startPosition.column + 1,
          endLine: left.endPosition.row + 1,
          endCol: left.endPosition.column + 1,
        });
      } else if (left?.type === 'attribute' && left.childForFieldName('object')?.text === 'self' && currentClass && classes.has(currentClass)) {
        const fieldName = left.childForFieldName('attribute')?.text;
        if (fieldName) {
          registerSym(classes.get(currentClass), {
            name: fieldName,
            symbolKind: 'field',
            typeNode: inferred,
            line,
            col: left.startPosition.column + 1,
            endLine: left.endPosition.row + 1,
            endCol: left.endPosition.column + 1,
          });
        }
      }
    }

    // JS variable declarations
    if (lang === 'javascript' && (t === 'variable_declarator')) {
      const nameNode = node.childForFieldName('name');
      const valNode = node.childForFieldName('value');
      if (nameNode?.type === 'identifier') {
        registerSym(scope, {
          name: nameNode.text,
          symbolKind: 'variable',
          typeNode: inferJsExprNode(valNode, scope, line),
          line,
          col: nameNode.startPosition.column + 1,
          endLine: nameNode.endPosition.row + 1,
          endCol: nameNode.endPosition.column + 1,
        });
      }
    }

    // C++ / Java declarations, fields & fallback parameters (even inside ERROR nodes)
    if ((lang === 'cpp' || lang === 'java') && (t === 'declaration' || t === 'local_variable_declaration' || t === 'field_declaration' || t === 'formal_parameter' || t === 'parameter_declaration')) {
      const typeNode = node.childForFieldName('type');
      let typeText = typeNode?.text || '';
      const decl = node.childForFieldName('declarator');
      if (lang === 'java' && typeText === 'var' && decl) {
        const rhsType = decl.childForFieldName('value')?.childForFieldName('type')?.text;
        if (rhsType) typeText = rhsType;
      }
      const parsedType = parseTypeExpr(typeText, lang);
      const identNode = decl?.childForFieldName?.('name') || node.childForFieldName?.('name');
      const rawIdent = identNode?.text || (decl?.text || '').split('=')[0].replace(/[*&\s\[\]]+/g, '').trim();
      if (rawIdent && /^[a-zA-Z_]\w*$/.test(rawIdent)) {
        const isParam = t === 'formal_parameter' || t === 'parameter_declaration';
        if (!isParam || !scope.symbols.has(rawIdent)) {
          registerSym(scope, {
            name: rawIdent,
            symbolKind: isParam ? 'parameter' : (t === 'field_declaration' ? 'field' : 'variable'),
            typeNode: parsedType,
            line,
            col: (identNode || node).startPosition.column + 1,
            endLine: (identNode || node).endPosition.row + 1,
            endCol: (identNode || node).endPosition.column + 1,
          });
        }
      }
    }

    for (let i = 0; i < node.childCount; i++) {
      visit(node.child(i), scope, currentClass);
    }
  };

  visit(tree.rootNode, rootScope, null);
  return { rootScope, allSymbols, classes, identifiers };
}

/**
 * Resolves chained expressions like `head.next`, `queue.peek()`, `graph.get(node)`, `adj[u]`.
 */
export function resolveExpressionType(exprText, lang, scopeModel, line = 1e9, col = 1) {
  if (!exprText || !scopeModel) return null;
  const scope = findInnermostScope(scopeModel.rootScope, line, col);
  const expr = exprText.trim();

  // Handle `this` / `self`
  if (expr === 'this' || expr === 'self') {
    let cur = scope;
    while (cur) {
      if (cur.kind === 'class') return { base: cur.name, args: [], raw: cur.name };
      cur = cur.parent;
    }
    return null;
  }

  // Split chained `.` / `->` / `::` / `[...]` segments cleanly
  const segments = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);

    if (depth === 0 && (ch === '.' || (ch === '-' && expr[i + 1] === '>') || (ch === ':' && expr[i + 1] === ':'))) {
      if (cur.trim()) segments.push(cur.trim());
      cur = '';
      if (ch !== '.') i++;
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) segments.push(cur.trim());
  if (segments.length === 0) return null;

  const resolveIndexed = (baseTypeNode) => {
    if (!baseTypeNode) return null;
    if (baseTypeNode.base === 'unordered_map' || baseTypeNode.base === 'map' || baseTypeNode.base === 'dict' || baseTypeNode.base === 'hashmap') {
      return baseTypeNode.args?.[1] || null;
    }
    if (baseTypeNode.base === 'vector' || baseTypeNode.base === 'list' || baseTypeNode.base === 'array') {
      return baseTypeNode.args?.[0] || null;
    }
    if (baseTypeNode.base === 'string' || baseTypeNode.base === 'str') {
      return { base: lang === 'python' ? 'str' : 'char', args: [], raw: lang === 'python' ? 'str' : 'char' };
    }
    return null;
  };

  // Resolve base segment
  let seg0 = segments[0];
  let idxCount = 0;
  while (seg0.endsWith(']') && seg0.includes('[')) {
    const br = seg0.lastIndexOf('[');
    seg0 = seg0.slice(0, br).trim();
    idxCount++;
  }
  const fnCall0 = seg0.match(/^([a-zA-Z_]\w*)\s*\(.*\)$/);
  let currentType = null;
  if (seg0 === 'this' || seg0 === 'self') {
    currentType = resolveExpressionType(seg0, lang, scopeModel, line, col);
  } else if (fnCall0) {
    const sym = resolveSymbolInScope(scope, fnCall0[1], line);
    currentType = sym?.returnTypeNode || (sym?.symbolKind === 'class' ? { base: sym.name, args: [], raw: sym.name } : null);
  } else {
    const sym = resolveSymbolInScope(scope, seg0, line);
    currentType = sym?.typeNode || (scopeModel.classes.has(seg0) ? { base: seg0, args: [], raw: seg0 } : null);
    if (!currentType && getMembersForType(lang, seg0)) {
      currentType = { base: seg0, args: [], raw: seg0 };
    }
  }
  while (idxCount-- > 0 && currentType) currentType = resolveIndexed(currentType);

  // Walk remaining member/call segments
  for (let i = 1; i < segments.length && currentType; i++) {
    let seg = segments[i];
    let subIdx = 0;
    while (seg.endsWith(']') && seg.includes('[')) {
      seg = seg.slice(0, seg.lastIndexOf('[')).trim();
      subIdx++;
    }
    const callMatch = seg.match(/^([a-zA-Z_]\w*)\s*\((.*)\)$/);
    const memberName = callMatch ? callMatch[1] : seg;

    // 1. Check user-defined class scope
    const clsScope = scopeModel.classes.get(currentType.base);
    if (clsScope) {
      const memberSym = clsScope.symbols.get(memberName);
      currentType = memberSym?.returnTypeNode || memberSym?.typeNode || null;
    } else {
      // 2. Check DSA Knowledge Base
      const kbMembers = getMembersForType(lang, currentType.base);
      const entry = kbMembers?.find((m) => m.name === memberName);
      if (!entry) {
        currentType = null;
        break;
      }
      // Generic return type substitution (V, E, T, T1, T2)
      const rt = entry.returnType;
      if (rt === 'V' || rt === 'T2') currentType = currentType.args?.[1] || null;
      else if (rt === 'E' || rt === 'T' || rt === 'K' || rt === 'T1') currentType = currentType.args?.[0] || null;
      else if (rt && rt !== 'void' && rt !== 'None') currentType = { base: rt, args: [], raw: rt };
      else currentType = null;
    }

    while (subIdx-- > 0 && currentType) currentType = resolveIndexed(currentType);
  }

  return currentType;
}
