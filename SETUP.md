# GitHub and local setup (Windows PowerShell)

Repository: https://github.com/kgouthamka-ship-it/Smart-healthcare-management-for-rural-communities-

## Upload
Extract this ZIP into a folder named `Smart-Healthcare-GitHub-Ready` in Downloads. Open PowerShell and run:

```powershell
cd $HOME\Downloads
git clone https://github.com/kgouthamka-ship-it/Smart-healthcare-management-for-rural-communities-.git
cd Smart-healthcare-management-for-rural-communities-
robocopy "$HOME\Downloads\Smart-Healthcare-GitHub-Ready" "." /E /XD .git
```

Robocopy exit codes 0–7 normally indicate success; 8 or higher indicates errors. It copies files without deleting existing remote files; review overlapping files and old files before committing. Authenticate with a GitHub account that has write access. If the remote contains existing tracked secrets or private uploads, do not push them; review `git ls-files` and remove them from tracking and rotate credentials as appropriate. Do not force push.

```powershell
git status --short
git add -A
git diff --cached --stat
git diff --cached --name-only
git commit -m "Set up Smart Healthcare Management System"
git push -u origin HEAD
```

If the repository is protected, push a separate branch and open a pull request. If Git reports no changes, review the current repository before proceeding.

## Local development
Install Git, Node.js 22 LTS (or another supported Node release >=20), and Docker Desktop if using MQTT. Create a separate MongoDB Atlas database for demonstration, or use a local MongoDB instance. Do not use real patient records.

From the repository root:

```powershell
Copy-Item BACKEND/.env.example BACKEND/.env
Copy-Item frontend/.env.example frontend/.env
notepad BACKEND/.env
```

Set `MONGODB_URI` to your own database connection string, and replace `JWT_SECRET` with a unique random value. For Atlas, configure a database user and allow only the required client IPs. Do not commit `.env`.

Optional MQTT broker (Docker Desktop must be running):

```powershell
docker compose up -d mosquitto
```

The included broker permits anonymous access for local demonstrations only. Do not expose it publicly. Without a broker, MQTT messages are unavailable and the backend will retry its connection.

Terminal 1, from repository root:

```powershell
cd BACKEND
npm ci
npm run build
npm run dev
```

Terminal 2, from repository root:

```powershell
cd frontend
npm ci
npm run build
npm run dev
```

Open http://localhost:5173. Backend: http://localhost:5000. Swagger: http://localhost:5000/api-docs (when enabled). The backend does not define a health-check endpoint at `/api/health`.

Optional demo data: from BACKEND, run `npm run seed` **only** against a fresh, disposable demo database; it deletes existing documents and creates accounts with a public demo password. See README for demo login details. Never use demo accounts or data in production.

## Scope and verification
- Both TypeScript checks passed using the dependencies from the supplied archive after case and type fixes. A full Vite build, clean npm installation, MongoDB connection, MQTT connection, and browser test have not been verified in the preparation environment.
- Original legacy JavaScript, research-paper files, and deployment files are retained. The current npm scripts use the TypeScript implementation. The legacy Vercel configuration points to the older JS entry point; review or replace it before deployment. GitHub storage alone does not host the Node backend or MongoDB.
- The archive excludes private environment files, runtime uploads, dependencies, and generated files. Use only synthetic data until privacy, authentication, and production security are reviewed.
