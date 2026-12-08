const jwt = require('jsonwebtoken');
const DsaProblem = require('../models/DsaProblem');
const DsaSubmission = require('../models/DsaSubmission');
const DsaDraft = require('../models/DsaDraft');
const PlannerTask = require('../models/PlannerTask');
const User = require('../models/User');

// In-memory cache for unfiltered DSA problem bank (invalidated on admin create/delete)
const DSA_CACHE_TTL_MS = 60 * 1000;
const dsaProblemsCache = new Map();

function invalidateDsaProblemsCache() {
  dsaProblemsCache.clear();
}

async function isAdminRequest(req) {
  try {
    if (req.user?.role === 'admin') return true;
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) return false;
    const token = auth.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'techprep_ai_super_secret_jwt_key_2026_production');
    const user = await User.findById(decoded.id).select('role').lean();
    return user?.role === 'admin';
  } catch {
    return false;
  }
}

function stripHiddenCases(problem) {
  if (!problem) return problem;
  const copy = { ...problem };
  if (Array.isArray(copy.testCases)) {
    copy.testCases = copy.testCases.filter((tc) => !tc.isHidden);
  }
  return copy;
}

// @desc    Get all DSA problems (supports optional pagination, filtering & metaOnly)
// @route   GET /api/dsa/problems
// @access  Public
exports.getProblems = async (req, res, next) => {
  try {
    const { page, limit, difficulty, category, search, metaOnly, includeHidden } = req.query;
    const filter = {};
    if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;
    if (category && category !== 'All') filter.category = category;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { problemId: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }

    const showHidden = includeHidden === 'true' && (await isAdminRequest(req));
    const projection = metaOnly === 'true' ? 'problemId title difficulty category tags acceptanceRate' : '';
    const isUnfilteredList =
      page === undefined &&
      limit === undefined &&
      (!difficulty || difficulty === 'All') &&
      (!category || category === 'All') &&
      !search;

    if (isUnfilteredList) {
      const cacheKey = `${metaOnly === 'true' ? 'meta' : 'full'}:${showHidden ? 'admin' : 'public'}`;
      const cached = dsaProblemsCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < DSA_CACHE_TTL_MS) {
        return res.status(200).json({ success: true, count: cached.problems.length, problems: cached.problems, cached: true });
      }
      const docs = await DsaProblem.find(filter).select(projection).sort({ problemId: 1 }).lean();
      const problems = showHidden ? docs : docs.map(stripHiddenCases);
      dsaProblemsCache.set(cacheKey, { problems, timestamp: Date.now() });
      return res.status(200).json({ success: true, count: problems.length, problems });
    }

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
      const total = await DsaProblem.countDocuments(filter);
      const docs = await DsaProblem.find(filter)
        .select(projection)
        .sort({ problemId: 1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean();
      const problems = showHidden ? docs : docs.map(stripHiddenCases);
      return res.status(200).json({
        success: true,
        count: problems.length,
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        problems,
      });
    }

    const docs = await DsaProblem.find(filter).select(projection).sort({ problemId: 1 }).lean();
    const problems = showHidden ? docs : docs.map(stripHiddenCases);
    res.status(200).json({ success: true, count: problems.length, problems });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single DSA problem
// @route   GET /api/dsa/problems/:problemId
// @access  Public
exports.getProblemById = async (req, res, next) => {
  try {
    const { problemId } = req.params;
    const doc = await DsaProblem.findOne({ problemId }).lean();
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Problem not found' });
    }
    const showHidden = req.query.includeHidden === 'true' && (await isAdminRequest(req));
    const problem = showHidden ? doc : stripHiddenCases(doc);
    res.status(200).json({ success: true, problem });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new DSA problem (Admin only)
// @route   POST /api/dsa/problems
// @access  Private/Admin
exports.createProblem = async (req, res, next) => {
  try {
    const { title, problemId, difficulty, category, description, constraints, starterCode, testCases, examples } = req.body;
    if (!title || !description) {
      return res.status(400).json({ success: false, message: 'Title and description are required' });
    }
    const slug = (problemId || title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!slug) {
      return res.status(400).json({ success: false, message: 'Valid problemId or title is required' });
    }
    const exists = await DsaProblem.findOne({ problemId: slug });
    if (exists) {
      return res.status(400).json({ success: false, message: `Problem '${slug}' already exists` });
    }
    const problem = await DsaProblem.create({
      problemId: slug,
      title: title.trim(),
      difficulty: difficulty || 'Easy',
      category: category || 'Arrays',
      description,
      constraints: Array.isArray(constraints) ? constraints : [],
      examples: Array.isArray(examples) ? examples : [],
      starterCode: starterCode || {},
      testCases: Array.isArray(testCases) ? testCases : []
    });
    invalidateDsaProblemsCache();
    res.status(201).json({ success: true, problem });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a DSA problem (Admin only)
// @route   DELETE /api/dsa/problems/:problemId
// @access  Private/Admin
exports.deleteProblem = async (req, res, next) => {
  try {
    const { problemId } = req.params;
    const deleted = await DsaProblem.findOneAndDelete({ problemId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Problem not found' });
    }
    invalidateDsaProblemsCache();
    res.status(200).json({ success: true, message: 'Problem deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Execute code and run test cases
// @route   POST /api/dsa/run
// @access  Public
const compilerService = require('../services/compilerService');

const DEFAULT_TEST_CASES = {
  'two-sum': [
    { input: '[2,7,11,15]\n9', expectedOutput: '[0,1]' },
    { input: '[3,2,4]\n6', expectedOutput: '[1,2]' },
    { input: '[3,3]\n6', expectedOutput: '[0,1]' }
  ],
  'valid-anagram': [
    { input: '"anagram"\n"nagaram"', expectedOutput: 'true' },
    { input: '"rat"\n"car"', expectedOutput: 'false' }
  ],
  'reverse-linked-list': [
    { input: '[1,2,3,4,5]', expectedOutput: '[5,4,3,2,1]' },
    { input: '[1,2]', expectedOutput: '[2,1]' }
  ],
  'container-with-most-water': [
    { input: '[1,8,6,2,5,4,8,3,7]', expectedOutput: '49' },
    { input: '[1,1]', expectedOutput: '1' }
  ],
  'valid-palindrome': [
    { input: '"A man, a plan, a canal: Panama"', expectedOutput: 'true' },
    { input: '"race a car"', expectedOutput: 'false' },
    { input: '" "', expectedOutput: 'true' }
  ],
  'coin-change': [
    { input: '[1,2,5]\n11', expectedOutput: '3' },
    { input: '[2]\n3', expectedOutput: '-1' }
  ]
};

function normalizeSlug(id) {
  if (!id) return 'two-sum';
  return id.replace(/^p_/, '').replace(/_/g, '-').toLowerCase();
}

async function resolveTestCases(slug, rawProblemId, reqTestCases, includeHidden) {
  if (Array.isArray(reqTestCases) && reqTestCases.length > 0) {
    return { testCases: reqTestCases, problemDoc: null };
  }
  const problemDoc = await DsaProblem.findOne({
    $or: [{ problemId: slug }, { problemId: rawProblemId || slug }],
  }).lean();
  if (problemDoc && Array.isArray(problemDoc.testCases) && problemDoc.testCases.length > 0) {
    const visible = includeHidden
      ? problemDoc.testCases
      : problemDoc.testCases.filter((tc) => !tc.isHidden);
    return {
      testCases: visible.length > 0 ? visible : problemDoc.testCases,
      problemDoc,
    };
  }
  return {
    testCases: DEFAULT_TEST_CASES[slug] || [
      { input: '[2,7,11,15]\n9', expectedOutput: '[0,1]' },
      { input: '[3,2,4]\n6', expectedOutput: '[1,2]' },
      { input: '[3,3]\n6', expectedOutput: '[0,1]' },
    ],
    problemDoc,
  };
}

exports.runCode = async (req, res, next) => {
  try {
    const { problemId, language, code, customInput, testCases: reqTestCases, studentEmail, source, quizContext, problemTitle } = req.body;

    if (code === undefined || code === null) {
      return res.status(400).json({ success: false, message: 'Code is required' });
    }

    const slug = normalizeSlug(problemId);
    const { testCases } = await resolveTestCases(slug, problemId, reqTestCases, false);

    let result;

    // Handle empty code submission as evaluated zero-pass
    if (typeof code === 'string' && code.trim() === '') {
      result = {
        success: false,
        status: 'Wrong Answer',
        runtime: '0 ms',
        runtimeMs: 0,
        memory: '0 MB',
        memoryMb: 0,
        passedCases: 0,
        totalCases: testCases.length,
        error: 'No code submitted. Function body is empty.',
        testResults: testCases.map((tc, idx) => ({
          testCaseIndex: idx + 1,
          status: 'Failed',
          runtimeMs: 0,
          input: tc.input || '',
          expectedOutput: tc.expectedOutput || '',
          actualOutput: '(Empty code submission)'
        }))
      };
    } else if (customInput !== undefined && customInput !== null && customInput.trim() !== '') {
      result = await compilerService.runCode({
        language: language || 'javascript',
        code,
        customInput,
        problemSlug: slug
      });
    } else {
      result = await compilerService.evaluateTestCases({
        language: language || 'javascript',
        code,
        problemSlug: slug,
        testCases
      });
    }

    // Persist run execution and testcases to MongoDB Atlas history (like LeetCode)
    const userEmail = (studentEmail || req.user?.email || 'guest@techprepai.com').toLowerCase();
    let submission = null;
    try {
      submission = await DsaSubmission.create({
        studentEmail: userEmail,
        problemId: slug,
        problemTitle: problemTitle || (problemId ? problemId.replace(/^p_/, '').replace(/_/g, ' ') : 'Coding Challenge'),
        language: language || 'javascript',
        code,
        status: result.status || (result.passedCases === result.totalCases ? 'Accepted' : 'Wrong Answer'),
        actionType: 'run',
        source: source || 'ide',
        runtime: result.runtime || `${result.runtimeMs || 0} ms`,
        runtimeMs: result.runtimeMs || 0,
        memory: `${result.memoryMb || '40.0'} MB`,
        memoryMb: parseFloat(result.memoryMb) || 40.0,
        passedCases: result.passedCases !== undefined ? result.passedCases : (result.success ? testCases.length : 0),
        totalCases: result.totalCases !== undefined ? result.totalCases : testCases.length,
        testResults: result.testResults || [],
        quizContext: quizContext || undefined
      });
    } catch (saveErr) {
      console.warn('Could not persist run to DsaSubmission:', saveErr.message);
    }

    res.status(200).json({ success: true, result, submission });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit DSA solution
// @route   POST /api/dsa/submit
// @access  Public
exports.submitSolution = async (req, res, next) => {
  try {
    const { studentEmail, problemId, language, code, testCases: reqTestCases, source, quizContext, problemTitle } = req.body;

    if (!problemId || code === undefined || code === null) {
      return res.status(400).json({ success: false, message: 'Missing problem or code' });
    }

    const slug = normalizeSlug(problemId);
    const { testCases, problemDoc } = await resolveTestCases(slug, problemId, reqTestCases, true);

    let evaluation;
    if (typeof code === 'string' && code.trim() === '') {
      evaluation = {
        success: false,
        status: 'Wrong Answer',
        runtime: '0 ms',
        runtimeMs: 0,
        memory: '0 MB',
        memoryMb: 0,
        passedCases: 0,
        totalCases: testCases.length,
        error: 'Empty code submission',
        testResults: testCases.map((tc, idx) => ({
          testCaseIndex: idx + 1,
          status: 'Failed',
          runtimeMs: 0,
          isHidden: Boolean(tc.isHidden),
          input: tc.isHidden ? '[Hidden]' : (tc.input || ''),
          expectedOutput: tc.isHidden ? '[Hidden]' : (tc.expectedOutput || ''),
          actualOutput: '(Empty code submission)'
        }))
      };
    } else {
      evaluation = await compilerService.evaluateTestCases({
        language: language || 'javascript',
        code,
        problemSlug: slug,
        testCases
      });
      if (Array.isArray(evaluation.testResults)) {
        evaluation.testResults = evaluation.testResults.map((tr, idx) => {
          const isHidden = Boolean(testCases[idx]?.isHidden);
          if (!isHidden) return { ...tr, isHidden: false };
          return {
            ...tr,
            isHidden: true,
            input: '[Hidden]',
            expectedOutput: '[Hidden]',
            actualOutput: tr.status === 'Passed' ? '[Hidden]' : `[Hidden - ${tr.status}]`,
          };
        });
      }
    }

    const userEmail = (studentEmail || req.user?.email || 'guest@techprepai.com').toLowerCase();

    // Compute runtime percentile across prior accepted submissions for this problem
    let runtimePercentile = null;
    if (evaluation.status === 'Accepted') {
      const prior = await DsaSubmission.find({
        problemId: slug,
        actionType: 'submit',
        status: 'Accepted',
      })
        .select('runtimeMs')
        .lean();
      if (prior.length > 0) {
        const currentMs = evaluation.runtimeMs || 0;
        const slowerOrEqual = prior.filter((s) => (s.runtimeMs || 0) >= currentMs).length;
        runtimePercentile = Math.min(99, Math.max(1, Math.round((slowerOrEqual / prior.length) * 100)));
      } else {
        runtimePercentile = 99;
      }
      evaluation.runtimePercentile = runtimePercentile;
    }

    const resolvedTitle = problemTitle || problemDoc?.title || (problemId ? problemId.replace(/^p_/, '').replace(/_/g, ' ') : 'Coding Challenge');

    const submission = await DsaSubmission.create({
      studentEmail: userEmail,
      problemId: slug,
      problemTitle: resolvedTitle,
      language: language || 'javascript',
      code,
      status: evaluation.status || 'Accepted',
      actionType: 'submit',
      source: source || 'ide',
      runtime: evaluation.runtime || '0 ms',
      runtimeMs: evaluation.runtimeMs || 0,
      memory: `${evaluation.memoryMb || '40.0'} MB`,
      memoryMb: parseFloat(evaluation.memoryMb) || 40.0,
      passedCases: evaluation.passedCases !== undefined ? evaluation.passedCases : testCases.length,
      totalCases: testCases.length,
      testResults: evaluation.testResults || [],
      quizContext: quizContext || undefined
    });

    // Spaced repetition: auto-schedule a review task on failed submissions
    if (evaluation.status !== 'Accepted' && userEmail !== 'guest@techprepai.com') {
      try {
        const resourceLink = `/dsa-ide?problem=${encodeURIComponent(slug)}`;
        const existingTask = await PlannerTask.findOne({
          studentEmail: userEmail,
          resourceLink,
          completed: false,
        }).lean();
        if (!existingTask) {
          const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
          await PlannerTask.create({
            studentEmail: userEmail,
            title: `Review: ${resolvedTitle}`,
            category: problemDoc?.category || 'DSA',
            type: 'review',
            priority: 'High',
            dueDate: tomorrow,
            resourceLink,
          });
        }
      } catch (planErr) {
        console.warn('Could not schedule spaced repetition task:', planErr.message);
      }
    }

    res.status(201).json({
      success: true,
      message: evaluation.status === 'Accepted' ? 'Solution accepted! All test cases passed.' : `Submission Verdict: ${evaluation.status}`,
      evaluation,
      submission
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user DSA submissions and solved list
// @route   GET /api/dsa/submissions/user/:email
// @access  Public
exports.getUserSubmissions = async (req, res, next) => {
  try {
    const { email } = req.params;
    const { problemId, source, actionType, quizId, questionIdx } = req.query;

    const query = { studentEmail: email.toLowerCase() };
    if (problemId) {
      const normalized = normalizeSlug(problemId);
      query.$or = [{ problemId: normalized }, { problemId: String(problemId).trim() }];
    }
    if (source) query.source = source;
    if (actionType) query.actionType = actionType;
    if (quizId) query['quizContext.quizId'] = quizId;
    if (questionIdx !== undefined && questionIdx !== '') query['quizContext.questionIdx'] = Number(questionIdx);

    const submissions = await DsaSubmission.find(query).sort({ createdAt: -1 });

    const solvedProblemIds = [...new Set(submissions.filter(s => s.status === 'Accepted' && s.actionType === 'submit').map(s => s.problemId))];

    res.status(200).json({
      success: true,
      totalSubmissions: submissions.length,
      solvedCount: solvedProblemIds.length,
      solvedProblemIds,
      submissions
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get cloud code draft for a user + problem + language
// @route   GET /api/dsa/draft
// @access  Public
exports.getDraft = async (req, res, next) => {
  try {
    const { studentEmail, problemId, language } = req.query;
    if (!studentEmail || !problemId || !language) {
      return res.status(400).json({ success: false, message: 'studentEmail, problemId, and language are required' });
    }
    const draft = await DsaDraft.findOne({
      studentEmail: String(studentEmail).trim().toLowerCase(),
      problemId: normalizeSlug(problemId),
      language: String(language).trim().toLowerCase(),
    }).lean();
    res.status(200).json({ success: true, draft });
  } catch (error) {
    next(error);
  }
};

// @desc    Save/upsert cloud code draft for a user + problem + language
// @route   PUT /api/dsa/draft
// @access  Public
exports.saveDraft = async (req, res, next) => {
  try {
    const { studentEmail, problemId, language, code } = req.body;
    if (!studentEmail || !problemId || !language || code === undefined) {
      return res.status(400).json({ success: false, message: 'studentEmail, problemId, language, and code are required' });
    }
    const draft = await DsaDraft.findOneAndUpdate(
      {
        studentEmail: String(studentEmail).trim().toLowerCase(),
        problemId: normalizeSlug(problemId),
        language: String(language).trim().toLowerCase(),
      },
      { code: String(code) },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(200).json({ success: true, draft });
  } catch (error) {
    next(error);
  }
};
