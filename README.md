# StaffHub — COMP3123 Assignment II

**Student:** Felipe Mattos | **Student number:** 101581203 | **Course:** COMP3123 Full Stack Development I

A responsive employee management application built with **React/Vite/Bootstrap**, **Node.js/Express**, **MongoDB/Mongoose**, JWT authentication and owner-scoped employee CRUD/search. The backend builds upon the student's own Assignment I project.

## Architecture

```text
Browser (React at localhost:8080)
     |
     | /api/v1/* and /uploads/* (Nginx reverse proxy)
     v
Express API (backend:3000) --- JWT authentication, validation, owner checks
     |
     v
MongoDB (mongo:27017, database: comp3123_assignment2)
     ^
     |
mongo-express UI (localhost:8081, local-only + basic auth)
```

MongoDB is not accessed directly from the frontend. The backend is the only service that reads and writes employee/user documents.

## Repository structure

```text
backend/
  Dockerfile, .env.example, package.json, server.js
  src/app.js                   Express app, CORS, Helmet, health and static images
  src/config/db.js             MongoDB connection
  src/controllers/             User and employee controllers
  src/middleware/              JWT, upload, validation, limiting, logging, errors
  src/models/                  User, Employee
  src/routes/                  User and employee endpoints
  src/validators/              Input validation
  uploads/.gitkeep             Mounted upload directory; actual photos ignored
  postman/COMP3123_Assignment2.postman_collection.json
  tests/                       API regression tests
frontend/
  Dockerfile, nginx.conf, vite.config.js
  src/App.jsx                  React screens/routes and forms
  src/api.js                   Axios client/interceptors and endpoints
  src/main.jsx, src/style.css
docker-compose.yml             Four services and persistent data volumes
.env.example                   Template for local credentials (no secrets committed)
```

## Quick start (Docker)

Requires Docker Desktop with Compose.

```bash
git clone https://github.com/felipervm/101581203_COMP3123_Assignment2.git
cd 101581203_COMP3123_Assignment2
```

On Windows PowerShell, create the environment file:

```powershell
Copy-Item .env.example .env
```

**Edit `.env` before starting.** Set a strong random `JWT_SECRET`, `MONGO_EXPRESS_USER` and `MONGO_EXPRESS_PASSWORD`. This file is ignored by Git; do not commit it.

```powershell
docker compose up --build -d
docker compose ps
```

- **React UI:** http://localhost:8080
- **API health:** http://localhost:3000/health
- **mongo-express:** http://localhost:8081 (credentials from your .env)
- **MongoDB:** `mongo:27017` *inside* the Compose network. Direct host exposure is deliberately disabled.

The Compose backend reads `MONGODB_URI=mongodb://mongo:27017/comp3123_assignment2`. A named volume keeps MongoDB records; another volume keeps profile pictures under `/app/uploads`. `docker compose down` preserves data, while `docker compose down -v` **deletes** named volumes and should not be used for ordinary restarts.

**Upgrading from an earlier version:** the previous prototype used `comp3123_assignment1` in the same MongoDB volume. The new app uses `comp3123_assignment2`, as required. Existing data remain in the old database and will not appear in the new app. Re-register sample users and recreate test employees. This migration does not erase the old volume.

To check backend logs:

```bash
docker compose logs backend --tail=50
docker compose exec backend sh -c 'tail -n 20 logs/app.log'
```

## Development without Docker

Install Node.js 20+ and a local MongoDB instance.

Backend:

```bash
cd backend
npm install
# Copy .env.example to .env; change JWT_SECRET and MONGODB_URI
npm start
```

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies requests to http://localhost:3000.

### Configuration / environment variables

| Variable | Purpose |
| --- | --- |
| `JWT_SECRET` | Long unique private signing key, required |
| `MONGO_EXPRESS_USER`, `MONGO_EXPRESS_PASSWORD` | Local database viewer login, required by Compose |
| `MONGODB_URI` | MongoDB connection string (Compose passes via service name) |
| `MONGODB_DB` | Database name; defaults to `comp3123_assignment2` |
| `PORT` | Express listening port, default 3000 |
| `JWT_EXPIRES_IN` | JWT lifetime; Compose uses 12h |
| `CORS_ORIGIN` | Comma-separated allowed browser origins, e.g. `http://localhost:8080,http://localhost:5173` |
| `UPLOAD_DIR` | Persistent server upload directory (Compose uses `/app/uploads`) |
| `NODE_ENV` | Development/production/test |
| `VITE_API_URL` | Optional frontend Axios base URL; defaults to `/api/v1` (proxied) |

Never put secrets in Vite environment variables; browser-side variables are public.

## REST API

The following endpoints use prefix `/api/v1`:

| Method | Path | Status | Description |
| --- | --- | --- | --- |
| POST | `/user/signup` | 201 | Register with username/email/password |
| POST | `/user/login` | 200 | Login by username **or** email; returns JWT |
| GET | `/emp/employees` | 200 | List only current user's employees |
| POST | `/emp/employees` | 201 | Create employee; optional multipart profile picture |
| GET | `/emp/employees/search?department=...&position=...` | 200 | Owner-scoped, case-insensitive partial match |
| GET | `/emp/employees/:eid` | 200 | Employee details |
| PUT | `/emp/employees/:eid` | 200 | Update employee; optionally replace picture |
| DELETE | `/emp/employees?eid=...` | 204 | Delete employee and associated uploaded photo |
| GET | `/health` | 200 | Application and MongoDB state |

All employee routes require `Authorization: Bearer <JWT>`. The backend takes the owner ID exclusively from JWT and returns **403** for attempts to access someone else's employee. Search always includes the owner filter; search query text is validated and escaped before being used as a regular expression.

### Multipart profile picture

The POST/PUT employee APIs accept `multipart/form-data` (form text fields plus optional file field `profile_picture`). Image formats: **JPEG, PNG and WebP**; maximum **2 MiB**. Multer assigns a UUID filename; the server checks file MIME type and magic bytes. Rejected files return 400, invalid form data are cleaned up, and replaced/deleted employee photos are removed when practical. The API returns `/uploads/<uuid>.<ext>` for the frontend to display. Images are stored on a **named Docker volume**, not as raw bytes in MongoDB. Pre-existing Base64 pictures from the initial prototype remain supported for display but the new upload API uses multipart.

### Frontend / session

Routes:
- `/login` and `/signup` (public)
- `/employees` (employee table, search by department/position)
- `/employees/add` (create)
- `/employees/:id` (view)
- `/employees/:id/edit` (edit)
- `/search` (dedicated API-backed search, also useful for evidence)
- Unknown routes show Not Found within authenticated workspace

React Router protects private routes and redirects users without a session to `/login`. A shared Axios instance obtains the JWT from sessionStorage on each request and sends it as Bearer authorization. sessionStorage persists across refreshes in the same tab, but not after closing the tab. A protected API 401 clears the session and redirects to login. Logout clears credentials; the browser back button cannot recover a protected view. User input is checked on the client for user experience and on the server for security.

The Bootstrap UI includes responsive navigation, loading/empty/error states, confirmation before deletion, photo preview and placeholders. Axios converts network, validation and 429 errors into friendly messages.

### Security

- bcrypt password hashes; password field excluded from API responses
- Signed JWT + server-side owner enforcement (users never supply owner IDs)
- Helmet response headers and explicit CORS allowed-origin list; never wildcard
- Auth limiter (5/min/IP) and general limiter (200/15min/IP); 429 JSON responses
- express-validator and centralized JSON errors (400,401,403,404,409,429,500)
- Upload restrictions: file type, magic bytes, 2 MiB, UUID names, cleanup
- No MongoDB host port exposure; mongo-express bound to localhost with basic auth
- JWTs, passwords, MongoDB secrets and real .env files are not committed
- Winston local logs in `backend/logs/app.log` and `backend/logs/error.log`. Request method, path, status and validation/auth events are logged; passwords, JWT secrets and full tokens are excluded.
- Health endpoint `GET /health` reports `database: "connected"`; backend Docker health check monitors it

## Postman testing and evidence

Import **`backend/postman/COMP3123_Assignment2.postman_collection.json`** into Postman. Set collection variable `baseUrl` to `http://localhost:3000`. Use the provided User A/B flows to obtain `tokenA` and `tokenB`. Tests include CRUD, search, ownership, JWT errors, validation, duplicate users, rate limiting, and success/failure upload scenarios. For file tests, manually select a file in the `profile_picture` form-data row: valid PNG/JPG/WebP under 2 MiB, a wrong file type, and an image over 2 MiB.

For the required two-user UI evidence, create two distinct accounts and employees under each, log in separately and confirm each user can only see/search their own employees. Paste the other user's MongoDB employee ID into the details/edit URL and verify it is rejected. Test logged-out redirects, invalid/expired JWT, 429 UI messaging, oversized and invalid files, and screenshot the frontend messages. Include MongoDB screenshots of users and employees, owner ObjectIds, hashed passwords and the `profile_picture` URL string. The profile picture file bytes reside in the upload volume.

## Sample grading accounts

Use **only** fictional testing credentials. Create these users through Signup in the local test database (they do not automatically exist):

- User A: `markerA@example.com` / `MarkerPass123!` (username: `markerA`)
- User B: `markerB@example.com` / `MarkerPass123!` (username: `markerB`)

These are demonstration credentials for local grading, not secrets for any real account. If the marker uses a fresh database they must register these accounts first.

## Submission

Upload **two ZIPs** (backend and frontend separately, without `node_modules`), the updated Postman collection, README, templates, Docker Compose file and Dockerfiles (the last four are available in the linked public repository), plus screenshot evidence of frontend, MongoDB, two-user access, rate limiting, validation and Postman. Public repository: https://github.com/felipervm/101581203_COMP3123_Assignment2.

## Known limitations

- The sample credentials are not automatically seeded; the grader creates them once.
- MongoDB and uploaded photos are separate named volumes: moving only one volume breaks photo links.
- Profile picture URLs are publicly readable via `/uploads` if known; they are UUID-based but not access-controlled. Use private signed media URLs for production.
- In this course project, sessionStorage is used instead of httpOnly cookies; XSS defenses and HTTPS would require further production hardening.
- Built-in text search is intended for a small demo dataset, not large-scale full-text indexing.
