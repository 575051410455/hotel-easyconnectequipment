# Summary: Asset Ledger — Grand Richmond Hotel Equipment System

> **Status: Fully operational** — Last verified 2026-04-14 (Phase 7)

## Overview

Converted a **frontend-only Figma prototype** into a **full-stack application** with a real PostgreSQL database, REST API, and modern React frontend. All API endpoints connected, auth flow working, data fetching verified end-to-end. Complete gap analysis performed — all missing CRUD operations, empty states, and unconnected pages now resolved.

| Metric | Backend | Frontend | Total |
|--------|---------|----------|-------|
| Files | ~23 | ~99 | ~122 |
| UI Components | — | 55+ (shadcn/ui) + 12 blocks | 67+ |
| Dependencies | 10 | 36 | 46 |
| API Endpoints | 46 | — | 46 |
| Pages/Routes | — | 11 | 11 |
| Database tables | 5 | — | 5 |
| Seeded data | — | — | 22 rooms, ~100 equipment, 7 users |

---

## Architecture

```
┌────────────────────────────────────────────────────┐
│  frontend/ (Bun + Vite :5173)                      │
│                                                    │
│  @tanstack/react-router ── 11 page routes          │
│  @tanstack/react-query  ── Server state cache      │
│  @tanstack/react-table  ── Equipment data table    │
│  @tanstack/react-form   ── Forms + Zod validation  │
│  shadcn/ui + Tailwind   ── UI components           │
│  shared/types.ts        ── Zod schemas (mirror)    │
│                     │                              │
│                     │ fetch(/api/*)                │
│                     ▼                              │
├────────────────────────────────────────────────────┤
│  backend/ (Bun + Hono :3000)                       │
│                                                    │
│  Hono routes  ── 12 route modules (46 endpoints)   │
│  @hono/zod-validator ── Request validation         │
│  jose + bcryptjs ── JWT auth + password hashing    │
│  shared/types.ts ── Zod schemas (source of truth) │
│                     │                              │
│                     │ Drizzle ORM                  │
│                     ▼                              │
│  PostgreSQL (5 tables, 6 enums)                    │
└────────────────────────────────────────────────────┘
```

---

## Backend Stack

| Component | Package | Purpose |
|-----------|---------|---------|
| Runtime | **Bun** | JavaScript runtime + package manager |
| Framework | **Hono** | Lightweight HTTP framework |
| Validation | **@hono/zod-validator** + **Zod** | Type-safe request validation |
| ORM | **Drizzle ORM** + **postgres** | Type-safe SQL with PostgreSQL |
| Auth | **jose** + **bcryptjs** | JWT tokens + password hashing |
| Migrations | **drizzle-kit** | Schema push + migration generation |

### Database Tables
| Table | Rows (seeded) | Key Columns |
|-------|--------------|-------------|
| `users` | 7 | email, password_hash, role (admin/manager/staff), department, phone |
| `rooms` | 22 | room_number (unique), building (East/West/North Wing), floor, room_type enum |
| `equipment` | ~100+ | code (unique "EQ001"), serial_number, warranty_expiry, category enum |
| `inspections` | 10 | inspector_name, result enum, department |
| `maintenance_schedules` | 5 | schedule_type enum, priority enum, due_date |

### API Endpoints (46 total)
| Module | Endpoints | Auth | Key Operations |
|--------|-----------|------|----------------|
| Auth | 3 | Login: none, others: JWT | login, logout, me (returns `department` since Phase 6) |
| Dashboard | 3 | JWT | stats, expiring, status-distribution |
| Rooms | 5 | JWT | CRUD + list |
| Equipment | 6 | JWT | CRUD + list + batch-delete |
| Inspections | 4 | JWT | CRUD (list, create, update, delete) |
| Maintenance | 5 | JWT | CRUD + complete (list, create, update, complete, delete) |
| Admin | 3 | JWT | floor-issues, inspection-results, warranty-alerts |
| Users | 5 | JWT (admin only) | CRUD + role management |
| Manager | 4 | JWT (manager/admin) | team list, add member, update member, remove member |
| Notifications | 1 | JWT | aggregated live feed (expired/warning/maintenance/inspection) |
| Settings | 2 | JWT | read + write general settings (in-memory store) |
| **LINE Notifications** | **4** | **JWT** | **list dept tokens, upsert token+chatId, test send, delete** |
| Public | 1 | None | room scan for QR code (mobile) |

---

## Frontend Stack

| Component | Package | Purpose |
|-----------|---------|---------|
| Build | **Vite.js 8** + TanStack Router plugin | Dev server + file-based route generation |
| UI | **shadcn/ui** (Radix UI + Tailwind CSS 4) | 55+ components, 12 block components |
| Routing | **@tanstack/react-router** v1 | File-based routing with `_layout` group |
| Data Fetching | **@tanstack/react-query** v5 | Caching, loading/error states, invalidation |
| Tables | **@tanstack/react-table** v8 | Equipment page (server-side data) |
| Forms | **@tanstack/react-form** + Zod adapter | Login, room registration |
| API Client | **Hono RPC** (`hono/client`) | End-to-end type safety from backend routes |
| Query Keys | Centralized **key factory** | 9 domains, prevents cache collisions |
| Charts | **Recharts** | Dashboard donut + admin bar/pie |
| QR Codes | **qrcode.react** | QRCodeSVG + canvas PNG download |
| Notifications | **Sonner** | Toast messages |

### Pages (11 routes)
| Route | Page | Access | Features |
|-------|------|--------|---------|
| `/` | Dashboard | All | 5 KPI cards, Recharts donut, expiring equipment table |
| `/admin` | Maintenance Schedule | All | Full CRUD inspections + maintenance — dialogs, DropdownMenu, AlertDialog |
| `/equipment` | Equipment Checklist | All | TanStack Table, CRUD dialogs, batch delete, installDate + notes |
| `/rooms` | Room Grid | All | Status color dots, search + floor filter |
| `/rooms/:roomId` | Room Detail | All | Equipment list, Add Equipment dialog, QR Code dialog + PNG download |
| `/rooms/register` | QR Print | All | TanStack Form, dynamic equipment array, QR generate |
| `/login` | Login | Public | TanStack Form + Zod, JWT auth, inline error banner |
| `/users` | User Management | Admin + Manager | **Admin**: TanStack Table full CRUD all roles · **Manager**: "My Team" dept-scoped view (Phase 6) |
| `/mobile-scan` | Mobile QR Scan | Public | Empty state, error state, room detail + equipment list |
| `/notifications` | Notifications | All | Live backend feed — expired/warning/maintenance/inspection alerts, 60s auto-refresh |
| `/settings` | Settings | All (admin sections gated) | API-persisted — property, alert thresholds, appearance, security + **LINE Notifications per dept (Phase 6)** |

---

## Richmond Design System

| Token | Value | Usage |
|-------|-------|-------|
| Primary navy | `#162839` | Sidebar, buttons, card borders, headings |
| Amber gold | `#fed488` | Logo badge, admin badge highlight |
| Background | `#f8f9fa` | App background |
| Sidebar | `#f1f5f9` | Slate-100 sidebar |
| Radius | `0.375rem` | All card/input borders |

**Status color pattern (all pages):**
- Active → `bg-green-50 text-green-700 border-green-200`
- Warning → `bg-amber-50 text-amber-700 border-amber-200`
- Expired → `bg-red-50 text-red-700 border-red-200`

**Role badge colors (user management):**
- Admin → `bg-[#162839] text-white` (navy)
- Manager → `bg-blue-50 text-blue-700 border-blue-200`
- Staff → `bg-slate-100 text-slate-600 border-slate-200`

**Typography:** Manrope extrabold headings (`color: #162839`), Inter body.

---

## Shared Types (sharedType.ts)

**Zod schemas defined once, used for both backend validation and frontend form validation.**

```
backend/src/shared/types.ts — SOURCE OF TRUTH
  ├── 7 enum schemas (roomType, equipmentCategory, inspectionResult, ...)
  │   └── userRoleEnum: z.enum(['admin', 'manager', 'staff'])  ← includes manager
  ├── 6 create schemas (createRoom, createEquipment, createInspection, ...)
  ├── 4 update schemas (updateRoom, updateEquipment, updateInspection★, updateMaintenance★)
  ├── 5 query schemas (pagination, equipmentQuery, roomQuery, ...)
  ├── 1 batch schema (batchDelete)
  └── 18+ inferred TypeScript types

frontend/src/shared/types.ts — MIRROR COPY
  └── Same schemas + types for frontend form validation and type safety
      userRoleEnum matches backend — 'admin' | 'manager' | 'staff'

★ = added in gap analysis phase
```

---

## What Changed from the Original

| Aspect | Before (Figma export) | After (full-stack) |
|--------|----------------------|-------------------|
| Data | `mockData.ts` — static client-side | PostgreSQL with Drizzle ORM |
| Status logic | Client JS: `daysRemaining < 0` | Server SQL: `CASE WHEN warranty_expiry < CURRENT_DATE` |
| Layout | Top navigation bar | Sidebar (shadcn/ui SidebarProvider + collapsible) |
| Routing | react-router v7 | @tanstack/react-router file-based |
| Forms | `useState` per field | @tanstack/react-form + Zod (login, registration) |
| Tables | Manual sort/filter/paginate | @tanstack/react-table with server-side data |
| State | None (static imports) | @tanstack/react-query (caching, loading, errors) |
| Auth | Fake (navigate to `/`) | JWT-based (jose + bcryptjs) with protected routes; 401 guard skips redirect on login endpoint |
| RBAC | None | Admin-only CRUD + Manager team management (department-scoped) — role check in UI + server |
| QR Flow | None | QR → `/mobile-scan?roomId=X` → public API (no auth) |
| Notifications | None | Live aggregated feed from 4 DB sources, 60s refresh |
| Settings | None | API-persisted settings (in-memory store on backend) |
| Inspections | List-only | Full CRUD — create, edit, delete |
| Maintenance | List + complete | Full CRUD — create, edit, delete, complete |
| Runtime | Node.js + pnpm | Bun |

---

## Gap Analysis Summary (Phase 3)

After the initial full-stack conversion, a gap analysis identified missing functionality in two phases. All were resolved.

**Phase 3 — CRUD & Page Completeness**

| Area | Gap | Resolution |
|------|-----|------------|
| Inspections API | No update or delete | `PUT /api/inspections/:id`, `DELETE /api/inspections/:id` |
| Maintenance API | No update or delete | `PUT /api/maintenance/:id`, `DELETE /api/maintenance/:id` |
| Notifications API | No endpoint | `GET /api/notifications` — aggregates expired/warning/maintenance/inspection |
| Settings API | No endpoint | `GET /api/settings`, `PUT /api/settings` — in-memory store |
| Admin page | Read-only inspections + maintenance | Full CRUD dialogs (Create/Edit/Delete) + DropdownMenu row actions |
| Equipment form | Missing `installDate`, `notes` | Both fields added to create/edit dialogs |
| Mobile scan | No empty/error states | "No Room Selected" and "Room Not Found" states added |
| Room detail | No way to add equipment or download QR | "Add Equipment" dialog + "QR Code" dialog + PNG download |
| Notifications page | Pulled from dashboard stats (stale) | Wired to live `useNotifications()` backend feed |
| Settings page | Local state only (no persistence) | Wired to `useSettings()` + `useUpdateSettings()` via API |

**Phase 4 — Manager Role & Auth**

| Area | Gap | Resolution |
|------|-----|------------|
| Manager role | `userRoleEnum` only had `admin`/`staff` | Added `manager` to DB enum, schema, seed, and shared types |
| Team management | No department-scoped team API | `backend/src/routes/manager.ts` — 4 endpoints, dept-scoped |
| Team management page | No `/manager` route | `frontend/src/routes/_layout/manager.tsx` — full CRUD UI |
| Sidebar | No nav item for manager page | Conditional "Management" group (admin + manager roles only) |
| Auth 401 loop | Wrong password triggered redirect loop | `api.ts` guard: skip redirect when URL contains `/auth/login` |
| Seed data | Only 1 admin user seeded | 7 users — 1 admin, 2 managers (with departments), 4 staff |

**Phase 5 — Build System Fixes**

`bun run build` (`tsc -b && vite build`) passes with **0 TypeScript errors**, 2696 modules bundled.

| Area | Problem | Resolution |
|------|---------|------------|
| Backend exports | `updateInspectionSchema` / `updateMaintenanceSchema` missing from `backend/src/shared/types.ts` — routes imported them but they were never defined | Added both as `.partial()` of their create schemas |
| Backend unused imports | `jwtVerify`, `like`, `createRoomSchema`, `ilike`, `lt/lte/gt`, `today` flagged as unused in 5 route files | Removed each unused import/variable |
| Frontend tsconfig | `process` not resolvable when tsc checks backend files via `@backend/*` path alias | Added `"node"` to `tsconfig.app.json` types array |
| TanStack Form v1 | `validatorAdapter: zodValidator()` no longer exists in `FormOptions` (v0 adapter API) | Removed `validatorAdapter` from login.tsx and rooms.register.tsx — Zod v4 satisfies `StandardSchemaV1` natively |
| Zod schema type mismatch | `z.string().default('')` gives input type `string \| undefined`, incompatible with form value `string` | Changed `equipmentEntrySchema.notes` to `z.string()` |
| Hono RPC type depth | 12 chained `.route()` calls create a `UnionToIntersection<Client<ApiRoutes>>` type exceeding TypeScript's instantiation depth → `client: unknown` → cascade implicit-any errors in 6 route files | Cast `client as any` in `api.ts`; added explicit `: any` annotations on affected map-callback params |

**Phase 7 — Property Wing Structure (2026-04-14)**

Grand Richmond Hotel has three wings with fixed floor ranges:

| Wing | Floors | Description |
|------|--------|-------------|
| East Wing | 9–16 | 8 floors |
| West Wing | 2–8 | 7 floors |
| North Wing | 9–35 | 27 floors |

| Area | Gap | Resolution |
|------|-----|------------|
| Building field type | `building` was stored as integer (1–10) — no semantic meaning | Changed DB column to `varchar(50)`, migrated all rows to `'East Wing'` |
| Schema & types | `createRoomSchema.building` was `z.number()` | Changed to `buildingEnum = z.enum(['East Wing','West Wing','North Wing'])` in both shared type files |
| Register form | Building select showed "Building 1–10" numbers; floor select was unconstrained 1–10 | Wing select shows named wings with floor range labels; floor select dynamically scoped to selected wing via `form.Subscribe`; wing change auto-resets floor |
| Room list filter | Building filter showed numeric options; floor filter unconstrained | Wing filter dropdown with floor range labels; floor filter scoped to selected wing; room card shows `"{Wing} · Floor {n}"` |
| Query schema | `roomQuerySchema.building` was `z.coerce.number()` | Updated to `buildingEnum.optional()` in both backend and frontend types |

**Phase 6 — User Management Unification + LINE Notifications (2026-04-14)**

| Area | Gap | Resolution |
|------|-----|------------|
| Team Management page | Separate `/manager` route duplicated team management functionality | Deleted `manager.tsx`; unified into `/users` with role-adaptive views (`AdminUsersView` / `ManagerTeamView`) |
| User Management RBAC | `/users` was admin-only; managers had no UI access to their team | Added `ManagerTeamView` sub-component — dept-scoped via `GET /api/manager/team` |
| Sidebar navigation | Two nav items (Team Management + User Management) for overlapping features | Replaced with single "User Management" item visible to admin + manager |
| `/api/auth/me` missing `department` | Manager's dept was unavailable on frontend, blocking LINE settings scoping | Added `department` to SELECT in `auth.ts` `/me` endpoint |
| LINE Notifications | No per-department LINE messaging configuration anywhere in the app | 4 new backend endpoints (`GET/PUT /api/settings/line`, `POST /api/settings/line/test`, `DELETE /api/settings/line/:department`) + full settings UI |
| LINE Notify deprecated | LINE Notify service shut down 2025-03 | Switched to LINE Messaging API push (`api.line.me/v2/bot/message/push`) with Channel Access Token + Group chatId; LINE Notify kept as fallback for token-only configs |
| Settings page LINE section | No guidance for non-technical managers | Added 6-step Thai-language instructions accordion (links to `manager.line.biz` + `developers.line.biz/console`) |
| Manager LINE access | Managers could not configure their own dept | Manager role sees single-dept form; admin sees full table of all depts |

---

## Quick Start

### Prerequisites
1. **Bun** installed: `curl -fsSL https://bun.sh/install | bash`
2. **PostgreSQL** running (locally or Docker)

### Run

```bash
# Terminal 1 — Backend API (port 3000)
cd backend
cp .env.example .env           # Edit DATABASE_URL + JWT_SECRET
bun install
bun db:push                    # Create tables + enums
bun db:seed                    # Seed 7 users (admin@hotelguard.com / admin123, manager.tech@richmond.com / manager123, ...)
bun dev                        # http://localhost:3000

# Terminal 2 — Frontend (port 5173)
cd frontend
bun install
bun dev                        # http://localhost:5173 (proxies /api → :3000)
```

### Verify
1. `curl http://localhost:3000/api/health` → `{"status":"ok",...}`
2. Open http://localhost:5173/login
3. Login with `admin@hotelguard.com` / `admin123`
4. Dashboard loads with real data from PostgreSQL

---

## TypeScript Check

Production build passes with zero errors:
```bash
cd frontend && bun run build   # tsc -b && vite build — 0 errors, 2696 modules
```

> **`tsc -b` vs `tsc --noEmit` (root):** The root `tsconfig.json` has `files: []`, so
> `tsc --noEmit` checks nothing. Real type safety comes from `bun run build` which runs
> `tsc -b tsconfig.app.json` — stricter, checks all source files.

Key fixes applied across all phases:

**Phase 1–3:**
- `backend/src/db/seed.ts` — `randomItem<T>(arr: readonly T[])` for `as const` arrays
- `backend/src/routes/auth.ts` — `Hono<{ Variables: { userId: string; userRole: string } }>` for typed `c.get()`
- `frontend/src/shared/types.ts` — `userRoleEnum` updated to `['admin','manager','staff']`

**Phase 4:**
- `frontend/src/routes/_layout/manager.tsx` — removed redundant `beforeLoad`
- `frontend/src/routes/_layout/manager.tsx` — `max-w-[80px]` → `max-w-20`

**Phase 6:**
- `frontend/src/routes/_layout/manager.tsx` — deleted entirely (unified into users.tsx)
- `frontend/src/routes/_layout/users.tsx` — full rewrite: `AdminUsersView` + `ManagerTeamView` + `UsersPage` router
- `frontend/src/components/app-sidebar.tsx` — removed `managerNavItems`/`adminNavItems`; single `managementNavItems` for admin + manager
- `backend/src/routes/auth.ts` — added `department` to `/api/auth/me` SELECT
- `backend/src/routes/settings.ts` — added `lineStore` + 4 LINE endpoints; `POST /line/test` registered before `DELETE /line/:department` to prevent wildcard conflict
- `frontend/src/routes/_layout/settings.tsx` — LINE section with `authFetch` helper, `useLineSettings`/`useUpsertLine`/`useDeleteLine`/`useTestLine` hooks, 6-step Thai instructions accordion

**Phase 5 (build system):**
- `backend/src/shared/types.ts` — added `updateInspectionSchema`, `updateMaintenanceSchema`
- 5 backend route files — removed unused imports/variables
- `frontend/tsconfig.app.json` — added `"node"` to types for `process` resolution
- `frontend/src/shared/types.ts` — `equipmentEntrySchema.notes`: `.default('')` → `z.string()`
- `login.tsx`, `rooms.register.tsx` — removed `validatorAdapter: zodValidator()` (TanStack Form v1 native Zod)
- `frontend/src/lib/api.ts` — `client as any` workaround for Hono 12-route `UnionToIntersection` depth limit
- 6 route files — explicit `: any` on map-callback params (cascade from api.ts)
