# RecallOps AI
An incident response agent that remembers, learns and improves.

## Architecture
React/Vite/Tailwind (GitHub Pages) → FastAPI (Render) → SQL database (records), Groq (analysis), Hindsight Cloud (memory).
UI is in `frontend/src/App.jsx`, API in `backend/app/main.py`.

## How Hindsight is used
- **Retain:** resolving an incident stores symptoms, real root cause, fix and lessons (`document_id` = incident ID). If this fails, the incident stays Active.
- **Recall:** each investigation recalls related memories and passes them to Groq. Steps are labelled with the memory they came from (labels are assigned by the model, so verify them against the text shown).
- **Reflect:** the Memory page button, for questions across past incidents.

Memory lives in Hindsight, so it persists across browser sessions and backend restarts.

## Deploy from an Android phone
1. Get API keys: console.groq.com and Hindsight Cloud (ui.hindsight.vectorize.io).
2. On github.com (desktop-site mode), open the repo → Code → Codespaces → create. Upload `RecallOps-AI.zip` into the file explorer, then run in the terminal:
   `unzip -o RecallOps-AI.zip && rm RecallOps-AI.zip && git add -A && git commit -m "RecallOps AI" && git push`
   (An empty repo needs one README first. The default branch must be `main`.)
3. Repo Settings → Pages → Source: **GitHub Actions**.
4. Render → New → Blueprint → pick the repo. Enter the keys and an APP_TOKEN (any long password). For DATABASE_URL paste a free Postgres URL (e.g. Neon). Do not leave it on SQLite in production: Render's free disk is wiped on restart.
5. Repo Settings → Secrets and variables → Actions → Variables: `VITE_API_URL` = your Render URL. Re-run the workflow.
6. Open https://harinijs27-alt.github.io/-Hindsight-AI-Agent./ → Settings → enter the token → test connections.

## Local run
Backend: `cd backend && pip install -r requirements.txt && uvicorn app.main:app` (export the variables from `.env.example`; omit DATABASE_URL for SQLite).
Frontend: `cd frontend && npm install && npm run dev`

## API (header `X-App-Token` if set; live docs at `/docs`)
- `GET/POST /api/incidents` — list, create `{title, description, severity, category}`
- `POST /api/incidents/{id}/investigate`
- `POST /api/incidents/{id}/resolve` — `{root_cause, resolution, lessons}`
- `GET /api/memory?q=`, `GET /api/reflect?q=`, `GET /api/status`

## Demo script (about 4 minutes)
Use a new `HINDSIGHT_BANK_ID` so the bank starts empty.
1. Settings: show all three connections.
2. Report "Database connection failure". Point out no memories are recalled.
3. Resolve: cause "connection pool leak in order worker"; fix "close sessions, add PgBouncer, cap pool at 20"; lesson "alert at 80% of max connections".
4. Close the tab and reopen (new session).
5. Report "DB connections exhausted again". Show recalled memory, the similar incident, and the steps labelled "From memory".
6. Say: "The second answer uses our own fix, not only generic advice."

## Testing
Run the demo script against real keys; it is the end-to-end test. `npm run build` checks the frontend.

## Band AI (desktop requirement)
Band Desktop (macOS, Windows, Linux) connects local coding agents such as Claude Code or Codex in shared rooms. It does not run on Android, and this web app does not integrate with it. With a computer: install from https://www.band.ai/download, sign in, open this repo, and have two agents build and review a change. Docs: https://docs.band.ai/band-desktop
Ask the organizers: Is Band Desktop mandatory for judging? Does using it for development count, or must the product call Band? Can you borrow a computer or use a teammate's?

## UI
Dark navy dashboard, sidebar on desktop, scrolling top navigation on phones; pages for Dashboard, Report, Investigation, History, Memory, Analytics and Settings.
