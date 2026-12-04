# Assignment II — Final Evidence & Submission Checklist

**Important:** Screenshots taken for the original prototype are genuine evidence of that version only. The new GitBook-compliant version requires fresh screenshots of its API search, multipart file upload, four Docker services and database named `comp3123_assignment2`.

## Start the updated application

1. `git pull origin main`
2. Edit the existing root `.env` and add `MONGO_EXPRESS_USER` and `MONGO_EXPRESS_PASSWORD` in addition to the existing `JWT_SECRET`. Do not replace or commit your existing JWT secret.
3. `docker compose up --build -d`
4. `docker compose ps` should show **mongo, mongo-express, backend, frontend**.
5. `Invoke-RestMethod http://localhost:3000/health` should return `database_name: comp3123_assignment2` and `database: connected`.
6. Open React at `http://localhost:8080`; MongoDB viewer at `http://localhost:8081`.

The database is now `comp3123_assignment2`, so previously created users/employees in `comp3123_assignment1` are not shown. Recreate demonstration accounts and sample employees; do not run `docker compose down -v`.

## Screenshot groups

### MongoDB
- [ ] `users` collection visible in mongo-express (or `mongosh`) with **hashed** password value, not plain password
- [ ] `employees` collection and its `user` ObjectId matching an existing `users._id`
- [ ] `profile_picture` showing a **/uploads/<uuid>.<ext> path**, not Base64 image bytes

### Authentication / security
- [ ] Signup and login screens (success)
- [ ] Signup invalid email or weak password (400/client messages)
- [ ] Login wrong password (401)
- [ ] Logout and redirect to `/login` when visiting `/employees`
- [ ] 429 rate limiting: repeat invalid Login more than 5 times in one minute; UI displays a friendly message
- [ ] Two-user UI: User A only sees/searches A employees, User B only sees/searches B employees
- [ ] User A tries to open `/employees/<B employee ID>` and edit `/employees/<B employee ID>/edit`; receives 403
- [ ] Repeat unauthorized checks for User B

### React CRUD / search / photo
- [ ] Employee table with photos
- [ ] Add employee form
- [ ] Details
- [ ] Edit
- [ ] Delete confirmation and post-delete list
- [ ] Search by department
- [ ] Search by position
- [ ] Search with no matches / clear filters
- [ ] File upload success, preview and result on details/list
- [ ] Invalid image type rejected
- [ ] Image larger than 2 MiB rejected

### Postman — import updated collection
- [ ] Open `backend/postman/COMP3123_Assignment2.postman_collection.json`
- [ ] Login, GET list, POST create, GET single, PUT update, DELETE
- [ ] New GET `/employees/search?department=Engineering&position=Developer`
- [ ] Multipart POST with local `profile_picture` file (field type **File**, not text)
- [ ] Multipart upload with invalid or oversized file (400)
- [ ] Duplicate signup 409 and JWT missing 401

### Deployment / logging
- [ ] `docker compose ps` showing four healthy/running services
- [ ] GET /health showing database connected
- [ ] `docker compose logs backend --tail=40`
- [ ] `docker compose exec backend sh -c 'tail -n 25 logs/app.log'`

## Files to submit

1. `101581203_COMP3123_Assignment2_backend.zip`
2. `101581203_COMP3123_Assignment2_frontend.zip`
3. `COMP3123_Assignment2.postman_collection.json`
4. `docker-compose.yml`
5. `README.md` and `.env.example`
6. Screenshots PDF and/or individual PNGs (based on D2L's upload options)
7. Public GitHub: https://github.com/felipervm/101581203_COMP3123_Assignment2
8. Backend code: https://github.com/felipervm/101581203_COMP3123_Assignment2/tree/main/backend
9. Frontend code: https://github.com/felipervm/101581203_COMP3123_Assignment2/tree/main/frontend

Create fresh ZIPs after pulling the GitHub updates:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\prepare-submission.ps1
```

All files will appear in `submission\`. The two ZIPs must not include `node_modules` or `.env`.
