const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Quiz = require('../models/Quiz');
const Placement = require('../models/Placement');
const DsaProblem = require('../models/DsaProblem');
const Interview = require('../models/Interview');
const EXTRA_DSA_PROBLEMS = require('../data/dsaProblems50');
const MORE_DSA_PROBLEMS = require('../data/dsaProblemsMore');
const LEETCODE_200_PROBLEMS = require('../data/dsaProblems200');

const SEED_QUIZZES = [
  {
    customId: 'quiz_js_fundamentals',
    title: 'JavaScript & Async Web Programming',
    description: 'Master advanced closures, hoisting, scope chain, event loop, Promises, and prototype mechanics.',
    timeLimit: 5,
    passPercentage: 70,
    category: 'Web Development',
    questions: [
      {
        text: 'Which of the following is true about closure in JavaScript?',
        options: [
          "It allows an outer function to access the inner function's variables.",
          "It is a feature that binds a function together with its lexical environment.",
          "It prevents memory garbage collection permanently.",
          "It can only be used with Arrow functions."
        ],
        correctIndex: 1,
        explanation: 'A closure is the combination of a function bundled together (enclosed) with references to its surrounding state (the lexical environment).'
      },
      {
        text: 'What does this code output: console.log(1); setTimeout(() => console.log(2), 0); Promise.resolve().then(() => console.log(3)); console.log(4); ?',
        options: [
          '1, 2, 3, 4',
          '1, 4, 2, 3',
          '1, 4, 3, 2',
          '1, 3, 4, 2'
        ],
        correctIndex: 2,
        explanation: 'Synchronous code runs first (1, 4). Promises go to the Microtask Queue and run next (3). setTimeout goes to the Macrotask Queue and runs last (2).'
      },
      {
        text: 'Which keyword is block-scoped in ES6?',
        options: ['var', 'let', 'function', 'global'],
        correctIndex: 1,
        explanation: 'Variables declared with let and const are block-scoped, whereas var is function-scoped.'
      }
    ]
  },
  {
    customId: 'quiz_dsa_core',
    title: 'DSA: Trees, Graphs & Complexity',
    description: 'Evaluate your understanding of tree traversals, shortest path algorithms, and computational complexity bounds.',
    timeLimit: 10,
    passPercentage: 60,
    category: 'Algorithms',
    questions: [
      {
        text: 'What is the worst-case space complexity of Depth First Search (DFS) traversal on a graph?',
        options: [
          'O(1)',
          'O(V) where V is the number of vertices (due to call stack)',
          'O(E) where E is the number of edges',
          'O(V * E)'
        ],
        correctIndex: 1,
        explanation: 'In the worst case (a linear graph/tree), the recursive call stack for DFS can grow up to the number of vertices, leading to O(V) space complexity.'
      },
      {
        text: 'Which algorithm finds the shortest path in a weighted graph with negative edge weights but no negative cycles?',
        options: [
          "Dijkstra's Algorithm",
          "Kruskal's Algorithm",
          'Bellman-Ford Algorithm',
          "Prim's Algorithm"
        ],
        correctIndex: 2,
        explanation: 'Bellman-Ford algorithm is specifically designed to handle negative edge weights, whereas Dijkstra\'s algorithm might fail.'
      }
    ]
  },
  {
    customId: 'quiz_dbms_core',
    title: 'DBMS & Transactional Integrity',
    description: 'A core test on database normal forms, ACID properties, indexing optimization, and SQL aggregates.',
    timeLimit: 6,
    passPercentage: 65,
    category: 'Database Systems',
    questions: [
      {
        text: 'Which normal form requires the removal of transitive dependencies?',
        options: [
          'First Normal Form (1NF)',
          'Second Normal Form (2NF)',
          'Third Normal Form (3NF)',
          'Boyce-Codd Normal Form (BCNF)'
        ],
        correctIndex: 2,
        explanation: 'Third Normal Form (3NF) requires that there are no transitive functional dependencies of non-prime attributes on superkeys.'
      },
      {
        text: 'What does the \'I\' in ACID properties of transaction management guarantee?',
        options: ['Integrity', 'Consistency', 'Isolation', 'Idempotency'],
        correctIndex: 2,
        explanation: 'Isolation ensures that concurrent execution of transactions leaves the database in the same state as if transactions were executed sequentially.'
      },
      {
        text: 'Which index structure is primarily used by relational database engines (like MySQL InnoDB) for sorting and range queries?',
        options: ['Hash Indexes', 'B+ Trees', 'Binary Search Trees', 'Red-Black Trees'],
        correctIndex: 1,
        explanation: 'B+ Trees keep data sorted, allowing efficient search, sequential access, and range selections (O(log n)).'
      }
    ]
  },
  {
    customId: 'quiz_fullstack_coding',
    title: 'Full-Stack JavaScript & DSA Coding Challenge',
    description: 'Solve real-time coding challenges with automated test-case runner, split-screen IDE, and instant code evaluation.',
    timeLimit: 15,
    passPercentage: 70,
    category: 'Coding & Algorithms',
    questions: [
      {
        text: 'Two Sum Problem: Write a function `twoSum(nums, target)` that returns the indices of the two numbers such that they add up to target. Return as array `[idx1, idx2]`.',
        questionType: 'coding',
        language: 'javascript',
        slug: 'two-sum',
        boilerplateCode: '/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nfunction twoSum(nums, target) {\n  // Write your solution here\n  \n}',
        templates: {
          javascript: '/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nfunction twoSum(nums, target) {\n  // Write your solution here\n  \n}',
          python: 'def twoSum(nums: list[int], target: int) -> list[int]:\n    # Write your solution here\n    pass',
          cpp: '#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Write your solution here\n        return {};\n    }\n};',
          java: 'import java.util.*;\n\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Write your solution here\n        return new int[]{};\n    }\n}'
        },
        testCases: [
          { input: '[2, 7, 11, 15]\n9', expectedOutput: '[0,1]' },
          { input: '[3, 2, 4]\n6', expectedOutput: '[1,2]' },
          { input: '[3, 3]\n6', expectedOutput: '[0,1]' }
        ],
        options: [],
        correctIndex: 0,
        explanation: 'Uses a hash map to achieve O(n) linear time complexity.'
      },
      {
        text: 'Valid Palindrome: Write a function `isPalindrome(s)` that returns true if the string is a palindrome ignoring cases and non-alphanumeric characters, otherwise false.',
        questionType: 'coding',
        language: 'javascript',
        slug: 'valid-palindrome',
        boilerplateCode: '/**\n * @param {string} s\n * @return {boolean}\n */\nfunction isPalindrome(s) {\n  // Write your solution here\n  \n}',
        templates: {
          javascript: '/**\n * @param {string} s\n * @return {boolean}\n */\nfunction isPalindrome(s) {\n  // Write your solution here\n  \n}',
          python: 'def isPalindrome(s: str) -> bool:\n    # Write your solution here\n    pass',
          cpp: '#include <string>\nusing namespace std;\n\nclass Solution {\npublic:\n    bool isPalindrome(string s) {\n        // Write your solution here\n        return false;\n    }\n};',
          java: 'class Solution {\n    public boolean isPalindrome(String s) {\n        // Write your solution here\n        return false;\n    }\n}'
        },
        testCases: [
          { input: '"A man, a plan, a canal: Panama"', expectedOutput: 'true' },
          { input: '"race a car"', expectedOutput: 'false' },
          { input: '" "', expectedOutput: 'true' }
        ],
        options: [],
        correctIndex: 0,
        explanation: 'Check symmetry after cleaning string.'
      },
      {
        text: 'Which data structure offers average O(1) time complexity for lookup, insert, and delete operations?',
        questionType: 'mcq',
        options: ['Binary Search Tree', 'Hash Map (Hash Table)', 'Linked List', 'Array'],
        correctIndex: 1,
        explanation: 'A Hash Table computes index using hash function for average O(1) operations.'
      }
    ]
  }
];

const SEED_DRIVES = [
  {
    customId: 'drive-1',
    company: 'Google',
    role: 'Software Development Engineer (SWE-1)',
    package: '32.0',
    deadline: '2026-09-30',
    interviewDate: '2026-10-15',
    eligibility: 'B.Tech/M.Tech CS/IT with 8.0+ CGPA',
    location: 'Bengaluru / Hyderabad (Hybrid)',
    status: 'wishlist',
    link: 'https://careers.google.com',
    notes: 'Focus on Graph algorithms, Dynamic Programming, and System Design fundamentals.',
    studentEmail: null
  },
  {
    customId: 'drive-2',
    company: 'Microsoft',
    role: 'Software Engineer - Cloud & AI',
    package: '28.5',
    deadline: '2026-09-25',
    interviewDate: '2026-10-10',
    eligibility: '7.5+ CGPA, All Engineering Branches',
    location: 'Noida / Hyderabad / Remote',
    status: 'wishlist',
    link: 'https://careers.microsoft.com',
    notes: 'Round 1: Codility OA (3 DSA Questions), Round 2: Architecture & Systems.',
    studentEmail: null
  },
  {
    customId: 'drive-3',
    company: 'Amazon',
    role: 'SDE-1 (AWS Services)',
    package: '26.0',
    deadline: '2026-10-05',
    interviewDate: '2026-10-20',
    eligibility: '7.0+ CGPA, 2026 Batch',
    location: 'Bengaluru / Chennai',
    status: 'wishlist',
    link: 'https://amazon.jobs',
    notes: 'Amazon Leadership Principles + 2 DSA Technical Interview rounds.',
    studentEmail: null
  },
  {
    customId: 'drive-4',
    company: 'Atlassian',
    role: 'Software Engineer (Full Stack / Java)',
    package: '38.0',
    deadline: '2026-10-12',
    interviewDate: '2026-10-28',
    eligibility: '8.0+ CGPA, CS/IT/ECE',
    location: 'Bengaluru (Remote Friendly)',
    status: 'wishlist',
    link: 'https://www.atlassian.com/company/careers',
    notes: 'Craftsmanship & Values interview + Code design round.',
    studentEmail: null
  },
  {
    customId: 'drive-5',
    company: 'Goldman Sachs',
    role: 'Summer Analyst / Tech Analyst',
    package: '24.0',
    deadline: '2026-09-18',
    interviewDate: '2026-09-28',
    eligibility: '7.5+ CGPA, Strong Math & Coding',
    location: 'Bengaluru / Mumbai',
    status: 'wishlist',
    link: 'https://www.goldmansachs.com/careers',
    notes: 'Aptitude + Advanced Data Structures + Core CS (OS/DBMS/CN).',
    studentEmail: null
  }
];

const SEED_DSA_PROBLEMS = [
  {
    problemId: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    category: 'Arrays & Hash Maps',
    description: [
      'Given an array of integers `nums` and an integer `target`, return the indices of the two distinct numbers in `nums` such that they add up to `target`.',
      '',
      'Rules & Guarantees:',
      '• Each input is guaranteed to have **exactly one** valid solution.',
      '• You may **not** use the same element twice (i.e., the two returned indices must be different).',
      '• You can return the answer in any order (`[i, j]` or `[j, i]`).',
      '',
      'Follow-up: Can you design an algorithm that runs in better than O(N^2) time complexity? A single-pass hash map lets you check for the complement `target - nums[i]` in O(1) average time.'
    ].join('\n'),
    examples: [
      {
        input: 'nums = [2,7,11,15], target = 9',
        output: '[0,1]',
        explanation: 'Because nums[0] + nums[1] == 2 + 7 == 9, we return [0, 1].'
      },
      {
        input: 'nums = [3,2,4], target = 6',
        output: '[1,2]',
        explanation: 'Because nums[1] + nums[2] == 2 + 4 == 6, we return [1, 2]. Note that using nums[0] twice is not allowed.'
      },
      {
        input: 'nums = [3,3], target = 6',
        output: '[0,1]',
        explanation: 'Both elements equal 3 at distinct indices 0 and 1, and 3 + 3 == 6.'
      }
    ],
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9', '-10^9 <= target <= 10^9', 'Only one valid answer exists.'],
    hints: [
      'A brute-force nested loop checks every pair in O(N^2) time. Can you trade space for O(N) time?',
      'As you iterate through nums, store each seen value and its index in a Hash Map, and check if (target - nums[i]) already exists in the map.'
    ],
    editorial: {
      approach: 'Traverse the array once while maintaining a hash map from value -> index. For each nums[i], compute complement = target - nums[i]; if complement is in the map, return [map.get(complement), i].',
      timeComplexity: 'O(N)',
      spaceComplexity: 'O(N)'
    },
    starterCode: {
      javascript: 'function twoSum(nums, target) {\n  // Write your solution here\n}',
      python: 'def twoSum(nums, target):\n    # Write your solution here\n    pass',
      cpp: 'class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Write your solution here\n        return {};\n    }\n};',
      java: 'class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Write your solution here\n        return new int[]{};\n    }\n}'
    },
    testCases: [
      { input: '[2,7,11,15]\n9', expectedOutput: '[0,1]', isHidden: false },
      { input: '[3,2,4]\n6', expectedOutput: '[1,2]', isHidden: false },
      { input: '[3,3]\n6', expectedOutput: '[0,1]', isHidden: false },
      { input: '[-1,-2,-3,-4,-5]\n-8', expectedOutput: '[2,4]', isHidden: true },
      { input: '[0,4,3,0]\n0', expectedOutput: '[0,3]', isHidden: true },
      { input: '[1,5,9,2]\n11', expectedOutput: '[2,3]', isHidden: true }
    ]
  },
  {
    problemId: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    category: 'Stack',
    description: [
      'Given a string `s` containing only the six bracket characters `(`, `)`, `{`, `}`, `[`, and `]`, determine whether the input string is valid.',
      '',
      'An input string is valid if and only if all of the following conditions hold:',
      '1. Every open bracket must be closed by the **same type** of closing bracket (`()` , `{}`, `[]`).',
      '2. Open brackets must be closed in the **correct LIFO order** (no interleaving like `"([)]"`).',
      '3. Every close bracket has a corresponding open bracket of the same type before it, and no unmatched open brackets remain at the end.',
      '',
      'Think about how a stack tracks the most recently opened, unclosed bracket as you scan `s` from left to right.'
    ].join('\n'),
    examples: [
      {
        input: 's = "()"',
        output: 'true',
        explanation: 'A single pair of parentheses opens and immediately closes.'
      },
      {
        input: 's = "()[]{}"',
        output: 'true',
        explanation: 'Each bracket type is opened and closed cleanly in order.'
      },
      {
        input: 's = "(]"',
        output: 'false',
        explanation: 'The opening "(" is followed by a mismatched closing "]".'
      }
    ],
    constraints: ['1 <= s.length <= 10^4', 's consists of parentheses only: ()[]{}'],
    hints: [
      'Use a stack to store opening brackets as you scan the string from left to right.',
      'Whenever you encounter a closing bracket, check that the stack is non-empty and its top matches the corresponding opening bracket; at the end, the stack must be empty.'
    ],
    editorial: {
      approach: 'Push opening brackets onto a stack. On each closing bracket, pop the top of the stack and verify it matches the expected opening bracket. Return true only if no mismatch occurred and the stack is empty at the end.',
      timeComplexity: 'O(N)',
      spaceComplexity: 'O(N)'
    },
    starterCode: {
      javascript: 'function isValid(s) {\n  // Write your solution here\n}',
      python: 'def isValid(s):\n    # Write your solution here\n    pass',
      cpp: 'class Solution {\npublic:\n    bool isValid(string s) {\n        // Write your solution here\n        return false;\n    }\n};',
      java: 'class Solution {\n    public boolean isValid(String s) {\n        // Write your solution here\n        return false;\n    }\n}'
    },
    testCases: [
      { input: '"()"', expectedOutput: 'true', isHidden: false },
      { input: '"()[]{}"', expectedOutput: 'true', isHidden: false },
      { input: '"(]"', expectedOutput: 'false', isHidden: false },
      { input: '"([)]"', expectedOutput: 'false', isHidden: true },
      { input: '"{[]}"', expectedOutput: 'true', isHidden: true },
      { input: '"("', expectedOutput: 'false', isHidden: true }
    ]
  }
];

const SEED_INTERVIEWS = [
  {
    title: 'MERN Full-Stack Developer Round',
    category: 'MERN',
    difficulty: 'Medium',
    durationMinutes: 20,
    description: 'End-to-end interview covering React state lifecycle, Express middleware, MongoDB schema modeling, and Node.js async internals.',
    isActive: true,
    questions: [
      {
        topic: 'Node.js Internals',
        questionText: 'How does the Node.js event loop handle asynchronous I/O, microtasks (Promises), and timers?',
        sampleAnswer: 'Node.js delegates I/O to libuv; after each call stack and macrotask phase (timers, poll, check), it drains the nextTick and Promise microtask queues before moving to the next phase.'
      },
      {
        topic: 'Express Middleware',
        questionText: 'What is the difference between application-level middleware and error-handling middleware in Express?',
        sampleAnswer: 'Application middleware takes (req, res, next), whereas Express error-handling middleware defines four parameters (err, req, res, next) and is invoked when next(err) is called.'
      },
      {
        topic: 'MongoDB & Mongoose',
        questionText: 'When would you choose embedding documents vs referencing ObjectIds in MongoDB, and how do indexes affect write throughput?',
        sampleAnswer: 'Embed bounded, tightly coupled 1-to-few data read together; reference unbounded or shared 1-to-many data. Indexes speed up reads via B-trees but add write overhead because each insert/update must update index entries.'
      },
      {
        topic: 'React Rendering',
        questionText: 'How do you diagnose and prevent unnecessary re-renders in a large React application?',
        sampleAnswer: 'Use React DevTools Profiler to identify wasted renders, keep state localized, stabilize callbacks/derived objects with useCallback/useMemo where measured, and memoize expensive child components with React.memo.'
      }
    ]
  },
  {
    title: 'Frontend React & Browser Architecture',
    category: 'Frontend',
    difficulty: 'Medium',
    durationMinutes: 15,
    description: 'Focused frontend interview assessing React hooks, browser rendering pipeline, Web Vitals, and state synchronization.',
    isActive: true,
    questions: [
      {
        topic: 'React Hooks',
        questionText: 'Why must hooks not be called conditionally, and how can stale closures occur inside useEffect?',
        sampleAnswer: 'React relies on consistent hook call order across renders to map state slots. Stale closures happen when an effect or callback captures an outdated state variable not included in its dependency array.'
      },
      {
        topic: 'Performance',
        questionText: 'Explain code splitting in Vite/React using React.lazy and Suspense, and how it improves LCP/TTI.',
        sampleAnswer: 'React.lazy splits route or heavy feature bundles into separate chunks loaded on demand, shrinking the initial JS payload so the main thread parses less code and renders faster.'
      },
      {
        topic: 'Browser Storage & Auth',
        questionText: 'Compare HttpOnly cookies, sessionStorage, and in-memory tokens for storing authentication credentials.',
        sampleAnswer: 'HttpOnly cookies cannot be read by JavaScript (mitigating XSS) and require CSRF protections (SameSite/CSRF tokens), whereas sessionStorage/memory are accessible to JS on the page.'
      }
    ]
  },
  {
    title: 'Backend APIs & System Design Basics',
    category: 'System Design',
    difficulty: 'Hard',
    durationMinutes: 25,
    description: 'Practical backend and architecture interview covering REST API reliability, caching, rate limiting, and horizontal scaling.',
    isActive: true,
    questions: [
      {
        topic: 'API Reliability',
        questionText: 'How would you design idempotent POST/PATCH endpoints for payments or quiz submissions under flaky networks?',
        sampleAnswer: 'Require a client-generated Idempotency-Key header stored atomically with the operation result so retries return the original response instead of creating duplicate records.'
      },
      {
        topic: 'Caching',
        questionText: 'Explain cache-aside vs write-through caching strategies and how you prevent cache stampedes.',
        sampleAnswer: 'Cache-aside loads from DB on miss and populates cache; write-through updates cache and DB together. Prevent stampedes with per-key mutex/coalescing, jittered TTLs, or stale-while-revalidate.'
      },
      {
        topic: 'Rate Limiting',
        questionText: 'Compare token bucket and sliding window log rate limiters for a distributed Express API.',
        sampleAnswer: 'Token bucket allows controlled bursts with steady refill and O(1) memory per key (usually backed by Redis Lua scripts); sliding window log is exact but stores timestamps per request.'
      }
    ]
  },
  {
    title: 'Campus Placement HR & Behavioral Round',
    category: 'HR',
    difficulty: 'Easy',
    durationMinutes: 15,
    description: 'Structured behavioral mock interview using the STAR framework for ownership, conflict resolution, and project deep-dives.',
    isActive: true,
    questions: [
      {
        topic: 'Project Ownership',
        questionText: 'Walk me through the toughest bug or architectural bottleneck you resolved in your recent project.',
        sampleAnswer: 'Describe the Situation, Task, specific debugging Actions you took (profiling, logs, root cause), and quantifiable Result.'
      },
      {
        topic: 'Team Collaboration',
        questionText: 'Tell me about a time you disagreed with a teammate on an implementation approach. How did you resolve it?',
        sampleAnswer: 'Focus on objective trade-offs, listening to their constraints, prototyping or benchmarking options, and aligning around team goals.'
      },
      {
        topic: 'Adaptability',
        questionText: 'How do you prioritize tasks when multiple project deadlines or evaluation milestones overlap?',
        sampleAnswer: 'Explain breaking work into critical-path deliverables, communicating risks early, and focusing on high-impact milestones first.'
      }
    ]
  }
];

async function seedDatabase() {
  console.log('[Seed] Initializing database seeding...');
  await connectDB();

  // 1. Seed Admin User
  const adminEmail = 'khushboo2006june@admin.com';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Khushboo (Admin)',
      email: adminEmail,
      password: 'khushboo',
      role: 'admin',
      college: 'Admin Suite',
      branch: 'Operations',
      cgpa: '10.0'
    });
    console.log('[Seed] Admin account created: khushboo2006june@admin.com');
  } else {
    console.log('[Seed] Admin account already exists.');
  }

  // 2. Seed Demo Student
  const demoEmail = 'student@techprepai.com';
  let student = await User.findOne({ email: demoEmail });
  if (!student) {
    student = await User.create({
      name: 'Aman Sharma',
      email: demoEmail,
      password: 'password123',
      role: 'student',
      college: 'National Institute of Technology',
      degree: 'B.Tech',
      branch: 'Computer Science',
      specialization: 'Artificial Intelligence',
      gradYear: '2026',
      cgpa: '9.2',
      skills: 'JavaScript, Node.js, React, C++, Data Structures',
      github: 'https://github.com/amansharma',
      linkedin: 'https://linkedin.com/in/amansharma'
    });
    console.log('[Seed] Demo student account created: student@techprepai.com');
  }

  // 3. Seed Quizzes
  for (const q of SEED_QUIZZES) {
    const exists = await Quiz.findOne({ customId: q.customId });
    if (!exists) {
      await Quiz.create(q);
      console.log(`[Seed] Quiz added: ${q.title}`);
    } else {
      await Quiz.updateOne({ customId: q.customId }, q);
      console.log(`[Seed] Quiz updated: ${q.title}`);
    }
  }

  // 4. Seed Placement Drives
  for (const drive of SEED_DRIVES) {
    const exists = await Placement.findOne({ customId: drive.customId });
    if (!exists) {
      await Placement.create(drive);
      console.log(`[Seed] Placement Drive added: ${drive.company} - ${drive.role}`);
    }
  }

  // 5. Seed DSA Problems (bulk deduplicated insert + sync testCases)
  const allDsaProblems = [...SEED_DSA_PROBLEMS, ...EXTRA_DSA_PROBLEMS, ...MORE_DSA_PROBLEMS, ...LEETCODE_200_PROBLEMS];
  const existingDocs = await DsaProblem.find().select('problemId').lean();
  const existingSet = new Set(existingDocs.map((d) => d.problemId));
  const seenInSeed = new Set();
  const toInsert = [];
  const toUpdate = [];
  for (const prob of allDsaProblems) {
    if (seenInSeed.has(prob.problemId)) continue;
    seenInSeed.add(prob.problemId);
    if (!existingSet.has(prob.problemId)) {
      toInsert.push(prob);
    } else {
      toUpdate.push({
        updateOne: {
          filter: { problemId: prob.problemId },
          update: {
            $set: {
              description: prob.description,
              examples: prob.examples || [],
              hints: prob.hints || [],
              editorial: prob.editorial || {},
              starterCode: prob.starterCode || {},
              testCases: prob.testCases || []
            }
          }
        }
      });
    }
  }
  if (toInsert.length > 0) {
    await DsaProblem.insertMany(toInsert);
    console.log(`[Seed] Inserted ${toInsert.length} new unique DSA problems.`);
  }
  if (toUpdate.length > 0) {
    await DsaProblem.bulkWrite(toUpdate);
    console.log(`[Seed] Updated testCases on ${toUpdate.length} existing DSA problems.`);
  }

  // 6. Seed Sample Mock Interviews
  for (const interview of SEED_INTERVIEWS) {
    const exists = await Interview.findOne({ title: interview.title });
    if (!exists) {
      await Interview.create(interview);
      console.log(`[Seed] Mock Interview added: ${interview.title}`);
    } else {
      console.log(`[Seed] Mock Interview already exists: ${interview.title}`);
    }
  }

  console.log('[Seed] Database seeding completed successfully!');
  await mongoose.connection.close();
  process.exit(0);
}

seedDatabase().catch(err => {
  console.error('[Seed Error]:', err);
  process.exit(1);
});
