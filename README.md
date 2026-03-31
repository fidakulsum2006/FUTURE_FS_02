# Mini CRM (Task 2)

Professional full-stack Client Lead Management System with:
- React frontend (animated professional UI)
- Node.js + Express backend (REST APIs, business logic)
- MySQL database (lead storage, statuses, notes, follow-up dates)

## Live Demo

Deployed app: [future-fs-02-beryl-six.vercel.app](https://future-fs-02-beryl-six.vercel.app)

## Features Implemented

- Lead CRUD workflow:
  - Create lead (name, email, source, status)
  - View all leads
  - Update lead status (`new`, `contacted`, `converted`)
- Notes and follow-up management:
  - Add latest note per lead
  - Set next follow-up date
- Dashboard UX:
  - Animated professional interface
  - Status analytics cards
  - Search + status filtering
  - Responsive design for desktop/mobile

## Project Structure

```text
mini-crm/
  src/                  # React app
  server/
    src/index.js        # Express API
    src/db.js           # MySQL connection pool
    schema.sql          # Database schema
    .env.example        # Backend environment template
```

## Backend Setup (Node + MySQL)

1. Create database/table:
```sql
-- run inside MySQL
SOURCE server/schema.sql;
```

2. Configure environment:
```bash
cd server
cp .env.example .env
```

3. Install dependencies and start backend:
```bash
cd server
npm install
npm run dev
```

Backend runs at `http://localhost:5000`.

## Frontend Setup (React)

```bash
cd mini-crm
npm install
npm start
```

Frontend runs at `http://localhost:3000`.

Optional API override:
```bash
REACT_APP_API_BASE_URL=http://localhost:5000/api
```

Optional admin key (for protected write actions):
```bash
REACT_APP_ADMIN_API_KEY=your_admin_key
```

## API Endpoints

- `GET /api/health` - health check
- `GET /api/leads` - list leads
- `POST /api/leads` - create lead
- `PUT /api/leads/:id` - update lead status
- `POST /api/leads/:id/notes` - save note + next follow-up

If `ADMIN_API_KEY` is set in backend `.env`, write endpoints require header `x-admin-api-key`.

## Build and Test

```bash
npm run build
npm test -- --watchAll=false
```
