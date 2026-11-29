/**
 * Pure IntelliSense Query Engine + Monaco Provider Registration.
 * Exports testable query functions (completions, hover, signature help,
 * go-to-definition, references, rename) and wires them into Monaco.
 */

import { ensureLanguageParser, getParsedTree } from './astParser.js';
import { detectCompletionContext, parseActiveCall } from './contextDetector.js';
import { analyzeDiagnostics } from './diagnostics.js';
import { DSA_KEYWORDS, DSA_TYPES, getMembersForType } from './knowledgeBase.js';
import {
  buildScopeModel,
  findInnermostScope,
  formatTypeNode,
  resolveExpressionType,
  resolveSymbolInScope,
} from './scopeAndTypes.js';
import { getSnippetsForContext } from './snippets.js';

const scopeCache = new Map(); // docKey -> { version, lang, code, scopeModel }
const attachedEditors = new WeakSet();
let registered = false;

function getScopeForDoc(lang, code, docKey = 'default', version = null) {
  const cached = scopeCache.get(docKey);
  if (cached && cached.lang === lang) {
    if (version !== null && cached.version === version) return cached.scopeModel;
    if (version === null && cached.code === code) return cached.scopeModel;
  }
  const tree = getParsedTree(lang, code, docKey, version);
  if (!tree) return null;
  const scopeModel = buildScopeModel(tree, lang);
  scopeCache.set(docKey, { version, lang, code, scopeModel });
  return scopeModel;
}

function neutralizeIncompleteMember(code, lineNumber, column, lang) {
  const lines = code.split('\n');
  const idx = lineNumber - 1;
  if (idx < 0 || idx >= lines.length) return code;
  const line = lines[idx];
  const prefix = line.slice(0, Math.max(0, column - 1));
  const suffix = line.slice(Math.max(0, column - 1));
  // Replace trailing incomplete `expr.` / `expr->` on cursor line with `;` (or `pass` in Python)
  // so Tree-sitter keeps enclosing scopes & parameters intact while editing.
  const cleanedPrefix = prefix.replace(/(?:[a-zA-Z_]\w*(?:\([^)]*\)|\[[^\]]*\])?(?:\.|->|::))+[a-zA-Z_]*\w*$/, lang === 'python' ? 'pass' : ';');
  if (cleanedPrefix === prefix) return code;
  lines[idx] = cleanedPrefix + suffix;
  return lines.join('\n');
}

export function getCompletionsForPosition({ code, lang, lineNumber, column, scopeModel }) {
  const ctx = detectCompletionContext(code, lineNumber, column, lang);

  // 1. Member access (`obj.`, `head.next.`, `graph.get(node).`, `q.peek().`)
  if (ctx.kind === 'member') {
    let activeScopeModel = scopeModel;
    // If incomplete `obj.` caused an ERROR node that broke scope boundaries, parse neutralized code
    const sanitized = neutralizeIncompleteMember(code, lineNumber, column, lang);
    if (sanitized !== code) {
      const cleanTree = getParsedTree(lang, sanitized, `__clean_${lang}`, null);
      if (cleanTree) activeScopeModel = buildScopeModel(cleanTree, lang);
    }
    if (!activeScopeModel) return [];
    const receiverType = resolveExpressionType(ctx.receiverExpr, lang, activeScopeModel, lineNumber, column);
    if (!receiverType) return []; // Strict: never dump global catalog for unknown receiver types

    const items = [];
    const clsScope = activeScopeModel.classes.get(receiverType.base);
    if (clsScope) {
      for (const sym of clsScope.symbols.values()) {
        const paramSig = sym.params ? sym.params.map((p, idx) => `\${${idx + 1}:${p.name}}`).join(', ') : '';
        items.push({
          label: sym.name,
          kind: sym.symbolKind === 'method' ? 'Method' : 'Property',
          insertText: sym.symbolKind === 'method' ? `${sym.name}(${paramSig})` : sym.name,
          detail: sym.typeNode ? formatTypeNode(sym.typeNode) : sym.symbolKind,
          documentation: `Member of ${receiverType.base}`,
          sortText: `0_${sym.name}`,
          isSnippet: sym.symbolKind === 'method',
        });
      }
      return items;
    }

    const kbMembers = getMembersForType(lang, receiverType.base);
    if (!kbMembers) return [];
    return kbMembers.map((m) => ({
      label: m.name,
      kind: m.kind,
      insertText: m.insertText,
      detail: `${m.returnType} • ${m.complexity}`,
      documentation: m.params !== null
        ? `${m.name}(${m.params.join(', ')}) -> ${m.returnType}\n${m.description}`
        : `${m.name}: ${m.returnType}\n${m.description}`,
      sortText: `0_${m.name}`,
      isSnippet: true,
    }));
  }

  // 2. Import / Definition header: avoid noisy completions
  if (ctx.kind === 'definition' || ctx.kind === 'import') return [];

  // 3. Non-member contexts: rank in-scope symbols > keywords/types > DSA snippets
  const dedup = new Map();
  const addItem = (item) => {
    if (!dedup.has(item.label)) dedup.set(item.label, item);
  };

  if (scopeModel) {
    let cur = findInnermostScope(scopeModel.rootScope, lineNumber, column);
    // In Python, trailing indented blank lines sit just after `function_definition.endLine`
    if (lang === 'python' && cur === scopeModel.rootScope && column > 1) {
      const candidate = [...scopeModel.rootScope.children]
        .reverse()
        .find((s) => s.startLine <= lineNumber);
      if (candidate) cur = candidate;
    }
    let depth = 0;
    while (cur) {
      for (const sym of cur.symbols.values()) {
        if (sym.symbolKind === 'variable' || sym.symbolKind === 'parameter') {
          if (sym.line > lineNumber) continue;
        }
        const isFn = sym.symbolKind === 'function' || sym.symbolKind === 'method';
        const paramSnip = isFn && sym.params?.length
          ? sym.params.map((p, i) => `\${${i + 1}:${p.name}}`).join(', ')
          : '';
        addItem({
          label: sym.name,
          kind: sym.symbolKind === 'class' ? 'Class' : isFn ? 'Method' : 'Variable',
          insertText: isFn ? `${sym.name}(${paramSnip})` : sym.name,
          detail: sym.typeNode ? formatTypeNode(sym.typeNode) : sym.symbolKind,
          documentation: sym.params
            ? `${sym.name}(${sym.params.map((p) => p.name).join(', ')})`
            : `Defined on line ${sym.line}`,
          sortText: `0_${depth}_${sym.name}`,
          isSnippet: isFn,
        });
      }
      cur = cur.parent;
      depth++;
    }
  }

  for (const [label, insertText, detail, kind] of DSA_KEYWORDS[lang] || []) {
    addItem({
      label,
      kind,
      insertText,
      detail,
      documentation: detail,
      sortText: `1_${label}`,
      isSnippet: true,
    });
  }

  for (const [label, insertText, detail] of getSnippetsForContext(lang, ctx.kind)) {
    addItem({
      label,
      kind: 'Snippet',
      insertText,
      detail,
      documentation: detail,
      sortText: `2_${label}`,
      isSnippet: true,
    });
  }

  return [...dedup.values()];
}

export function getHoverForPosition({ code, lang, lineNumber, column, word, scopeModel }) {
  if (!word) return null;
  if (scopeModel) {
    const scope = findInnermostScope(scopeModel.rootScope, lineNumber, column);
    const sym = resolveSymbolInScope(scope, word, lineNumber);
    if (sym) {
      const sig = sym.params
        ? `${sym.name}(${sym.params.map((p) => (p.typeNode ? `${formatTypeNode(p.typeNode)} ${p.name}` : p.name)).join(', ')})`
        : sym.name;
      const typeStr = sym.typeNode ? `: ${formatTypeNode(sym.typeNode)}` : '';
      return {
        title: `${sig}${typeStr}`,
        body: `${sym.symbolKind} (line ${sym.line})`,
      };
    }
  }

  for (const [typeName, members] of Object.entries(DSA_TYPES[lang] || {})) {
    const found = members.find((m) => m.name === word);
    if (found) {
      return {
        title: found.params !== null ? `${typeName}.${found.name}(${found.params.join(', ')}) -> ${found.returnType}` : `${typeName}.${found.name}: ${found.returnType}`,
        body: `${found.description} (${found.complexity})`,
      };
    }
  }
  return null;
}

export function getSignatureHelpForPosition({ code, lang, lineNumber, column, scopeModel }) {
  const lines = code.split('\n');
  let textUpToCursor = '';
  for (let i = 0; i < Math.min(lineNumber - 1, lines.length); i++) textUpToCursor += lines[i] + '\n';
  textUpToCursor += (lines[lineNumber - 1] || '').slice(0, Math.max(0, column - 1));

  const call = parseActiveCall(textUpToCursor);
  if (!call) return null;

  const { calleeExpr, activeParam } = call;
  const parts = calleeExpr.split(/(?:\.|->|::)/);

  // 1. Member method call: e.g. `q.peek(`, `map.getOrDefault(`, `Arrays.sort(`
  if (parts.length >= 2 && scopeModel) {
    const methodName = parts[parts.length - 1];
    const receiverExpr = calleeExpr.slice(0, calleeExpr.length - methodName.length - 1).replace(/(?:-|::)$/, '');
    const receiverType = resolveExpressionType(receiverExpr, lang, scopeModel, lineNumber, column);
    if (receiverType) {
      const clsScope = scopeModel.classes.get(receiverType.base);
      const clsMethod = clsScope?.symbols.get(methodName);
      if (clsMethod?.params) {
        const params = clsMethod.params.map((p) => (p.typeNode ? `${formatTypeNode(p.typeNode)} ${p.name}` : p.name));
        return {
          label: `${methodName}(${params.join(', ')})`,
          documentation: `Method of ${receiverType.base}`,
          parameters: params,
          activeParameter: Math.min(Math.max(0, params.length - 1), activeParam),
        };
      }
      const kbMembers = getMembersForType(lang, receiverType.base);
      const kbEntry = kbMembers?.find((m) => m.name === methodName && Array.isArray(m.params));
      if (kbEntry) {
        return {
          label: `${kbEntry.name}(${kbEntry.params.join(', ')}) -> ${kbEntry.returnType}`,
          documentation: `${kbEntry.description} (${kbEntry.complexity})`,
          parameters: kbEntry.params,
          activeParameter: Math.min(Math.max(0, kbEntry.params.length - 1), activeParam),
        };
      }
    }
  }

  // 2. Direct function call (user-defined or static module function)
  const fnName = parts[parts.length - 1];
  if (scopeModel) {
    const scope = findInnermostScope(scopeModel.rootScope, lineNumber, column);
    const sym = resolveSymbolInScope(scope, fnName, lineNumber);
    if (sym?.params) {
      const params = sym.params.map((p) => (p.typeNode ? `${formatTypeNode(p.typeNode)} ${p.name}` : p.name));
      return {
        label: `${sym.name}(${params.join(', ')})`,
        documentation: `User ${sym.symbolKind} (line ${sym.line})`,
        parameters: params,
        activeParameter: Math.min(Math.max(0, params.length - 1), activeParam),
      };
    }
  }

  return null;
}

export function getDefinitionLocation({ word, lineNumber, column, scopeModel }) {
  if (!word || !scopeModel) return null;
  const scope = findInnermostScope(scopeModel.rootScope, lineNumber, column);
  const sym = resolveSymbolInScope(scope, word, lineNumber);
  if (!sym) return null;
  return {
    line: sym.line,
    col: sym.col,
    endLine: sym.endLine || sym.line,
    endCol: sym.endCol || sym.col + word.length,
  };
}

export function getReferencesLocations({ word, scopeModel }) {
  if (!word || !scopeModel) return [];
  return scopeModel.identifiers.filter((id) => id.name === word);
}

export function registerMonacoLanguages(monaco) {
  if (registered || !monaco) return;
  registered = true;

  const jsDefaults = monaco.languages.typescript.javascriptDefaults;
  jsDefaults.setEagerModelSync(true);
  jsDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ES2022,
    allowNonTsExtensions: true,
    checkJs: true,
    allowJs: true,
  });
  jsDefaults.setDiagnosticsOptions({
    noSemanticValidation: false,
    noSyntaxValidation: false,
  });
  jsDefaults.addExtraLib(
    `
    declare class ListNode {
      val: number;
      next: ListNode | null;
      constructor(val?: number, next?: ListNode | null);
    }
    declare class TreeNode {
      val: number;
      left: TreeNode | null;
      right: TreeNode | null;
      constructor(val?: number, left?: TreeNode | null, right?: TreeNode | null);
    }
    `,
    'ts:dsa-globals.d.ts'
  );

  // JavaScript: keep TS/JS worker primary and add DSA snippets only
  monaco.languages.registerCompletionItemProvider('javascript', {
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      const ctx = detectCompletionContext(model.getValue(), position.lineNumber, position.column, 'javascript');
      if (ctx.kind === 'member') return { suggestions: [] };
      return {
        suggestions: getSnippetsForContext('javascript', ctx.kind).map(([label, insertText, detail]) => ({
          label,
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText,
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail,
          sortText: `2_${label}`,
          range,
        })),
      };
    },
  });

  ['python', 'cpp', 'java'].forEach((lang) => {
    ensureLanguageParser(lang);

    monaco.languages.registerCompletionItemProvider(lang, {
      triggerCharacters: lang === 'cpp' ? ['.', ':', '>'] : ['.'],
      provideCompletionItems: (model, position) => {
        const word = model.getWordUntilPosition(position);
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn,
        };
        const code = model.getValue();
        const docKey = model.uri?.toString() || lang;
        const scopeModel = getScopeForDoc(lang, code, docKey, model.getVersionId?.() ?? null);
        const items = getCompletionsForPosition({
          code,
          lang,
          lineNumber: position.lineNumber,
          column: position.column,
          scopeModel,
        });
        return {
          suggestions: items.map((it) => ({
            label: it.label,
            kind: monaco.languages.CompletionItemKind[it.kind] || monaco.languages.CompletionItemKind.Text,
            insertText: it.insertText,
            insertTextRules: it.isSnippet ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet : undefined,
            detail: it.detail,
            documentation: it.documentation,
            sortText: it.sortText,
            range,
          })),
        };
      },
    });

    monaco.languages.registerDocumentSymbolProvider(lang, {
      provideDocumentSymbols: (model) => {
        const scopeModel = getScopeForDoc(lang, model.getValue(), model.uri?.toString() || lang, model.getVersionId?.() ?? null);
        if (!scopeModel) return [];
        return scopeModel.allSymbols
          .filter((s) => ['class', 'function', 'method'].includes(s.symbolKind))
          .map((s) => ({
            name: s.name,
            detail: s.symbolKind,
            kind: s.symbolKind === 'class' ? monaco.languages.SymbolKind.Class : monaco.languages.SymbolKind.Method,
            range: new monaco.Range(s.line, s.col, s.endLine || s.line, s.endCol || s.col + 1),
            selectionRange: new monaco.Range(s.line, s.col, s.endLine || s.line, s.endCol || s.col + 1),
          }));
      },
    });

    monaco.languages.registerHoverProvider(lang, {
      provideHover: (model, position) => {
        const word = model.getWordAtPosition(position);
        if (!word) return null;
        const code = model.getValue();
        const scopeModel = getScopeForDoc(lang, code, model.uri?.toString() || lang, model.getVersionId?.() ?? null);
        const info = getHoverForPosition({ code, lang, lineNumber: position.lineNumber, column: position.column, word: word.word, scopeModel });
        if (!info) return null;
        return {
          range: new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn),
          contents: [{ value: `**${info.title}**` }, { value: info.body }],
        };
      },
    });

    monaco.languages.registerSignatureHelpProvider(lang, {
      signatureHelpTriggerCharacters: ['(', ','],
      provideSignatureHelp: (model, position) => {
        const code = model.getValue();
        const scopeModel = getScopeForDoc(lang, code, model.uri?.toString() || lang, model.getVersionId?.() ?? null);
        const sig = getSignatureHelpForPosition({ code, lang, lineNumber: position.lineNumber, column: position.column, scopeModel });
        if (!sig) return null;
        return {
          value: {
            signatures: [
              {
                label: sig.label,
                documentation: sig.documentation,
                parameters: sig.parameters.map((p) => ({ label: p })),
              },
            ],
            activeSignature: 0,
            activeParameter: sig.activeParameter,
          },
          dispose: () => {},
        };
      },
    });

    monaco.languages.registerDefinitionProvider(lang, {
      provideDefinition: (model, position) => {
        const word = model.getWordAtPosition(position);
        if (!word) return null;
        const scopeModel = getScopeForDoc(lang, model.getValue(), model.uri?.toString() || lang, model.getVersionId?.() ?? null);
        const loc = getDefinitionLocation({ word: word.word, lineNumber: position.lineNumber, column: position.column, scopeModel });
        if (!loc) return null;
        return {
          uri: model.uri,
          range: new monaco.Range(loc.line, loc.col, loc.endLine, loc.endCol),
        };
      },
    });

    monaco.languages.registerReferenceProvider(lang, {
      provideReferences: (model, position) => {
        const word = model.getWordAtPosition(position);
        if (!word) return [];
        const scopeModel = getScopeForDoc(lang, model.getValue(), model.uri?.toString() || lang, model.getVersionId?.() ?? null);
        return getReferencesLocations({ word: word.word, scopeModel }).map((r) => ({
          uri: model.uri,
          range: new monaco.Range(r.line, r.col, r.line, r.endCol),
        }));
      },
    });

    monaco.languages.registerRenameProvider(lang, {
      provideRenameEdits: (model, position, newName) => {
        const word = model.getWordAtPosition(position);
        if (!word) return { edits: [] };
        const scopeModel = getScopeForDoc(lang, model.getValue(), model.uri?.toString() || lang, model.getVersionId?.() ?? null);
        const edits = getReferencesLocations({ word: word.word, scopeModel }).map((r) => ({
          resource: model.uri,
          versionId: model.getVersionId(),
          textEdit: {
            range: new monaco.Range(r.line, r.col, r.line, r.endCol),
            text: newName,
          },
        }));
        return { edits };
      },
    });

    monaco.languages.registerCodeActionProvider(lang, {
      provideCodeActions: (model, _range, context) => {
        const actions = [];
        if (lang === 'python') {
          for (const marker of context.markers || []) {
            if (/may be undefined/.test(marker.message) && /collections|heapq|bisect|math/.test(marker.message)) {
              const modMatch = marker.message.match(/'(\w+)'/);
              if (modMatch) {
                actions.push({
                  title: `Add 'import ${modMatch[1]}'`,
                  kind: 'quickfix',
                  edit: {
                    edits: [
                      {
                        resource: model.uri,
                        textEdit: { range: new monaco.Range(1, 1, 1, 1), text: `import ${modMatch[1]}\n` },
                      },
                    ],
                  },
                });
              }
            }
          }
        }
        return { actions, dispose: () => {} };
      },
    });
  });
}

export function attachModelDiagnostics(editor, monaco) {
  if (!editor || !monaco || attachedEditors.has(editor)) return () => {};
  attachedEditors.add(editor);

  let timer = null;

  const runValidation = () => {
    const model = editor.getModel();
    if (!model) return;
    const lang = model.getLanguageId();
    if (lang === 'javascript' || lang === 'typescript') return;

    const code = model.getValue();
    const docKey = model.uri?.toString() || lang;
    const version = model.getVersionId?.() ?? null;
    const tree = getParsedTree(lang, code, docKey, version);
    if (!tree) {
      ensureLanguageParser(lang).then((p) => {
        if (p) runValidation();
      });
      return;
    }
    const scopeModel = getScopeForDoc(lang, code, docKey, version);
    const diags = analyzeDiagnostics(tree, scopeModel, lang);
    monaco.editor.setModelMarkers(
      model,
      'dsa-lint',
      diags.map((d) => ({
        severity: d.severity === 'Error' ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
        message: d.message,
        startLineNumber: d.startLine,
        startColumn: d.startCol,
        endLineNumber: d.endLine,
        endColumn: d.endCol,
      }))
    );
  };

  const scheduleValidation = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(runValidation, 180);
  };

  runValidation();
  const d1 = editor.onDidChangeModelContent(scheduleValidation);
  const d2 = editor.onDidChangeModel(runValidation);
  const d3 = editor.onDidChangeModelLanguage(runValidation);
  return () => {
    if (timer) clearTimeout(timer);
    d1?.dispose();
    d2?.dispose();
    d3?.dispose();
  };
}
