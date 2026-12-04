# COMP3123 Assignment II — StaffHub Employee Management

**Student:** Felipe Mattos · **Student ID:** 101581203 · **Course:** COMP3123 Full Stack Development I

A full-stack employee management application with **React + Bootstrap**, **Node.js/Express**, **MongoDB/Mongoose**, JWT user authentication, employee CRUD, department/position search and profile picture upload.

This Assignment II extends the student's own Assignment I backend; the original Assignment I repository and its `main` branch remain unchanged.

## Directory structure

```text
backend/               Express REST API, authentication, validation, MongoDB
  src/                 routes, controllers, models, middleware, services
  postman/             Postman collection from Assignment I
  Dockerfile
frontend/              React/Vite/Bootstrap application
  src/App.jsx          signup, login/logout, employee CRUD, search
  src/api.js           Axios REST API client
  src/style.css        responsive UI
  Dockerfile
  nginx.conf
docker-compose.yml     MongoDB + backend + frontend services
.env.example
```

## Getting started using Docker Compose

Requirements: Docker Desktop / Docker Compose.

```bash
git clone https://github.com/felipervm/101581203_COMP3123_Assignment2.git
cd 101581203_COMP3123_Assignment2
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env`. Edit the new `.env` file and choose a unique, long `JWT_SECRET`, then run:

```bash
docker compose up --build -d
docker compose ps
```

- **React app:** http://localhost:8080
- **API health:** http://localhost:3000/health
- **MongoDB:** mongodb://localhost:27017

After testing: `docker compose down` (preserves MongoDB volume). **Do not use `down -v`** unless you want to erase database data.

## Run without Docker

You will need MongoDB running locally.

Backend:

```bash
cd backend
npm install
# configure .env with MONGODB_URI and JWT_SECRET
npm start
```

Frontend (a second terminal):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to http://localhost:3000.

## Application features

- Signup, login and logout
- Protected employee dashboard, JWT-authenticated API
- Add employee with validation and profile photo (JPG, PNG or WebP under 500 KB)
- List all employees with salary, position, department and photo
- View a specific employee, edit/update, delete with confirmation
- Search/filter employees by department and position
- Responsive Bootstrap layout, reusable components and API service
- MongoDB persistence with owner-based access controls

### Profile pictures

The browser reads the photo as a Base64 data URL. The backend validates the image type and length and stores the image string in MongoDB alongside the employee. This assignment-specific approach avoids requiring an additional persistent object-storage server in Docker. It is intended for demonstration-sized images, not large-scale production uploads.

## REST endpoints

| Method | Route | Purpose |
| --- | --- | --- |
| POST | /api/v1/user/signup | Register |
| POST | /api/v1/user/login | Authenticate |
| GET | /api/v1/emp/employees | List employees |
| POST | /api/v1/emp/employees | Add employee |
| GET | /api/v1/emp/employees/:eid | Employee details |
| PUT | /api/v1/emp/employees/:eid | Update employee |
| DELETE | /api/v1/emp/employees?eid=... | Delete employee |
| GET | /health | API / database health |

Employee endpoints require `Authorization: Bearer <JWT>`.

## D2L submission checklist

The professor requests two **separate ZIP files** without `node_modules`, even though the GitHub project is a single monorepo. Zip `backend/` and `frontend/` separately. Also supply:
- One screenshot of MongoDB collections and document data
- 5–8 Postman API screenshots covering authentication and CRUD
- 5–8 screenshots of React CRUD pages
- 2–3 search screenshots for department and position
- Link to this GitHub repository
- Docker Compose demonstrating all three containers

The screenshot evidence must be captured from **your running application and your own MongoDB/Postman sessions**. The GitHub repository does not replace the required ZIPs/screenshots.

## Notes

Never commit `.env` or real credentials. The app must be tested with Docker and a working database before submission.
