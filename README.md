# Go4it — Glimpse. Grasp. Grow.

Global career opportunity discovery and selection intelligence platform for university students and recent graduates.

## Tech Stack

- **Frontend:** Vite, React, JavaScript, Tailwind CSS, React Router
- **Backend:** Node.js, Express.js (modular routes, controllers, services, middleware)
- **Database & ORM:** SQLite (local development) with Prisma ORM (portable to PostgreSQL for cloud production)
- **Authentication:** Email & password with `bcryptjs` hashing and JWT stored in HTTP-only cookies

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables (optional for local development)**
   Copy `.env.example` to `.env` and adjust values if needed. By default, local development uses `DATABASE_URL="file:./dev.db"` and requires no AI API key.

3. **Initialize database & seed sample dataset**
   ```bash
   npm run db:generate
   npm run db:push
   npm run seed
   ```

4. **Start the full-stack development server (port 3000)**
   ```bash
   npm run dev
   ```

5. **Production build & start**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Data Integrity & Privacy Principles

- Seeded opportunities and aggregate analytics are explicitly labelled as `[SAMPLE DATA]` / illustrative sample datasets.
- Individual candidate profiles are never displayed; only aggregate statistics are shown.
- Career alignment outputs strictly `Strong Match` or `Not a Strong Match` with transparent reasoning, without match percentages or selection probability scores.
- Note: Local SQLite (`dev.db`) is intended for local development. Switch `datasource db` in `prisma/schema.prisma` to `postgresql` with a managed database URL before deploying to persistent cloud hosting.
