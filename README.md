# PG Finder MVP

Foundation for a Hyderabad-first PG discovery and lead-generation platform.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create an environment file:

   ```bash
   cp .env.example .env
   ```

3. Update `DATABASE_URL` in `.env` for your local PostgreSQL database.

4. Generate Prisma client:

   ```bash
   npm run prisma:generate
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

Open `http://localhost:3000`.
