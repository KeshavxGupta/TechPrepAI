import assert from 'node:assert/strict';
import test from 'node:test';

import { ensureLanguageParser, getParsedTree } from '../src/utils/intellisense/astParser.js';
import { detectCompletionContext, parseActiveCall } from '../src/utils/intellisense/contextDetector.js';
import { analyzeDiagnostics } from '../src/utils/intellisense/diagnostics.js';
import {
  getCompletionsForPosition,
  getDefinitionLocation,
  getHoverForPosition,
  getReferencesLocations,
  getSignatureHelpForPosition,
} from '../src/utils/intellisense/providers.js';
import { buildScopeModel, resolveExpressionType, resolveSymbolInScope } from '../src/utils/intellisense/scopeAndTypes.js';

function analyze(lang, code, docKey) {
  const tree = getParsedTree(lang, code, docKey);
  assert.ok(tree, `Expected Tree-sitter tree for ${lang}`);
  const scopeModel = buildScopeModel(tree, lang);
  assert.ok(scopeModel, `Expected scopeModel for ${lang}`);
  return { tree, scopeModel };
}

test('load all four Tree-sitter WASM parsers', async () => {
  for (const lang of ['python', 'cpp', 'java', 'javascript']) {
    const p = await ensureLanguageParser(lang);
    assert.ok(p, `Parser should load for ${lang}`);
  }
});

test('Java: Queue<Integer> vs PriorityQueue<Integer> distinct completions & invalid member diagnostics', async () => {
  const code = [
    'class Solution {',
    '    void solve() {',
    '        Queue<Integer> q = new ArrayDeque<>();',
    '        PriorityQueue<Integer> pq = new PriorityQueue<>();',
    '        q.',
    '        pq.',
    '        q.comparator();',
    '    }',
    '}',
  ].join('\n');
  const { tree, scopeModel } = analyze('java', code, 'java-queue-pq');

  const qItems = getCompletionsForPosition({ code, lang: 'java', lineNumber: 5, column: 11, scopeModel });
  const qLabels = new Set(qItems.map((i) => i.label));
  assert.ok(qLabels.has('offer') && qLabels.has('poll') && qLabels.has('peek') && qLabels.has('element'));
  assert.ok(!qLabels.has('comparator'), 'Queue must not suggest PriorityQueue.comparator');
  assert.ok(!qLabels.has('push_back'), 'Java Queue must not suggest C++ push_back');

  const pqItems = getCompletionsForPosition({ code, lang: 'java', lineNumber: 6, column: 12, scopeModel });
  const pqLabels = new Set(pqItems.map((i) => i.label));
  assert.ok(pqLabels.has('offer') && pqLabels.has('poll') && pqLabels.has('comparator'));
  assert.ok(!pqLabels.has('element'), 'PriorityQueue must not suggest Queue.element');

  const diagCode = [
    'class Solution {',
    '    void solve() {',
    '        Queue<Integer> q = new ArrayDeque<>();',
    '        q.comparator();',
    '    }',
    '}',
  ].join('\n');
  const diagParsed = analyze('java', diagCode, 'java-queue-diag');
  const diags = analyzeDiagnostics(diagParsed.tree, diagParsed.scopeModel, 'java');
  assert.ok(diags.some((d) => d.message.includes("'comparator' is not a valid member of 'queue'")));
});

test('C++: map vs unordered_map & nested template unordered_map<int, vector<int>>', async () => {
  const code = [
    'class Solution {',
    'public:',
    '    void solve(unordered_map<int, vector<int>>& adj, map<int, int>& ord, unordered_map<int, int>& ump) {',
    '        ord.',
    '        ump.',
    '        adj[0].',
    '        ump.lower_bound(1);',
    '    }',
    '};',
  ].join('\n');
  const { tree, scopeModel } = analyze('cpp', code, 'cpp-maps');

  const ordLabels = new Set(getCompletionsForPosition({ code, lang: 'cpp', lineNumber: 4, column: 13, scopeModel }).map((i) => i.label));
  assert.ok(ordLabels.has('lower_bound') && ordLabels.has('upper_bound'));

  const umpLabels = new Set(getCompletionsForPosition({ code, lang: 'cpp', lineNumber: 5, column: 13, scopeModel }).map((i) => i.label));
  assert.ok(umpLabels.has('find') && umpLabels.has('count') && umpLabels.has('try_emplace'));
  assert.ok(!umpLabels.has('lower_bound'), 'unordered_map must not suggest lower_bound');

  const adjElemLabels = new Set(getCompletionsForPosition({ code, lang: 'cpp', lineNumber: 6, column: 16, scopeModel }).map((i) => i.label));
  assert.ok(adjElemLabels.has('push_back') && adjElemLabels.has('emplace_back'), 'adj[0]. must resolve to vector<int>');

  const diagCode = [
    'class Solution {',
    'public:',
    '    void solve(unordered_map<int, int>& ump) {',
    '        ump.lower_bound(1);',
    '    }',
    '};',
  ].join('\n');
  const diagParsed = analyze('cpp', diagCode, 'cpp-ump-diag');
  const diags = analyzeDiagnostics(diagParsed.tree, diagParsed.scopeModel, 'cpp');
  assert.ok(diags.some((d) => d.message.includes("'lower_bound' is not a valid member of 'unordered_map'")));
});

test('Java: chained expression resolution (graph.get(node)., q.peek()., head.next.)', async () => {
  const code = [
    'class Solution {',
    '    void bfs(Map<Integer, List<Integer>> graph, Queue<TreeNode> q, ListNode head, int node) {',
    '        graph.get(node).',
    '        q.peek().',
    '        head.next.',
    '    }',
    '}',
  ].join('\n');
  const { scopeModel } = analyze('java', code, 'java-chains');

  const gLabels = new Set(getCompletionsForPosition({ code, lang: 'java', lineNumber: 3, column: 25, scopeModel }).map((i) => i.label));
  assert.ok(gLabels.has('add') && gLabels.has('get') && gLabels.has('subList'));

  const treeLabels = new Set(getCompletionsForPosition({ code, lang: 'java', lineNumber: 4, column: 18, scopeModel }).map((i) => i.label));
  assert.ok(treeLabels.has('val') && treeLabels.has('left') && treeLabels.has('right'));

  const listLabels = new Set(getCompletionsForPosition({ code, lang: 'java', lineNumber: 5, column: 19, scopeModel }).map((i) => i.label));
  assert.ok(listLabels.has('val') && listLabels.has('next'));
});

test('Python: lists as stacks/queues, deque, imports, and custom Node class', async () => {
  const code = [
    'import collections',
    'class Node:',
    '    def __init__(self, val):',
    '        self.val = val',
    '        self.neighbors = []',
    'def solve(head: ListNode):',
    '    st = []',
    '    q = collections.deque()',
    '    cur = Node(1)',
    '    st.',
    '    q.',
    '    cur.',
    '    head.next.',
  ].join('\n');
  const { scopeModel } = analyze('python', code, 'py-dsa');

  const stLabels = new Set(getCompletionsForPosition({ code, lang: 'python', lineNumber: 10, column: 8, scopeModel }).map((i) => i.label));
  assert.ok(stLabels.has('append') && stLabels.has('pop'));
  assert.ok(!stLabels.has('popleft'), 'Python list must not suggest deque.popleft');

  const qLabels = new Set(getCompletionsForPosition({ code, lang: 'python', lineNumber: 11, column: 7, scopeModel }).map((i) => i.label));
  assert.ok(qLabels.has('popleft') && qLabels.has('appendleft'));

  const curLabels = new Set(getCompletionsForPosition({ code, lang: 'python', lineNumber: 12, column: 9, scopeModel }).map((i) => i.label));
  assert.ok(curLabels.has('val') && curLabels.has('neighbors'));

  const headNextLabels = new Set(getCompletionsForPosition({ code, lang: 'python', lineNumber: 13, column: 15, scopeModel }).map((i) => i.label));
  assert.ok(headNextLabels.has('val') && headNextLabels.has('next'));
});

test('Scope isolation, shadowing, go-to-definition, and references', async () => {
  const code = [
    'class Solution {',
    '    void outer() {',
    '        List<Integer> item = new ArrayList<>();',
    '        for (int i = 0; i < 5; i++) {',
    '            String item = "shadow";',
    '            item.',
    '        }',
    '        item.',
    '    }',
    '}',
  ].join('\n');
  const { scopeModel } = analyze('java', code, 'java-shadow');

  const innerLabels = new Set(getCompletionsForPosition({ code, lang: 'java', lineNumber: 6, column: 18, scopeModel }).map((i) => i.label));
  assert.ok(innerLabels.has('charAt') && innerLabels.has('substring'), 'Inner scope shadows item as String');

  const outerLabels = new Set(getCompletionsForPosition({ code, lang: 'java', lineNumber: 8, column: 14, scopeModel }).map((i) => i.label));
  assert.ok(outerLabels.has('add') && outerLabels.has('subList'), 'Outer scope keeps item as List');

  const validCode = code.replace(/\bitem\./g, 'item.size();');
  const validParsed = analyze('java', validCode, 'java-shadow-def');
  const def = getDefinitionLocation({ word: 'item', lineNumber: 8, column: 9, scopeModel: validParsed.scopeModel });
  assert.equal(def?.line, 3);

  const refs = getReferencesLocations({ word: 'item', scopeModel: validParsed.scopeModel });
  assert.ok(refs.length >= 4);
});

test('Nested multiline signature help with commas in strings/brackets', async () => {
  const code = [
    'class Solution {',
    '    int dfs(int node, int parent, String tag) { return 0; }',
    '    void run() {',
    '        dfs(',
    '            Math.max(1, 2),',
    '            helper("a, b", [1, 2]),',
    '            ',
    '        );',
    '    }',
    '}',
  ].join('\n');
  const { scopeModel } = analyze('java', code, 'java-sig');

  const sig = getSignatureHelpForPosition({ code, lang: 'java', lineNumber: 7, column: 13, scopeModel });
  assert.ok(sig, 'Should resolve multiline nested call signature');
  assert.equal(sig.activeParameter, 2);
  assert.ok(sig.label.includes('dfs(int node, int parent, String tag)'));

  const call = parseActiveCall('foo(bar(1, 2), "x, y", ');
  assert.equal(call?.calleeExpr, 'foo');
  assert.equal(call?.activeParam, 2);
});

test('Unknown receiver returns empty completions; ranking & deduplication enforced', async () => {
  const code = [
    'def solve(nums):',
    '    localVar = [1, 2]',
    '    unknownObj.',
    '    ',
  ].join('\n');
  const { scopeModel } = analyze('python', code, 'py-unknown');

  const unknownItems = getCompletionsForPosition({ code, lang: 'python', lineNumber: 3, column: 16, scopeModel });
  assert.equal(unknownItems.length, 0, 'Unknown receiver must return [] and not dump global members');

  const generalItems = getCompletionsForPosition({ code, lang: 'python', lineNumber: 4, column: 5, scopeModel });
  const labels = generalItems.map((i) => i.label);
  assert.equal(labels.length, new Set(labels).size, 'Completions must be deduplicated');
  const localItem = generalItems.find((i) => i.label === 'localVar');
  const kwItem = generalItems.find((i) => i.label === 'enumerate');
  const snipItem = generalItems.find((i) => i.label === 'dsa_binary_search');
  assert.ok(localItem && kwItem && snipItem);
  assert.ok(localItem.sortText < kwItem.sortText && kwItem.sortText < snipItem.sortText);

  const hover = getHoverForPosition({ code, lang: 'python', lineNumber: 2, column: 6, word: 'localVar', scopeModel });
  assert.ok(hover && hover.title.includes('list'));
});

test('JavaScript: ListNode/TreeNode & DSA snippets in non-member context', async () => {
  const code = [
    'function reverseList(head) {',
    '  const cur = new ListNode(0);',
    '  cur.',
    '  ',
    '}',
  ].join('\n');
  const { scopeModel } = analyze('javascript', code, 'js-listnode');
  const curType = resolveExpressionType('cur', 'javascript', scopeModel, 3, 5);
  assert.equal(curType?.base, 'listnode');

  const ctxMember = detectCompletionContext(code, 3, 7, 'javascript');
  assert.equal(ctxMember.kind, 'member');
  const curItems = getCompletionsForPosition({ code, lang: 'javascript', lineNumber: 3, column: 7, scopeModel });
  assert.deepEqual(curItems.map((i) => i.label), ['val', 'next']);
});
