# TechPrepAI

Full-stack developer preparation platform for DSA practice, mock interviews, quizzes, ATS resume building, and campus placement tracking.

---

## Repository Structure

```text
TechPrepAI/
├── FE/         # Active MERN + React/Vite application (frontend, backend, api, tests)
├── CE1/        # Earlier static/Express prototype snapshot
├── CE2/        # Intermediate static/Express + docs snapshot
├── docs/       # Shared API specs, compiler architecture & Postman guides
└── README.md   # Global repository overview
```

---

## Active App (`FE/`)

All active development and deployment live inside [`FE/`](./FE):

- **`FE/frontend/`**: React 19 + Vite + Tailwind CSS + Monaco Editor + Tree-sitter WASM IntelliSense
- **`FE/backend/`**: Express + MongoDB/Mongoose REST API (`/api/auth`, `/api/quizzes`, `/api/placements`, `/api/resumes`, `/api/dsa`, `/api/planner`, `/api/interviews`, `/api/admin`)
- **`FE/api/index.js`**: Vercel serverless API entry point
- **`FE/vercel.json`**: Vercel build & rewrite config

### Quick Start (from `FE/`)

1. Configure `FE/backend/.env` based on `FE/backend/.env.example`:
   ```env
   PORT=5000
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxx.mongodb.net/techprep_ai?retryWrites=true&w=majority
   JWT_SECRET=your_jwt_secret
   NODE_ENV=development
   ```
2. Install dependencies:
   ```bash
   npm --prefix FE/backend install
   npm --prefix FE/frontend install
   ```
3. Run locally:
   ```bash
   # Backend API (port 5000)
   npm --prefix FE run dev

   # Frontend Vite dev server (port 5173, proxies /api -> localhost:5000)
   npm --prefix FE run dev:frontend
   ```
4. Build & test:
   ```bash
   npm --prefix FE run build
   node --test FE/frontend/tests/intellisense.test.mjs
   npm --prefix FE run test:api   # requires MongoDB connection
   ```

---

## Vercel Deployment

`FE/vercel.json` builds `FE/frontend` to `frontend/dist` and routes `/api/*` to `/api/index.js`.
Ensure **Root Directory** in your Vercel Project Settings is set to `FE`.

---

## Documentation (`docs/`)

- [`docs/API_SPECIFICATION.md`](./docs/API_SPECIFICATION.md)
- [`docs/COMPILER_ARCHITECTURE.md`](./docs/COMPILER_ARCHITECTURE.md)
- [`docs/POSTMAN_TESTING_GUIDE.md`](./docs/POSTMAN_TESTING_GUIDE.md)
- [`docs/techprep_ai_postman_collection.json`](./docs/techprep_ai_postman_collection.json)
