# TechPrepAI

Full Stack MERN (MongoDB Atlas, Express, React/Vite, Node.js) Developer Preparation Platform for DSA, Mock Interviews, Proctored Quizzes, ATS Resumes & Campus Placements.

---

## Project Structure

```text
TechPrepAI/
├── api/
│   └── index.js                  # Vercel serverless API entry point
├── frontend/                     # React 19 + Vite + Tailwind CSS client
│   ├── index.html                # Vite SPA entry HTML
│   ├── public/wasm/              # Tree-sitter WASM grammars (C++, Java, JS, Python)
│   ├── src/
│   │   ├── App.jsx               # Client-side route definitions
│   │   ├── main.jsx              # React root mount
│   │   ├── components/           # Landing, layout, and Admin Hub tab components
│   │   ├── context/              # Auth, Router, Theme, and Toast providers
│   │   ├── pages/                # Public, Student portal, and Admin pages
│   │   ├── services/api.js       # Centralized REST API client
│   │   └── utils/intellisense/   # Tree-sitter AST IntelliSense & diagnostics
│   └── tests/
│       └── intellisense.test.mjs # IntelliSense unit test suite
├── backend/                      # Express REST API & MongoDB Atlas service
│   ├── server.js                 # Express server, API routes & SPA static host
│   ├── package.json              # Backend dependencies (express, mongoose, cors, etc.)
│   ├── .env.example              # Example environment template
│   ├── tests/
│   │   └── test_all_endpoints.js # Automated 52-endpoint REST API test suite
│   └── server/
│       ├── config/               # DB connection & multi-language compiler configuration
│       ├── controllers/          # Request handlers (auth, dsa, interviews, quiz, placement, planner, resume, admin)
│       ├── data/                 # Seeded DSA problem bank (250+ problems)
│       ├── middleware/           # JWT auth & centralized error handling
│       ├── models/               # Mongoose schemas (User, Quiz, Interview, Placement, DsaProblem, etc.)
│       ├── routes/               # Express API routes (/api/*)
│       ├── seed/                 # Database seed script
│       ├── services/             # Code compilation & test execution engine
│       └── workers/              # MongoDB Atlas keep-alive worker
├── docs/                         # API & compiler architecture specs
├── package.json                  # Root orchestration scripts
├── vercel.json                   # Vercel build & rewrite config
└── README.md                     # Project documentation
```

---

## Quick Start

### 1. Configure Environment
In `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxx.mongodb.net/techprep_ai?retryWrites=true&w=majority
JWT_SECRET=techprep_ai_super_secret_jwt_key_2026_production
NODE_ENV=development
```

### 2. Run Commands (From Root Directory)
* **Build Frontend Production Bundle**:
  ```bash
  npm run build
  ```
* **Start Backend + Built SPA** (with live reload):
  ```bash
  npm run dev
  ```
* **Start Frontend Vite Dev Server** (proxies `/api` to port `5000`):
  ```bash
  npm run dev:frontend
  ```
* **Seed Database** (Populate initial quizzes, problems & drives):
  ```bash
  npm run seed
  ```
* **Run Backend & IntelliSense Checks**:
  ```bash
  npm test
  node --test frontend/tests/intellisense.test.mjs
  ```
* **Test All API Endpoints**:
  ```bash
  npm run test:api
  ```
* **Production Start**:
  ```bash
  npm start
  ```

---

## Key Links & Portals
* **Web Frontend**: [http://localhost:5000](http://localhost:5000)
* **API Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)
* **DSA IDE**: [http://localhost:5000/dsa-ide](http://localhost:5000/dsa-ide)
* **Quiz Portal**: [http://localhost:5000/quiz-user](http://localhost:5000/quiz-user)
* **Mock Interviews**: [http://localhost:5000/interviews](http://localhost:5000/interviews)
* **Admin Hub**: [http://localhost:5000/admin](http://localhost:5000/admin)

---

## REST API Reference

Base URLs:
* **Local Development**: `http://localhost:5000`
* **Production**: `https://tech-prep-ai-three.vercel.app`

### 1. System & Health
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health, uptime, and MongoDB connection status |
| `ALL` | `/api/keepalive` | MongoDB Atlas heartbeat ping to prevent cluster idle sleep |

### 2. Authentication & User Management (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new student or admin account |
| `POST` | `/api/auth/login` | Authenticate credentials and receive JWT token |
| `GET` | `/api/auth/me?email=:email` | Get user profile details |
| `PUT` | `/api/auth/profile` | Update profile details, skills, and portfolio links |
| `GET` | `/api/auth/users` | List all registered users (Admin) |
| `PUT` | `/api/auth/users/:id/toggle-suspend` | Toggle account suspension status |
| `PUT` | `/api/auth/users/:id/reset-password` | Reset user password (Admin) |

### 3. Quizzes & Assessments (`/api/quizzes`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/quizzes` | List all available quizzes |
| `POST` | `/api/quizzes` | Create or update a technical quiz |
| `GET` | `/api/quizzes/:id` | Get quiz details by ID or customId |
| `DELETE` | `/api/quizzes/:id` | Delete a quiz |
| `POST` | `/api/quizzes/results` | Submit quiz attempt with answers and score |
| `GET` | `/api/quizzes/results` | Retrieve all student quiz attempts (Admin) |
| `GET` | `/api/quizzes/results/user/:email` | Get quiz submission history for a student |

### 4. Placement Tracker (`/api/placements`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/placements` | Get master placement drives |
| `POST` | `/api/placements` | Create a new campus placement drive |
| `GET` | `/api/placements/user/:email` | Get student-specific placement drives |
| `PUT` | `/api/placements/:id` | Update placement drive information |
| `PATCH` | `/api/placements/:id/status` | Update drive stage (`wishlist`, `applied`, `interview`, `offered`, `rejected`) |
| `POST` | `/api/placements/sync` | Bulk synchronize student placement drives |
| `DELETE` | `/api/placements/:id` | Remove a placement drive |

### 5. Resumes & ATS Scanner (`/api/resumes`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/resumes/templates` | List available resume templates |
| `POST` | `/api/resumes/templates` | Create or update a resume template (Admin) |
| `DELETE` | `/api/resumes/templates/:id` | Delete a resume template (Admin) |
| `POST` | `/api/resumes` | Create or update a resume |
| `POST` | `/api/resumes/scan-ats` | Score resume text against keywords & job descriptions |
| `GET` | `/api/resumes/user/:email` | Retrieve all resumes for a student |
| `GET` | `/api/resumes/:id` | Get a single resume by ID |
| `DELETE` | `/api/resumes/:id` | Delete a saved resume |

### 6. DSA & Compiler Sandbox (`/api/dsa`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/dsa/problems` | List all DSA problems |
| `POST` | `/api/dsa/problems` | Create a new DSA problem (Admin) |
| `GET` | `/api/dsa/problems/:problemId` | Get problem description, starter code, and test cases |
| `DELETE` | `/api/dsa/problems/:problemId` | Delete a DSA problem (Admin) |
| `GET` | `/api/dsa/draft` | Fetch cloud-saved code draft for user/problem/language |
| `PUT` | `/api/dsa/draft` | Save cloud code draft |
| `POST` | `/api/dsa/run` | Execute code against test cases in compiler sandbox |
| `POST` | `/api/dsa/submit` | Submit code solution & record evaluation verdict |
| `GET` | `/api/dsa/submissions/user/:email` | Retrieve user submissions and solved problem IDs |

### 7. Study Planner & Notes (`/api/planner`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/planner/tasks` | Create a study task |
| `GET` | `/api/planner/tasks/user/:email` | Get all tasks for a student |
| `PATCH` | `/api/planner/tasks/:id/toggle` | Toggle task completion |
| `DELETE` | `/api/planner/tasks/:id` | Delete a study task |
| `GET` | `/api/planner/notes/user/:email` | Retrieve active recall study notes |
| `POST` | `/api/planner/notes` | Create a note with tags and pinning |
| `PUT` | `/api/planner/notes/:id` | Update note content, title, or tags |
| `PATCH` | `/api/planner/notes/:id/pin` | Toggle note pinned status |
| `DELETE` | `/api/planner/notes/:id` | Delete a study note |

### 8. Mock Interviews (`/api/interviews`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/interviews` | List mock interviews (supports `?activeOnly=true`) |
| `POST` | `/api/interviews` | Create a mock interview template (Admin) |
| `PUT` | `/api/interviews/:id` | Update a mock interview template (Admin) |
| `DELETE` | `/api/interviews/:id` | Delete a mock interview template (Admin) |
| `GET` | `/api/interviews/attempts` | List all student interview attempts (Admin) |
| `POST` | `/api/interviews/attempts` | Submit a completed mock interview attempt |
| `GET` | `/api/interviews/attempts/user/:email` | Get interview attempt history for a student |
| `PATCH` | `/api/interviews/attempts/:id` | Add admin score & review feedback to an attempt |

### 9. Admin Telemetry (`/api/admin`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/telemetry` | Aggregated metrics for users, quizzes, drives, and system health |

---

## Testing API Endpoints

* **Automated Test Runner**:
  ```bash
  npm run test:api
  ```
  *(Verifies all 52 endpoints against local or deployed server)*
