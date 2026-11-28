# Digital Wardrobe

Digital Wardrobe is a React/Vite frontend, an Express API, and a PostgreSQL database.

## Requirements

- Node.js and npm
- Docker with the Docker Compose plugin (for the included local PostgreSQL service)

## Start locally

1. Create backend/.env from backend/.env.example if absent. Set DB_PASSWORD and JWT_SECRET to private values. For an existing Docker volume use its current password. Optionally configure Gemini.
2. Start the database with `docker compose --env-file backend/.env up -d db`.

3. Install backend dependencies, create the tables, and start the API:

   ```sh
   cd backend
   npm ci
   npm run db:setup
   npm start
   ```

   The API listens at <http://localhost:3001>. Check its database connection at <http://localhost:3001/api/health>.

4. In a second terminal, install and start the frontend:

   ```sh
   cd frontend
   npm ci
   npm run dev
   ```

   Open the local URL printed by Vite.

`npm run db:setup` is safe to run again: it creates missing tables and indexes without deleting existing records. Stop the database with `docker compose down`; its data remains in the named volume.

See [DEPLOYMENT.md](DEPLOYMENT.md) for hosted setup and submission.

## Vercel services

The root `vercel.json` builds `backend` (Express) and `frontend` (Vite) as two services. Requests to `/api` and `/api/*` go to Express with their paths preserved; all other requests go to Vite. The browser uses same-origin `/api` requests. Neither service makes runtime calls to the other, so no internal service bindings are required. Supabase remains an external database configured through `DATABASE_URL`.

Set server secrets `DATABASE_URL` and `JWT_SECRET` in Vercel. Leave `VITE_API_URL` unset for this deployment. Both services import `shared/wardrobe.json` from the repository root, so deploy the entire repository. Each service installs its own dependencies. The legacy `api/index.js` adapter is not used by services mode.

Run `vercel dev` from the repository root to test both services together (`vercel dev --local` runs without cloud authentication). For separate `npm start` / `npm run dev` development, Vite proxies `/api` to the local Express server on port 3001.
