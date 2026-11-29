/**
 * Context-aware DSA algorithm snippets for Python, JavaScript, C++, and Java.
 */

const SNIPPETS_BY_LANG = {
  python: [
    ['dsa_binary_search', 'l, r = 0, len(${1:nums}) - 1\nwhile l <= r:\n    mid = l + (r - l) // 2\n    if ${1:nums}[mid] == ${2:target}:\n        return mid\n    elif ${1:nums}[mid] < ${2:target}:\n        l = mid + 1\n    else:\n        r = mid - 1', 'Binary Search template — O(log N)'],
    ['dsa_bfs', 'q = collections.deque([${1:start}])\nvisited = {${1:start}}\nwhile q:\n    for _ in range(len(q)):\n        node = q.popleft()\n        for nxt in ${2:graph}[node]:\n            if nxt not in visited:\n                visited.add(nxt)\n                q.append(nxt)', 'BFS level-order traversal — O(V + E)'],
    ['dsa_dfs', 'visited = set()\ndef dfs(${1:node}):\n    if ${1:node} in visited:\n        return\n    visited.add(${1:node})\n    for nxt in ${2:graph}[${1:node}]:\n        dfs(nxt)', 'Recursive DFS — O(V + E)'],
    ['dsa_tree_dfs', 'def dfs(${1:node}):\n    if not ${1:node}:\n        return ${2:0}\n    left = dfs(${1:node}.left)\n    right = dfs(${1:node}.right)\n    return ${3:1 + max(left, right)}', 'Binary Tree DFS traversal — O(N)'],
    ['dsa_sliding_window', 'l = 0\nfor r in range(len(${1:nums})):\n    ${2:# expand window with nums[r]}\n    while ${3:False}:\n        ${4:# shrink window from l}\n        l += 1', 'Sliding Window template — O(N)'],
    ['dsa_two_pointers', 'l, r = 0, len(${1:nums}) - 1\nwhile l < r:\n    ${2:# compare nums[l] and nums[r]}\n    l += 1\n    r -= 1', 'Two Pointers (converging) — O(N)'],
    ['dsa_fast_slow', 'slow = fast = ${1:head}\nwhile fast and fast.next:\n    slow = slow.next\n    fast = fast.next.next', 'Fast & Slow pointers (cycle/middle) — O(N)'],
    ['dsa_reverse_list', 'prev, curr = None, ${1:head}\nwhile curr:\n    nxt = curr.next\n    curr.next = prev\n    prev = curr\n    curr = nxt\nreturn prev', 'Iterative Linked List Reversal — O(N)'],
    ['dsa_backtracking', 'res = []\npath = []\ndef backtrack(${1:start}):\n    if ${2:len(path) == k}:\n        res.append(path[:])\n        return\n    for i in range(${1:start}, len(${3:nums})):\n        path.append(${3:nums}[i])\n        backtrack(i + 1)\n        path.pop()', 'Backtracking template'],
    ['dsa_dp_1d', 'dp = [${1:0}] * (${2:n} + 1)\nfor i in range(1, ${2:n} + 1):\n    dp[i] = ${3:dp[i - 1]}', '1D Bottom-Up Dynamic Programming'],
    ['dsa_topo_sort', 'indeg = [0] * ${1:n}\nfor u, v in ${2:edges}:\n    indeg[v] += 1\nq = collections.deque([i for i in range(${1:n}) if indeg[i] == 0])\norder = []\nwhile q:\n    u = q.popleft()\n    order.append(u)\n    for v in ${3:adj}[u]:\n        indeg[v] -= 1\n        if indeg[v] == 0:\n            q.append(v)', "Kahn's Topological Sort — O(V + E)"],
    ['dsa_dijkstra', 'dist = {${1:src}: 0}\npq = [(0, ${1:src})]\nwhile pq:\n    d, u = heapq.heappop(pq)\n    if d > dist.get(u, float("inf")):\n        continue\n    for v, w in ${2:adj}[u]:\n        if d + w < dist.get(v, float("inf")):\n            dist[v] = d + w\n            heapq.heappush(pq, (dist[v], v))', "Dijkstra's Shortest Path — O((V+E) log V)"],
    ['dsa_union_find', 'parent = list(range(${1:n}))\nrank = [0] * ${1:n}\ndef find(x):\n    while parent[x] != x:\n        parent[x] = parent[parent[x]]\n        x = parent[x]\n    return x\ndef union(a, b):\n    ra, rb = find(a), find(b)\n    if ra == rb:\n        return False\n    if rank[ra] < rank[rb]:\n        ra, rb = rb, ra\n    parent[rb] = ra\n    if rank[ra] == rank[rb]:\n        rank[ra] += 1\n    return True', 'Union-Find (Disjoint Set) — O(alpha(N))'],
    ['dsa_monotonic_stack', 'stack = []\nfor i, val in enumerate(${1:nums}):\n    while stack and ${1:nums}[stack[-1]] < val:\n        idx = stack.pop()\n        ${2:# resolve idx with i}\n    stack.append(i)', 'Monotonic Stack template — O(N)'],
    ['dsa_prefix_sum', 'prefix = [0] * (len(${1:nums}) + 1)\nfor i, x in enumerate(${1:nums}):\n    prefix[i + 1] = prefix[i] + x', 'Prefix Sum array — O(N) build, O(1) query'],
  ],

  javascript: [
    ['dsa_binary_search', 'let l = 0, r = ${1:nums}.length - 1;\nwhile (l <= r) {\n  const mid = l + ((r - l) >> 1);\n  if (${1:nums}[mid] === ${2:target}) return mid;\n  if (${1:nums}[mid] < ${2:target}) l = mid + 1;\n  else r = mid - 1;\n}', 'Binary Search — O(log N)'],
    ['dsa_bfs', 'const q = [${1:start}];\nconst visited = new Set([${1:start}]);\nwhile (q.length) {\n  const size = q.length;\n  for (let i = 0; i < size; i++) {\n    const node = q.shift();\n    for (const nxt of (${2:graph}.get(node) || [])) {\n      if (!visited.has(nxt)) { visited.add(nxt); q.push(nxt); }\n    }\n  }\n}', 'BFS level-order traversal'],
    ['dsa_dfs', 'const visited = new Set();\nfunction dfs(${1:node}) {\n  if (visited.has(${1:node})) return;\n  visited.add(${1:node});\n  for (const nxt of (${2:graph}.get(${1:node}) || [])) dfs(nxt);\n}', 'Recursive DFS'],
    ['dsa_tree_dfs', 'function dfs(${1:node}) {\n  if (!${1:node}) return ${2:0};\n  const left = dfs(${1:node}.left);\n  const right = dfs(${1:node}.right);\n  return ${3:1 + Math.max(left, right)};\n}', 'Binary Tree DFS'],
    ['dsa_sliding_window', 'let l = 0;\nfor (let r = 0; r < ${1:nums}.length; r++) {\n  ${2:// expand window}\n  while (${3:false}) {\n    ${4:// shrink window}\n    l++;\n  }\n}', 'Sliding Window — O(N)'],
    ['dsa_two_pointers', 'let l = 0, r = ${1:nums}.length - 1;\nwhile (l < r) {\n  ${2:// check nums[l] & nums[r]}\n  l++; r--;\n}', 'Two Pointers — O(N)'],
    ['dsa_fast_slow', 'let slow = ${1:head}, fast = ${1:head};\nwhile (fast && fast.next) {\n  slow = slow.next;\n  fast = fast.next.next;\n}', 'Fast & Slow Pointers'],
    ['dsa_reverse_list', 'let prev = null, curr = ${1:head};\nwhile (curr) {\n  const nxt = curr.next;\n  curr.next = prev;\n  prev = curr;\n  curr = nxt;\n}\nreturn prev;', 'Linked List Reversal — O(N)'],
    ['dsa_backtracking', 'const res = [], path = [];\nfunction backtrack(${1:start}) {\n  if (${2:path.length === k}) { res.push([...path]); return; }\n  for (let i = ${1:start}; i < ${3:nums}.length; i++) {\n    path.push(${3:nums}[i]);\n    backtrack(i + 1);\n    path.pop();\n  }\n}', 'Backtracking template'],
    ['dsa_dp_1d', 'const dp = new Array(${1:n} + 1).fill(${2:0});\nfor (let i = 1; i <= ${1:n}; i++) {\n  dp[i] = ${3:dp[i - 1]};\n}', '1D Dynamic Programming'],
    ['dsa_union_find', 'const parent = Array.from({ length: ${1:n} }, (_, i) => i);\nconst find = (x) => parent[x] === x ? x : (parent[x] = find(parent[x]));\nconst union = (a, b) => {\n  const ra = find(a), rb = find(b);\n  if (ra === rb) return false;\n  parent[rb] = ra;\n  return true;\n};', 'Union-Find (Disjoint Set)'],
    ['dsa_monotonic_stack', 'const st = [];\nfor (let i = 0; i < ${1:nums}.length; i++) {\n  while (st.length && ${1:nums}[st[st.length - 1]] < ${1:nums}[i]) {\n    const idx = st.pop();\n    ${2:// resolve idx}\n  }\n  st.push(i);\n}', 'Monotonic Stack — O(N)'],
    ['dsa_prefix_sum', 'const prefix = new Array(${1:nums}.length + 1).fill(0);\nfor (let i = 0; i < ${1:nums}.length; i++) prefix[i + 1] = prefix[i] + ${1:nums}[i];', 'Prefix Sum — O(N)'],
  ],

  cpp: [
    ['dsa_binary_search', 'int l = 0, r = (int)${1:nums}.size() - 1;\nwhile (l <= r) {\n    int mid = l + (r - l) / 2;\n    if (${1:nums}[mid] == ${2:target}) return mid;\n    if (${1:nums}[mid] < ${2:target}) l = mid + 1;\n    else r = mid - 1;\n}', 'Binary Search — O(log N)'],
    ['dsa_bfs', 'queue<int> q;\nunordered_set<int> visited;\nq.push(${1:start});\nvisited.insert(${1:start});\nwhile (!q.empty()) {\n    int sz = q.size();\n    while (sz--) {\n        int u = q.front(); q.pop();\n        for (int v : ${2:adj}[u]) {\n            if (!visited.count(v)) { visited.insert(v); q.push(v); }\n        }\n    }\n}', 'BFS level-order traversal'],
    ['dsa_tree_dfs', 'int dfs(TreeNode* ${1:node}) {\n    if (!${1:node}) return ${2:0};\n    int left = dfs(${1:node}->left);\n    int right = dfs(${1:node}->right);\n    return ${3:1 + max(left, right)};\n}', 'Binary Tree DFS'],
    ['dsa_sliding_window', 'int l = 0;\nfor (int r = 0; r < (int)${1:nums}.size(); ++r) {\n    ${2:// expand window}\n    while (${3:false}) {\n        ${4:// shrink window}\n        ++l;\n    }\n}', 'Sliding Window — O(N)'],
    ['dsa_two_pointers', 'int l = 0, r = (int)${1:nums}.size() - 1;\nwhile (l < r) {\n    ${2:// process nums[l], nums[r]}\n    ++l; --r;\n}', 'Two Pointers — O(N)'],
    ['dsa_fast_slow', 'ListNode* slow = ${1:head};\nListNode* fast = ${1:head};\nwhile (fast && fast->next) {\n    slow = slow->next;\n    fast = fast->next->next;\n}', 'Fast & Slow Pointers'],
    ['dsa_reverse_list', 'ListNode* prev = nullptr;\nListNode* curr = ${1:head};\nwhile (curr) {\n    ListNode* nxt = curr->next;\n    curr->next = prev;\n    prev = curr;\n    curr = nxt;\n}\nreturn prev;', 'Linked List Reversal — O(N)'],
    ['dsa_dijkstra', 'vector<int> dist(${1:n}, INT_MAX);\npriority_queue<pair<int,int>, vector<pair<int,int>>, greater<pair<int,int>>> pq;\ndist[${2:src}] = 0;\npq.push({0, ${2:src}});\nwhile (!pq.empty()) {\n    auto [d, u] = pq.top(); pq.pop();\n    if (d > dist[u]) continue;\n    for (auto [v, w] : ${3:adj}[u]) {\n        if (d + w < dist[v]) { dist[v] = d + w; pq.push({dist[v], v}); }\n    }\n}', "Dijkstra's Shortest Path"],
    ['dsa_topo_sort', 'vector<int> indeg(${1:n}, 0);\nfor (auto& e : ${2:edges}) indeg[e[1]]++;\nqueue<int> q;\nfor (int i = 0; i < ${1:n}; ++i) if (indeg[i] == 0) q.push(i);\nvector<int> order;\nwhile (!q.empty()) {\n    int u = q.front(); q.pop();\n    order.push_back(u);\n    for (int v : ${3:adj}[u]) if (--indeg[v] == 0) q.push(v);\n}', "Kahn's Topological Sort"],
    ['dsa_union_find', 'vector<int> parent(${1:n});\niota(parent.begin(), parent.end(), 0);\nfunction<int(int)> find = [&](int x) {\n    return parent[x] == x ? x : parent[x] = find(parent[x]);\n};', 'Union-Find (Disjoint Set)'],
    ['dsa_monotonic_stack', 'stack<int> st;\nfor (int i = 0; i < (int)${1:nums}.size(); ++i) {\n    while (!st.empty() && ${1:nums}[st.top()] < ${1:nums}[i]) {\n        int idx = st.top(); st.pop();\n        ${2:// resolve idx}\n    }\n    st.push(i);\n}', 'Monotonic Stack — O(N)'],
    ['dsa_prefix_sum', 'vector<long long> prefix(${1:nums}.size() + 1, 0);\nfor (size_t i = 0; i < ${1:nums}.size(); ++i) prefix[i + 1] = prefix[i] + ${1:nums}[i];', 'Prefix Sum — O(N)'],
  ],

  java: [
    ['dsa_binary_search', 'int l = 0, r = ${1:nums}.length - 1;\nwhile (l <= r) {\n    int mid = l + (r - l) / 2;\n    if (${1:nums}[mid] == ${2:target}) return mid;\n    if (${1:nums}[mid] < ${2:target}) l = mid + 1;\n    else r = mid - 1;\n}', 'Binary Search — O(log N)'],
    ['dsa_bfs', 'Queue<Integer> q = new ArrayDeque<>();\nSet<Integer> visited = new HashSet<>();\nq.offer(${1:start});\nvisited.add(${1:start});\nwhile (!q.isEmpty()) {\n    int sz = q.size();\n    for (int i = 0; i < sz; i++) {\n        int u = q.poll();\n        for (int v : ${2:adj}.getOrDefault(u, Collections.emptyList())) {\n            if (visited.add(v)) q.offer(v);\n        }\n    }\n}', 'BFS level-order traversal'],
    ['dsa_tree_dfs', 'int dfs(TreeNode ${1:node}) {\n    if (${1:node} == null) return ${2:0};\n    int left = dfs(${1:node}.left);\n    int right = dfs(${1:node}.right);\n    return ${3:1 + Math.max(left, right)};\n}', 'Binary Tree DFS'],
    ['dsa_sliding_window', 'int l = 0;\nfor (int r = 0; r < ${1:nums}.length; r++) {\n    ${2:// expand window}\n    while (${3:false}) {\n        ${4:// shrink window}\n        l++;\n    }\n}', 'Sliding Window — O(N)'],
    ['dsa_two_pointers', 'int l = 0, r = ${1:nums}.length - 1;\nwhile (l < r) {\n    ${2:// process nums[l] & nums[r]}\n    l++; r--;\n}', 'Two Pointers — O(N)'],
    ['dsa_fast_slow', 'ListNode slow = ${1:head}, fast = ${1:head};\nwhile (fast != null && fast.next != null) {\n    slow = slow.next;\n    fast = fast.next.next;\n}', 'Fast & Slow Pointers'],
    ['dsa_reverse_list', 'ListNode prev = null, curr = ${1:head};\nwhile (curr != null) {\n    ListNode nxt = curr.next;\n    curr.next = prev;\n    prev = curr;\n    curr = nxt;\n}\nreturn prev;', 'Linked List Reversal — O(N)'],
    ['dsa_dijkstra', 'int[] dist = new int[${1:n}];\nArrays.fill(dist, Integer.MAX_VALUE);\ndist[${2:src}] = 0;\nPriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[0] - b[0]);\npq.offer(new int[]{0, ${2:src}});\nwhile (!pq.isEmpty()) {\n    int[] cur = pq.poll();\n    int d = cur[0], u = cur[1];\n    if (d > dist[u]) continue;\n    for (int[] edge : ${3:adj}.get(u)) {\n        if (d + edge[1] < dist[edge[0]]) {\n            dist[edge[0]] = d + edge[1];\n            pq.offer(new int[]{dist[edge[0]], edge[0]});\n        }\n    }\n}', "Dijkstra's Shortest Path"],
    ['dsa_topo_sort', 'int[] indeg = new int[${1:n}];\nfor (int[] e : ${2:edges}) indeg[e[1]]++;\nQueue<Integer> q = new ArrayDeque<>();\nfor (int i = 0; i < ${1:n}; i++) if (indeg[i] == 0) q.offer(i);\nList<Integer> order = new ArrayList<>();\nwhile (!q.isEmpty()) {\n    int u = q.poll();\n    order.add(u);\n    for (int v : ${3:adj}.get(u)) if (--indeg[v] == 0) q.offer(v);\n}', "Kahn's Topological Sort"],
    ['dsa_monotonic_stack', 'Deque<Integer> st = new ArrayDeque<>();\nfor (int i = 0; i < ${1:nums}.length; i++) {\n    while (!st.isEmpty() && ${1:nums}[st.peek()] < ${1:nums}[i]) {\n        int idx = st.pop();\n        ${2:// resolve idx}\n    }\n    st.push(i);\n}', 'Monotonic Stack — O(N)'],
    ['dsa_prefix_sum', 'long[] prefix = new long[${1:nums}.length + 1];\nfor (int i = 0; i < ${1:nums}.length; i++) prefix[i + 1] = prefix[i] + ${1:nums}[i];', 'Prefix Sum — O(N)'],
  ],
};

export function getSnippetsForContext(lang, contextKind) {
  // Snippets are only offered in statement/general/control-flow contexts (never after `obj.`)
  if (contextKind === 'member' || contextKind === 'import') return [];
  return SNIPPETS_BY_LANG[lang] || [];
}
