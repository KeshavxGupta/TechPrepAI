/**
 * Semantic & Syntax Diagnostics Engine for Python, C++, and Java.
 * Detects syntax errors, invalid member access on known types,
 * user-function argument count mismatches, and missing return statements.
 */

import { extractSyntaxErrors } from './astParser.js';
import { getMembersForType } from './knowledgeBase.js';
import { findInnermostScope, resolveExpressionType, resolveSymbolInScope } from './scopeAndTypes.js';

const BUILTIN_GLOBALS = {
  python: new Set([
    'len', 'range', 'enumerate', 'zip', 'sorted', 'reversed', 'min', 'max', 'sum', 'abs', 'all', 'any',
    'map', 'filter', 'int', 'float', 'str', 'bool', 'list', 'dict', 'set', 'tuple', 'ord', 'chr', 'bin',
    'hex', 'divmod', 'pow', 'round', 'isinstance', 'print', 'input', 'open', 'type', 'id', 'hash',
    'True', 'False', 'None', 'self', 'cls', 'Exception', 'ValueError', 'KeyError', 'IndexError',
    'ListNode', 'TreeNode', 'collections', 'heapq', 'bisect', 'math', 'itertools', 'functools',
  ]),
  cpp: new Set([
    'std', 'vector', 'string', 'unordered_map', 'map', 'unordered_set', 'set', 'multiset', 'multimap',
    'priority_queue', 'queue', 'deque', 'stack', 'pair', 'tuple', 'bitset', 'array', 'sort', 'stable_sort',
    'reverse', 'rotate', 'next_permutation', 'prev_permutation', 'lower_bound', 'upper_bound',
    'binary_search', 'max_element', 'min_element', 'accumulate', 'iota', 'unique', 'min', 'max', 'swap',
    'abs', 'gcd', 'lcm', 'pow', 'sqrt', 'stoi', 'stoll', 'to_string', 'make_pair', 'cout', 'cin', 'endl',
    'INT_MAX', 'INT_MIN', 'LLONG_MAX', 'LLONG_MIN', 'nullptr', 'true', 'false', 'ListNode', 'TreeNode',
    '__builtin_popcount', '__builtin_popcountll',
  ]),
  java: new Set([
    'System', 'Math', 'Arrays', 'Collections', 'Integer', 'Long', 'Double', 'Character', 'String',
    'StringBuilder', 'StringBuffer', 'List', 'ArrayList', 'LinkedList', 'Map', 'HashMap', 'TreeMap',
    'LinkedHashMap', 'Set', 'HashSet', 'TreeSet', 'LinkedHashSet', 'Queue', 'Deque', 'ArrayDeque',
    'PriorityQueue', 'Stack', 'Object', 'Comparator', 'ListNode', 'TreeNode', 'true', 'false', 'null',
  ]),
};

export function analyzeDiagnostics(tree, scopeModel, lang) {
  if (!tree?.rootNode || lang === 'javascript' || lang === 'typescript') return [];

  const diagnostics = extractSyntaxErrors(tree).map((e) => ({
    ...e,
    severity: 'Error',
  }));

  if (!scopeModel) return diagnostics;

  const builtins = BUILTIN_GLOBALS[lang] || new Set();

  const walk = (node) => {
    if (!node) return;
    const t = node.type;
    const line = node.startPosition.row + 1;
    const col = node.startPosition.column + 1;

    // 1. Invalid member access on known types
    if (
      (lang === 'python' && t === 'attribute') ||
      ((lang === 'cpp' || lang === 'java') && (t === 'field_expression' || t === 'field_access' || t === 'method_invocation'))
    ) {
      const objNode = node.childForFieldName('object') || node.childForFieldName('argument');
      const memberNode = node.childForFieldName('attribute') || node.childForFieldName('field') || node.childForFieldName('name');
      if (objNode && memberNode) {
        const objType = resolveExpressionType(objNode.text, lang, scopeModel, line, col);
        if (objType) {
          const clsScope = scopeModel.classes.get(objType.base);
          const kbMembers = getMembersForType(lang, objType.base);
          const memberName = memberNode.text;
          if (clsScope) {
            if (!clsScope.symbols.has(memberName)) {
              diagnostics.push({
                severity: 'Error',
                message: `'${memberName}' is not a member of class '${objType.base}'`,
                startLine: memberNode.startPosition.row + 1,
                startCol: memberNode.startPosition.column + 1,
                endLine: memberNode.endPosition.row + 1,
                endCol: memberNode.endPosition.column + 1,
              });
            }
          } else if (kbMembers) {
            if (!kbMembers.some((m) => m.name === memberName)) {
              diagnostics.push({
                severity: 'Error',
                message: `'${memberName}' is not a valid member of '${objType.base}' in ${lang}`,
                startLine: memberNode.startPosition.row + 1,
                startCol: memberNode.startPosition.column + 1,
                endLine: memberNode.endPosition.row + 1,
                endCol: memberNode.endPosition.column + 1,
              });
            }
          }
        }
      }
    }

    // 2. Argument count check on user-defined functions/methods
    if (t === 'call' || t === 'call_expression' || t === 'method_invocation') {
      const fnNode = node.childForFieldName('function') || node.childForFieldName('name');
      const argsNode = node.childForFieldName('arguments');
      if (fnNode && argsNode && fnNode.type === 'identifier') {
        const scope = findInnermostScope(scopeModel.rootScope, line, col);
        const sym = resolveSymbolInScope(scope, fnNode.text, line);
        if (sym && (sym.symbolKind === 'function' || sym.symbolKind === 'method') && Array.isArray(sym.params)) {
          const passedCount = argsNode.namedChildCount;
          if (passedCount !== sym.params.length && lang !== 'python') {
            diagnostics.push({
              severity: 'Warning',
              message: `'${sym.name}' expects ${sym.params.length} argument(s), got ${passedCount}`,
              startLine: fnNode.startPosition.row + 1,
              startCol: fnNode.startPosition.column + 1,
              endLine: fnNode.endPosition.row + 1,
              endCol: fnNode.endPosition.column + 1,
            });
          }
        }
      }
    }

    // 3. Missing return in non-void C++ / Java methods
    if ((lang === 'cpp' || lang === 'java') && (t === 'function_definition' || t === 'method_declaration')) {
      const retText = (node.childForFieldName('type')?.text || '').trim();
      const bodyNode = node.childForFieldName('body');
      if (retText && retText !== 'void' && bodyNode && !/\breturn\b/.test(bodyNode.text)) {
        const nameNode = node.childForFieldName('name') || node.childForFieldName('declarator');
        if (nameNode) {
          diagnostics.push({
            severity: 'Warning',
            message: `Non-void function '${nameNode.text.split('(')[0]}' has no return statement`,
            startLine: nameNode.startPosition.row + 1,
            startCol: nameNode.startPosition.column + 1,
            endLine: nameNode.endPosition.row + 1,
            endCol: nameNode.endPosition.column + 1,
          });
        }
      }
    }

    // 4. Undefined variable check in simple return/expression identifiers (conservative)
    if (t === 'return_statement') {
      for (let i = 0; i < node.namedChildCount; i++) {
        const ch = node.namedChild(i);
        if (ch.type === 'identifier' && !builtins.has(ch.text)) {
          const scope = findInnermostScope(scopeModel.rootScope, line, col);
          if (!resolveSymbolInScope(scope, ch.text, line)) {
            diagnostics.push({
              severity: 'Warning',
              message: `'${ch.text}' may be undefined in current scope`,
              startLine: ch.startPosition.row + 1,
              startCol: ch.startPosition.column + 1,
              endLine: ch.endPosition.row + 1,
              endCol: ch.endPosition.column + 1,
            });
          }
        }
      }
    }

    for (let i = 0; i < node.childCount; i++) walk(node.child(i));
  };

  walk(tree.rootNode);
  return diagnostics;
}
