const CATEGORY_GUIDANCE = {
  'Arrays & Hashing': {
    hint: 'Consider using a Hash Map or Hash Set to achieve O(1) average-time lookups instead of nested O(n^2) loops.',
    time: 'O(N)',
    space: 'O(N)'
  },
  'Two Pointers': {
    hint: 'Sort or scan from both ends with left/right pointers to eliminate redundant comparisons.',
    time: 'O(N)',
    space: 'O(1)'
  },
  'Sliding Window': {
    hint: 'Maintain a dynamic window [left, right] and update state incrementally as pointers advance.',
    time: 'O(N)',
    space: 'O(K)'
  },
  Stack: {
    hint: 'Use a stack (or monotonic stack) to track pending elements and resolve matches in LIFO order.',
    time: 'O(N)',
    space: 'O(N)'
  },
  'Binary Search': {
    hint: 'Identify the monotonic predicate on the search space so you can halve the range each iteration.',
    time: 'O(log N)',
    space: 'O(1)'
  },
  'Linked List': {
    hint: 'Use a dummy head node and slow/fast pointers to handle head mutations and cycle/midpoint checks cleanly.',
    time: 'O(N)',
    space: 'O(1)'
  },
  Trees: {
    hint: 'Break the problem into left and right subtree subproblems with DFS recursion or level-by-level BFS.',
    time: 'O(N)',
    space: 'O(H)'
  },
  Tries: {
    hint: 'Store words in a prefix tree so shared prefixes are traversed only once per query.',
    time: 'O(L)',
    space: 'O(N * L)'
  },
  'Heap / Priority Queue': {
    hint: 'Maintain a min-heap or max-heap of size k to track running extrema in logarithmic time.',
    time: 'O(N log K)',
    space: 'O(K)'
  },
  Backtracking: {
    hint: 'Explore choices recursively with a path state, prune invalid branches early, and undo choices on backtrack.',
    time: 'O(2^N)',
    space: 'O(N)'
  },
  Graphs: {
    hint: 'Model entities as vertices and relationships as edges, then traverse with BFS/DFS, Topological Sort, or Union-Find.',
    time: 'O(V + E)',
    space: 'O(V + E)'
  },
  'Dynamic Programming': {
    hint: 'Define the DP state clearly, identify base cases, and write the recurrence relation from smaller subproblems.',
    time: 'O(N * M)',
    space: 'O(N)'
  },
  Greedy: {
    hint: 'Sort or track local optimal choices at each step and verify the greedy-choice property holds.',
    time: 'O(N log N)',
    space: 'O(1)'
  },
  Intervals: {
    hint: 'Sort intervals by start (or end) coordinate first, then sweep linearly to merge or count overlaps.',
    time: 'O(N log N)',
    space: 'O(N)'
  },
  'Math & Matrix': {
    hint: 'Look for index-mapping symmetries, prefix invariants, or modular/binary exponentiation.',
    time: 'O(N)',
    space: 'O(1)'
  },
  'Bit Manipulation': {
    hint: 'Leverage XOR cancellation (x ^ x = 0), bitmasks, and bit-clearing tricks like n & (n - 1).',
    time: 'O(1)',
    space: 'O(1)'
  }
};

module.exports = function makeProblem(
  problemId,
  title,
  difficulty,
  category,
  summary,
  inputEx,
  outputEx,
  explanation,
  constraints,
  fnName,
  params,
  testCases
) {
  const guide = CATEGORY_GUIDANCE[category] || {
    hint: 'Break the problem into smaller subproblems and verify boundary conditions.',
    time: 'O(N)',
    space: 'O(N)'
  };

  const paramList = params ? params.split(',').map((p) => p.trim()).filter(Boolean) : [];
  const paramText = paramList.length
    ? `Input parameters: ${paramList.map((p) => `\`${p}\``).join(', ')}.`
    : 'Design the requested class and its public methods.';

  const richDescription = [
    summary,
    '',
    `Problem Details (${category} • ${difficulty}):`,
    `• ${paramText} Return the exact expected result matching the sample outputs below.`,
    `• Your solution should handle edge cases cleanly, including minimum/maximum input sizes, duplicate values, and boundary conditions described in the constraints.`,
    `• Aim for an efficient ${guide.time} time and ${guide.space} space solution so all hidden test cases pass within time limits.`
  ].join('\n');

  const examples = [{ input: inputEx, output: outputEx, explanation }];
  const visibleExtras = (testCases || []).filter((tc) => !tc.isHidden).slice(1, 3);
  for (const tc of visibleExtras) {
    examples.push({
      input: String(tc.input).replace(/\n/g, ', '),
      output: String(tc.expectedOutput),
      explanation: `Follows the ${category} rules to produce ${tc.expectedOutput}.`
    });
  }

  const cppParams = paramList.map((p) => `auto ${p}`).join(', ');
  const javaParams = paramList.map((p) => `Object ${p}`).join(', ');

  const starterCode = {
    javascript: `function ${fnName}(${params}) {\n  // Write your solution here\n}`,
    python: `def ${fnName}(${params}):\n    # Write your solution here\n    pass`,
    cpp: `class Solution {\npublic:\n    auto ${fnName}(${cppParams}) {\n        // Write your solution here\n    }\n};`,
    java: `class Solution {\n    public Object ${fnName}(${javaParams}) {\n        // Write your solution here\n        return null;\n    }\n}`
  };

  return {
    problemId,
    title,
    difficulty,
    category,
    description: richDescription,
    examples,
    constraints,
    hints: [
      guide.hint,
      explanation ? `Key insight: ${explanation}` : `Verify edge cases for ${title} before submitting.`
    ],
    editorial: {
      approach: `${explanation || summary} Using a ${category} strategy keeps runtime optimal at ${guide.time} and space at ${guide.space}.`,
      timeComplexity: guide.time,
      spaceComplexity: guide.space
    },
    starterCode,
    testCases
  };
};
