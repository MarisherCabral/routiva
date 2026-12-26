# Routiva: Every route, within reach

**A community-powered mobility and transportation platform for commuters in Angeles City, Pampanga.**

## Project Status

**Active Development — Angeles City Pilot**

Routiva has implemented its core route discovery, fare estimation, community reporting, interactive mapping, saved trips, offline support, and basic AI assistant features.

Transportation data and external integrations are still undergoing verification.

See [Development Status](docs/status.md) for the complete progress report, outstanding features, and verification requirements.

## Requirements

- Node.js 22.18 or newer
- PostgreSQL 16 with PostGIS
- Permission to create the PostGIS extension

## Run Locally

### 1. Start the API

```bash
cd apps/api
cp .env.example .env
```

Configure `DATABASE_URL` in `.env`, then run:

```bash
npm install
npx prisma generate
npm run db:migrate
npm run db:import
npm run dev
```

API: `http://localhost:4000`

The Angeles City data import is safe to rerun and preserves your edits.

### 2. Start the Web Application

Open a second terminal:

```bash
cd apps/web
npm install
npm run fetch:routes
npm run dev
```

Web application: `http://localhost:5173`

`npm run fetch:routes` is optional. It saves OpenStreetMap route lines for the map.

## Make Yourself an Admin

Register an account on the website, then run:

```bash
cd apps/api
npm run grant -- you@example.com ADMIN
```

Replace `you@example.com` with your registered email address.

The **Manage** menu will then allow you to manage routes. Enter landmarks in riding order and add the return journey as a separate route.

## Enable Routiva AI

Without an API key, the assistant uses a free basic-answer mode.

To enable live AI responses, add the following to `apps/api/.env`:

```env
ANTHROPIC_API_KEY=your_api_key_here
```

Restart the API after configuring the key.

API usage is billed to the account associated with that key. Never expose the key in the frontend or commit it to GitHub.

## Tests

**API tests:** Use an empty test database. These tests are destructive and can delete all users in the configured test database.

```bash
cd apps/api
npm test
```

Set `NODE_ENV=test` and configure `DATABASE_URL` to point to a dedicated empty test database before running.

**Web tests:**

```bash
cd apps/web
npm test
```

## Offline Support

Offline functionality is available through a production build:

```bash
npm run build
npx vite preview
```

## Sample Data

The following command adds fictional sample records for development only:

```bash
cd apps/api
npm run db:seed
```

## Project Structure

```text
routiva/
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── lib/
│   │   │   ├── middleware/
│   │   │   └── modules/
│   │   ├── data/
│   │   └── prisma/
│   └── web/
│       ├── scripts/
│       └── src/
│           ├── components/
│           ├── pages/
│           └── lib/
├── brand/
├── docs/
│   ├── api.md
│   ├── deployment.md
│   ├── security.md
│   └── status.md
└── README.md
```

---

**Routiva — Every route, within reach.**