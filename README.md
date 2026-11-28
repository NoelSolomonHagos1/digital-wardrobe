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
