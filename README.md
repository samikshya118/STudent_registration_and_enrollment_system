# Student Registration and Enrollment System

Production-ready full-stack university enrollment platform built with React, Express, and PostgreSQL.

## Tech Stack

- Frontend: React + Vite + TypeScript
- Backend: Node.js + Express + TypeScript
- Database: PostgreSQL with Prisma ORM
- Auth: JWT + RBAC (`STUDENT`, `ADMIN`)
- Realtime: Socket.IO notifications
- Security: Helmet, CORS, input validation (Zod), rate limiting, bcrypt password hashing
- DevOps: Docker + docker-compose

## Monorepo Structure

- `backend/`: API, Prisma schema, services, auth, business rules
- `frontend/`: UI dashboards for student/admin workflows

## Features Implemented

### Student

- Self-registration using name, email, registration number, password
- Login using email or registration number
- Profile management (personal and academic fields)
- Browse courses with prerequisites and capacity usage
- Submit enrollment requests
- Track enrollment status (`PENDING`, `APPROVED`, `REJECTED`)
- Notifications center with read/unread state
- Realtime notification updates over WebSocket

### Admin

- Login using email + password
- View/search/filter students
- Update student status and profile metadata
- Create/list/delete courses with capacities and prerequisites
- Review enrollment requests (approve/reject)
- Capacity + prerequisite validation enforced at approval time
- Reporting APIs (enrollments, capacity usage, registrations)
- CSV export for enrollment report
- Audit logs for admin actions

## Security

- Password hashing via bcrypt (`12` rounds)
- JWT-based stateless authentication
- Role-based route authorization middleware
- Strong input validation with Zod
- Rate limiting on auth routes
- Secure headers via Helmet
- CORS configured via env vars

## Database Models

- `User` (role-aware auth identity)
- `StudentProfile` (student metadata)
- `Course` (capacity/credits)
- `CoursePrerequisite` (many-to-many self relation)
- `Enrollment` (status workflow)
- `Notification` (alerts)
- `AuditLog` (admin activity trail)

Indexes and constraints are included in `backend/prisma/schema.prisma` for scalability.

## Setup

## 1. Prerequisites

- Node.js 20+
- PostgreSQL 15+
- npm 10+

## 2. Install

```bash
npm install
```

## 3. Configure Environment

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update `backend/.env` with your local PostgreSQL connection string.

## 4. Database Migration + Seed

```bash
npm --workspace backend run prisma:generate
npm --workspace backend run prisma:migrate
npm run seed
```

Seeded credentials:

- Admin: `admin@university.edu` / `Admin@123`
- Student: `aarav.sharma@university.edu` / `Student@123`

## 5. Run Development

```bash
npm run dev
```

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend: [http://localhost:5000](http://localhost:5000)

## API Overview

### Auth

- `POST /api/auth/student/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Student

- `GET /api/students/me`
- `PUT /api/students/me`
- `GET /api/students/courses`
- `POST /api/students/enrollments`
- `GET /api/students/enrollments`
- `GET /api/students/notifications`
- `PATCH /api/students/notifications/:id/read`

### Admin

- `GET /api/admin/students`
- `PUT /api/admin/students/:id`
- `GET /api/admin/courses`
- `POST /api/admin/courses`
- `PUT /api/admin/courses/:id`
- `DELETE /api/admin/courses/:id`
- `GET /api/admin/enrollments`
- `PATCH /api/admin/enrollments/:id/review`
- `GET /api/admin/reports/registrations`
- `GET /api/admin/reports/enrollments`
- `GET /api/admin/reports/capacity`
- `GET /api/admin/audit-logs`

## Docker

Run full stack with PostgreSQL:

```bash
docker compose up --build
```

## Production Notes

- Use strong `JWT_SECRET` and managed secret storage
- Configure SMTP in `backend/.env` to enable email alerts
- Put backend behind a reverse proxy and HTTPS
- Add CI jobs for lint/test/build and migration checks
- Add observability (metrics/traces) for high-scale deployment

## Current Scope and Extensibility

Included:
- Realtime notifications
- CSV report export
- Audit logs
- Pagination and indexed entities

Easy next upgrades:
- Password reset and MFA
- S3/GCS file upload for profile media
- Granular policy engine
- PDF reporting
- Queue-based email delivery
