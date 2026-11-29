/**
 * Cursor Context Detector & Balanced Call-Frame Parser.
 * Supports member access chains, nested/multiline calls, strings/brackets,
 * imports, constructors, control flow, declarations, and definitions.
 */

function offsetAt(code, lineNumber, column) {
  const lines = code.split('\n');
  let offset = 0;
  const maxLine = Math.min(lineNumber - 1, lines.length - 1);
  for (let i = 0; i < maxLine; i++) offset += lines[i].length + 1;
  return offset + Math.max(0, column - 1);
}

/**
 * Parses the innermost unclosed function call `callee(arg0, arg1, ...`
 * correctly handling multiline calls, nested calls, and commas inside strings/brackets.
 */
export function parseActiveCall(textUpToCursor) {
  const stack = [];
  let inStr = null;

  for (let i = 0; i < textUpToCursor.length; i++) {
    const ch = textUpToCursor[i];
    if (inStr) {
      if (ch === '\\') { i++; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inStr = ch;
      continue;
    }
    if (ch === '(') {
      stack.push({ type: '(', idx: i, commas: 0 });
    } else if (ch === '[' || ch === '{') {
      stack.push({ type: ch, idx: i, commas: 0 });
    } else if (ch === ')' || ch === ']' || ch === '}') {
      if (stack.length > 0) stack.pop();
    } else if (ch === ',' && stack.length > 0) {
      const top = stack[stack.length - 1];
      if (top.type === '(') top.commas++;
    }
  }

  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i].type === '(') {
      const openIdx = stack[i].idx;
      const before = textUpToCursor.slice(0, openIdx).trimEnd();
      const calleeMatch = before.match(/([a-zA-Z_]\w*(?:(?:\.|->|::)[a-zA-Z_]\w*)*)$/);
      if (!calleeMatch) return null;
      return {
        calleeExpr: calleeMatch[1],
        activeParam: stack[i].commas,
      };
    }
  }
  return null;
}

function extractReceiverBeforeDot(linePrefix) {
  // Match partial identifier after `.`, `->`, or `::`
  const m = linePrefix.match(/(?:\.|->|::)([a-zA-Z_]\w*)?$/);
  if (!m) return null;
  const partial = m[1] || '';
  const beforeOp = linePrefix.slice(0, linePrefix.length - m[0].length);

  // Scan backward to capture full chained expression like `head.next`, `graph.get(node)`, `adj[u]`
  let i = beforeOp.length - 1;
  let parenDepth = 0;
  let bracketDepth = 0;
  while (i >= 0) {
    const ch = beforeOp[i];
    if (ch === ')') parenDepth++;
    else if (ch === '(') {
      if (parenDepth === 0) break;
      parenDepth--;
    } else if (ch === ']') bracketDepth++;
    else if (ch === '[') {
      if (bracketDepth === 0) break;
      bracketDepth--;
    } else if (parenDepth === 0 && bracketDepth === 0) {
      if (!/[a-zA-Z0-9_.:>-]/.test(ch)) break;
      if (ch === '>' && beforeOp[i - 1] !== '-') break;
      if (ch === '-' && beforeOp[i + 1] !== '>') break;
    }
    i--;
  }
  const receiverExpr = beforeOp.slice(i + 1).trim();
  if (!receiverExpr) return null;
  return { receiverExpr, partial };
}

export function detectCompletionContext(code, lineNumber, column, lang) {
  const lines = code.split('\n');
  const line = lines[lineNumber - 1] || '';
  const linePrefix = line.slice(0, Math.max(0, column - 1));
  const trimmed = linePrefix.trimStart();

  // 1. Member access: `obj.`, `head.next.`, `q.peek().`, `graph.get(node).`, `ptr->`, `std::`
  const memberInfo = extractReceiverBeforeDot(linePrefix);
  if (memberInfo) {
    return { kind: 'member', ...memberInfo };
  }

  // 2. Import context
  if (
    (lang === 'python' && /^(?:import|from)\s+/.test(trimmed)) ||
    (lang === 'java' && /^import\s+/.test(trimmed)) ||
    (lang === 'cpp' && /^#include\s*/.test(trimmed)) ||
    (lang === 'javascript' && /^import\s+/.test(trimmed))
  ) {
    return { kind: 'import', linePrefix };
  }

  // 3. Definition header (user is naming a function or class)
  if (
    (lang === 'python' && /^(?:def|class)\s+[a-zA-Z_]\w*$/.test(trimmed)) ||
    ((lang === 'cpp' || lang === 'java') && /^(?:class|struct)\s+[a-zA-Z_]\w*$/.test(trimmed))
  ) {
    return { kind: 'definition', linePrefix };
  }

  // 4. Constructor expression: `new ArrayList...`
  if (/\bnew\s+[a-zA-Z_]\w*$/.test(linePrefix)) {
    return { kind: 'constructor', linePrefix };
  }

  // 5. Function call arguments (multiline & nested aware)
  const textUpToCursor = code.slice(0, offsetAt(code, lineNumber, column));
  const callInfo = parseActiveCall(textUpToCursor);
  if (callInfo) {
    return { kind: 'call_arg', ...callInfo };
  }

  // 6. Control flow / return / declaration / general
  if (/^return\b/.test(trimmed)) return { kind: 'return', linePrefix };
  if (/^(?:for|while|if|elif)\b/.test(trimmed)) return { kind: 'control_flow', linePrefix };
  if (/^[a-zA-Z_][\w<>\[\]]*\s+[a-zA-Z_]\w*\s*=/.test(trimmed) || /^[a-zA-Z_]\w*\s*=/.test(trimmed)) {
    return { kind: 'declaration', linePrefix };
  }

  return { kind: 'general', linePrefix };
}
