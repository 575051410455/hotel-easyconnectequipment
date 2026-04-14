# Research: Asset Ledger — Grand Richmond Hotel Equipment System

> **Design System:** Richmond Hotel Equipment System (Google Stitch, ID: `8150278289610378105`)
> **Brand:** Asset Ledger / Grand Richmond Hotel
> Last updated: 2026-04-14

---

## 1. Original Codebase Analysis

### 1.1 Project Origin

- **Name:** Richmond Hotel Equipment System (converted from HotelGuard Dashboard)
- **Origin:** Google Stitch Richmond design → React/Vite frontend conversion
- **Brand:** "Asset Ledger" product name, "Grand Richmond Hotel" property name
- **Language:** English UI labels throughout
- **Domain:** Hotel equipment lifecycle management — warranty tracking, inspections, QR codes, maintenance scheduling, team management

### 1.2 Original Technology Stack (before conversion)

| Layer | Technology | Version | Status |
|-------|-----------|---------|--------|
| Runtime | Node.js (pnpm) | — | **Replaced** by Bun |
| Framework | React | 18.3.1 | Kept |
| Build Tool | Vite | 6.3.5 | Kept |
| Routing | react-router | 7.13.0 | **Replaced** by @tanstack/react-router |
| CSS | Tailwind CSS | 4.1.12 | Kept |
| UI Library | shadcn/ui (Radix UI) | Various | Kept |
| Charts | Recharts | 2.15.2 | Kept |
| Forms | react-hook-form | 7.55.0 | **Replaced** by @tanstack/react-form |
| QR Codes | qrcode.react | 4.2.0 | Kept |
| Notifications | Sonner | 2.0.3 | Kept |
| Unused | @mui/material, @emotion/*, motion, react-dnd, react-slick, etc. | Various | **Removed** (17 packages) |

### 1.3 Original Data Model (from `src/app/data/mockData.ts`)

**Core types defined inline:**

```typescript
type EquipmentStatus = 'active' | 'warning' | 'expired';
type RoomType = 'Standard' | 'Deluxe' | 'Suite';

interface Equipment {
  id: string;              // "EQ001" format
  roomNumber: string;      // "101", "205"
  floor: number;           // 1-5
  roomType: RoomType;
  equipmentType: string;   // Thai names
  brand: string;           // Samsung, LG, Panasonic, etc.
  model: string;           // "Samsung-4521"
  serialNumber: string;    // "SNXXXXXXXX"
  installDate: string;     // "YYYY-MM-DD"
  expiryDate: string;      // "YYYY-MM-DD"
  status: EquipmentStatus; // Computed from daysRemaining
  daysRemaining: number;   // Computed from expiryDate vs today
}
```

### 1.4 Original Pages & Features (7 routes)

| Page | Route | Key Features |
|------|-------|-------------|
| **Dashboard** | `/` | 5 KPI cards, Recharts donut chart, expiring equipment table |
| **Admin** | `/admin` | Inspections, maintenance, warranty tabs |
| **Equipment** | `/equipment` | Data table with search, floor/status filters, pagination |
| **Rooms** | `/rooms` | Card grid, search + floor filter |
| **Room Detail** | `/rooms/:roomId` | Equipment list, status badges |
| **Room Registration** | `/register-room` | Room form + dynamic equipment list + QR code |
| **Login** | `/login` | Email/password, admin quick-login |
| **Mobile Scan** | `/mobile-scan` | Mobile QR scan result |

---

## 2. New Technology Stack (Implemented)

### 2.1 Backend — `backend/` (~25 files)

| Component | Technology | File(s) |
|-----------|-----------|---------|
| Runtime | **Bun** | `package.json` |
| HTTP Framework | **Hono** | `src/index.ts` |
| Validation | **@hono/zod-validator** + **Zod** | All `src/routes/*.ts` |
| ORM | **Drizzle ORM** | `src/db/schema.ts`, `src/db/index.ts` |
| Database | **PostgreSQL** | `drizzle.config.ts`, `.env.example` |
| Auth | **jose** (JWT) + **bcryptjs** (password hashing) | `src/middleware/auth.ts`, `src/routes/auth.ts` |
| Shared Types | Zod schemas (source of truth) | `src/shared/types.ts` |
| Seed Data | Mock data migration script | `src/db/seed.ts` |

### 2.2 Frontend — `frontend/` (~105 files)

| Component | Technology | File(s) |
|-----------|-----------|---------|
| Runtime | **Bun** | `package.json` |
| Build Tool | **Vite.js** + TanStack Router plugin | `vite.config.ts` |
| UI | **shadcn/ui** (Radix UI + Tailwind CSS 4) | `src/components/ui/` (55+ components) |
| Routing | **@tanstack/react-router** v1 | `src/routes/` (13 route files) |
| Data Fetching | **@tanstack/react-query** v5 | `src/hooks/use*.ts` (8+ hook files) |
| Tables | **@tanstack/react-table** v8 | Equipment, Users, Manager pages |
| Forms | **@tanstack/react-form** + Zod adapter | Login, room registration |
| API Client | **Hono RPC** (`hono/client`) | `src/lib/api.ts` |

---

## 3. Database Schema (5 tables, PostgreSQL)

### 3.1 Entity Relationship

```
users (auth + team management)
  |
rooms ──< equipment ──< inspections
              |
              └──< maintenance_schedules
```

### 3.2 Table Definitions (from `backend/src/db/schema.ts`)

| Table | Columns | Key Features |
|-------|---------|-------------|
| **rooms** | id, room_number (UNIQUE), building (varchar: East Wing/West Wing/North Wing), floor, room_type (enum), created_at, updated_at | ON DELETE CASCADE to equipment |
| **equipment** | id, code (UNIQUE "EQ001"), room_id (FK), equipment_type, brand, model, serial_number (UNIQUE), category (enum), install_date, warranty_expiry, notes, created_at, updated_at | Status computed via SQL, not stored |
| **inspections** | id, equipment_id (FK), inspector_name, department, result (enum), notes, inspected_at, created_at | CASCADE delete from equipment |
| **maintenance_schedules** | id, equipment_id (FK), schedule_type (enum), priority (enum), due_date, completed_at (nullable), created_at | completed_at marks done |
| **users** | id, email (UNIQUE), password_hash, name, role (enum), **department** (varchar 100), **phone** (varchar 20), created_at | bcrypt hashed passwords; department + phone added for manager workflow |

### 3.3 PostgreSQL Enums (6 enums)

- `room_type`: Standard, Deluxe, Suite
- `equipment_category`: appliances, hvac, electrical, security, network-it
- `inspection_result`: pass, minor, major
- `maintenance_type`: weekly, monthly, quarterly
- `priority`: high, medium, low
- `user_role`: **admin, manager, staff** ← `manager` added to support department-scoped team management

### 3.4 Seed Data (7 users across 2 departments)

| Email | Password | Role | Department |
|-------|----------|------|------------|
| `admin@hotelguard.com` | `admin123` | admin | — |
| `manager.tech@richmond.com` | `manager123` | manager | Technical Department |
| `manager.house@richmond.com` | `manager123` | manager | Housekeeping Department |
| `staff1.tech@richmond.com` | `staff123` | staff | Technical Department |
| `staff2.tech@richmond.com` | `staff123` | staff | Technical Department |
| `staff1.house@richmond.com` | `staff123` | staff | Housekeeping Department |
| `staff2.house@richmond.com` | `staff123` | staff | Housekeeping Department |

---

## 4. API Endpoints (35 endpoints across 11 route modules)

### Authentication (`backend/src/routes/auth.ts`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/login` | No | Validate email/password, return JWT + user |
| POST | `/api/auth/logout` | No | Clear session |
| GET | `/api/auth/me` | JWT | Return authenticated user profile |

### Dashboard (`backend/src/routes/dashboard.ts`)

| Method | Path | Returns |
|--------|------|---------|
| GET | `/api/dashboard/stats` | `{ totalRooms, totalEquipment, active, warning, expired }` |
| GET | `/api/dashboard/expiring` | Top 10 equipment sorted by warranty_expiry |
| GET | `/api/dashboard/status-distribution` | `[{ name, value, color }]` for pie chart |

### Rooms (`backend/src/routes/rooms.ts`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/rooms` | List with search, floor filter, pagination + status counts |
| GET | `/api/rooms/:id` | Room detail with all equipment (status computed) |
| POST | `/api/rooms` | Create room + equipment in one transaction |
| PUT | `/api/rooms/:id` | Update room info |
| DELETE | `/api/rooms/:id` | Delete room (cascades to equipment) |

### Equipment (`backend/src/routes/equipment.ts`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/equipment` | List with search, floor, status, sort, order, pagination |
| GET | `/api/equipment/:id` | Single equipment with computed status |
| POST | `/api/equipment` | Create with auto-generated code |
| PUT | `/api/equipment/:id` | Update equipment fields |
| DELETE | `/api/equipment/:id` | Delete single |
| POST | `/api/equipment/batch-delete` | Batch delete by IDs |

### Inspections (`backend/src/routes/inspections.ts`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/inspections` | List with search, inspector, result, department filters |
| POST | `/api/inspections` | Create inspection record |
| PUT | `/api/inspections/:id` | Update inspection (result, notes, inspector, inspectedAt) |
| DELETE | `/api/inspections/:id` | Delete inspection record |

### Maintenance (`backend/src/routes/maintenance.ts`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/maintenance` | List upcoming (uncompleted) |
| POST | `/api/maintenance` | Create schedule |
| PUT | `/api/maintenance/:id` | Full update (scheduleType, priority, dueDate) |
| PUT | `/api/maintenance/:id/complete` | Mark completed (sets completedAt) |
| DELETE | `/api/maintenance/:id` | Delete maintenance schedule |

### Users (`backend/src/routes/users.ts`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/users` | List users with search, role filter, department filter, pagination + roleCounts |
| GET | `/api/users/:id` | Single user detail |
| POST | `/api/users` | Create user (email, password, name, role, department, phone) |
| PUT | `/api/users/:id` | Update user fields (incl. password reset, role, department, phone) |
| DELETE | `/api/users/:id` | Delete user |

### Manager Team (`backend/src/routes/manager.ts`) — NEW

Manager and admin roles only. Managers are department-scoped; admins can view all or filter by department.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/manager/team` | Manager: own dept; Admin: all or `?department=X`; returns `{ me, data, roleCounts, departments }` |
| POST | `/api/manager/team` | Add user to manager's department; role: manager or staff only |
| PUT | `/api/manager/team/:id` | Edit member (name, role, phone, password); validates same dept |
| DELETE | `/api/manager/team/:id` | Remove member; validates same dept, cannot delete admin or self |

**Business rules enforced server-side:**
- `GET/POST/PUT/DELETE` — returns 403 if caller role is `staff`
- `POST` — cannot create `admin` role
- `PUT` — cannot modify `admin` accounts
- `DELETE` — cannot delete admin accounts or own account
- Manager scope — target user must be in the same department as the calling manager

### Notifications (`backend/src/routes/notifications.ts`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/notifications` | Aggregated alerts from 4 live DB sources (expired, warning, maintenance, inspection) |

### Settings (`backend/src/routes/settings.ts`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/settings` | Return all settings (in-memory store) |
| PUT | `/api/settings` | Update settings fields (partial update) |

### Public (No Auth) (`backend/src/routes/public.ts`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/public/rooms/:id` | Room + equipment for QR code scan (no auth required) |

---

## 5. Role-Based Access Control

Three roles exist with distinct capabilities:

| Capability | admin | manager | staff |
|-----------|-------|---------|-------|
| View all pages | ✅ | ✅ | ✅ |
| Equipment CRUD | ✅ | ❌ | ❌ |
| User Management (`/users`) | ✅ | ❌ | ❌ |
| Team Management (`/manager`) | ✅ (all depts) | ✅ (own dept only) | ❌ (access denied page) |
| Create/promote admin | ✅ | ❌ | ❌ |
| Admin settings sections | ✅ | ❌ | ❌ |
| Inspection/Maintenance CRUD | ✅ | ❌ | ❌ |
| Team Management nav visible | ✅ | ✅ | ❌ (hidden in sidebar) |
| User Management nav visible | ✅ | ❌ | ❌ |

---

## 6. Authentication Flow

### JWT Architecture

- **Token storage**: `localStorage` key `token`
- **Algorithm**: HS256 (`jose` `SignJWT`)
- **Expiry**: 24 hours
- **Payload**: `{ sub: userId, role: userRole }`
- **Auth header**: `Authorization: Bearer <token>`

### Auth Guards (Frontend)

`_layout.tsx` `beforeLoad` guards all protected routes:

```typescript
beforeLoad: ({ location }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    throw redirect({ to: '/login', search: { redirect: location.href } });
  }
},
```

`login.tsx` `beforeLoad` skips login if already authenticated:

```typescript
beforeLoad: () => {
  if (localStorage.getItem('token')) throw redirect({ to: '/' });
},
```

### 401 Redirect Logic (`frontend/src/lib/api.ts`)

The custom fetch wrapper in the Hono RPC client handles 401 responses:

```typescript
if (res.status === 401) {
  const url = /* extract URL from input */;
  const isLoginEndpoint = url.includes('/auth/login');
  if (!isLoginEndpoint) {
    // Expired/invalid token — clear and redirect
    localStorage.removeItem('token');
    window.location.href = '/login';
  }
  // For /auth/login 401 (wrong password): let the error bubble up to UI
}
```

**Key fix**: The login endpoint returning 401 (wrong password) is excluded from the redirect guard — otherwise the error banner would never render.

### Login Error Handling (`useAuth.ts`)

```typescript
mutationFn: async ({ redirectTo: _redirectTo, ...data }) => {
  const res = await api.auth.login.$post({ json: data });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: 'Invalid email or password' }));
    throw new Error((body as { error?: string }).error ?? 'Invalid email or password');
  }
  return res.json();
},
```

The backend error message is extracted from the JSON body and shown in an inline red banner on the login page.

---

## 7. Notifications Aggregation Logic

`GET /api/notifications` pulls from 4 live DB sources:

1. **Expired equipment** — `warranty_expiry < CURRENT_DATE`, limit 20 → type `expired`
2. **Warning equipment** — warranty within 30 days, limit 10 → type `warning`
3. **Overdue maintenance** — `completed_at IS NULL AND due_date < CURRENT_DATE`, limit 10 → type `maintenance`
4. **Major inspections** — `result = 'major'`, last 7 days, limit 5 → type `inspection`

Returns `{ data: AppNotification[], total: number, unread: number }`.
Frontend auto-refetches every 60 seconds via `refetchInterval: 60_000`.

---

## 8. Shared Types Architecture

### Single Source of Truth: `backend/src/shared/types.ts`

```
backend/src/shared/types.ts          frontend/src/shared/types.ts
         │                                      │
         │ Used by:                              │ Used by:
         ├─ @hono/zod-validator                  ├─ @tanstack/react-form (zodValidator)
         ├─ Route handlers                       ├─ React Query hooks (type params)
         └─ z.infer<> for TS types               └─ z.infer<> for TS types
```

**Key schemas:**
- Enums: roomType, equipmentStatus, equipmentCategory, inspectionResult, maintenanceType, priority, **userRoleEnum** (`admin | manager | staff`)
- Create: createRoom, createEquipment, createRoomWithEquipment, createInspection, createMaintenance, login
- Update: updateInspection, updateMaintenance
- Query: equipmentQuery, roomQuery, inspectionQuery

---

## 9. Richmond Design System

Design source: Google Stitch project `stitch_richmond_hotel_equipment_system` (ID: `8150278289610378105`)

### Color Palette

| Token | Value | Usage |
|-------|-------|-------|
| Primary | `#162839` | Deep navy — sidebar, buttons, headings |
| Secondary (amber) | `#775a19` | Amber gold accent |
| Secondary-container | `#fed488` | Light gold — logo badge, highlights |
| Tertiary-container | `#293e53` | Mid-navy — sidebar gradient end |
| Background | `#f8f9fa` | App background |
| Foreground | `#1c2432` | Body text |
| Border | `#e2e8f0` | Card/input borders |
| Radius | `0.375rem` | Default border radius |

### Status Colors (consistent across all pages)

| Status | Text | Background | Border |
|--------|------|-----------|--------|
| Active | `text-green-700` | `bg-green-50` | `border-green-200` |
| Warning | `text-amber-700` | `bg-amber-50` | `border-amber-200` |
| Expired | `text-red-700` | `bg-red-50` | `border-red-200` |

### Role Badge Colors

| Role | Badge classes |
|------|--------------|
| admin | `bg-[#162839] text-white border-[#162839]` |
| manager | `bg-blue-50 text-blue-700 border-blue-200` |
| staff | `bg-slate-100 text-slate-600 border-slate-200` |

### Navigation (8 items, role-conditional)

**Visible to all authenticated users:**
1. Dashboard (`/`)
2. Room List (`/rooms`)
3. Equipment Checklist (`/equipment`)
4. QR Print (`/rooms/register`)
5. Notifications (`/notifications`)
6. Settings (`/settings`)

**Management section — visible to admin and manager only:**
7. User Management (`/users`) — unified admin + manager team view

### Typography

- Headings: Manrope (extrabold, `color: #162839`)
- Body: Inter (system-ui fallback)
- All page titles use inline `style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}`

---

## 10. Risk Assessment

| Risk | Impact | Mitigation | Status |
|------|--------|------------|--------|
| Thai text encoding in PostgreSQL | Medium | UTF-8 encoding by default | ✅ Verified |
| Status divergence (client vs server) | High | Single source: SQL `CASE WHEN` | ✅ Implemented |
| Large dataset performance | Medium | Server-side pagination + LIMIT/OFFSET | ✅ Implemented |
| Auth token stale on page load | Medium | 401 guard in api.ts clears token + redirects | ✅ Implemented |
| Login redirect loop (wrong password) | High | Login endpoint excluded from 401 redirect guard | ✅ Fixed |
| Manager scope bypass | High | Backend re-validates caller's dept from DB on every mutation | ✅ Implemented |
| Shared types sync | Medium | Frontend mirrors backend — future: monorepo workspace package | ✅ Manual copy |
| Settings persistence | Low | In-memory store resets on server restart | ⚠️ Acceptable |
| Port conflicts | Low | Backend defaults to PORT=3000 via `.env` | ✅ Resolved |
| Notifications freshness | Low | Auto-refetch every 60s via `refetchInterval` | ✅ Implemented |
| Wing/floor constraint mismatch | Medium | Floor select dynamically filtered by wing; backend accepts any int | ✅ Client-side only |

---

## Phase 7 — Property Wing Structure (To-Do List)

**Completed 2026-04-14**

Grand Richmond Hotel has three named wings with fixed floor ranges:

| Wing | Floors | Notes |
|------|--------|-------|
| East Wing | 9–16 | 8 floors |
| West Wing | 2–8 | 7 floors |
| North Wing | 9–35 | 27 floors |

### Tasks completed

- [x] Change `building` DB column from `integer` to `varchar(50)` — existing rows migrated to `'East Wing'`
- [x] Add `buildingEnum` Zod schema `z.enum(['East Wing', 'West Wing', 'North Wing'])` to both shared type files
- [x] Update `createRoomSchema.building` from `z.number()` to `buildingEnum`
- [x] Update `roomQuerySchema.building` from `z.coerce.number()` to `buildingEnum.optional()`
- [x] Export `Building` TypeScript type from both shared type files
- [x] Room registration form: wing select replaces number select; floor select dynamically filtered by wing using `form.Subscribe`; wing change auto-resets floor to first valid floor of that wing
- [x] Room list page: wing filter replaces numeric building filter; floor filter scoped to selected wing; room card displays `"{Wing} · Floor {n}"`; wing change resets floor filter

### Pending / future

- [ ] Seed data: update seeded rooms to reflect correct wing assignments
- [ ] Admin dashboard floor-issues chart: group by wing instead of bare floor number
- [ ] Equipment query: add wing filter (currently filters by floor only)
- [ ] Room detail page: show wing badge alongside floor number

---

## Phase 10 — Remove `/admin` Page (To-Do List)

**Completed 2026-04-14**

ลบหน้า `/admin` (Maintenance Schedule / "Operations overview & analytics") ออกทั้งหมด เพราะหน้านี้ไม่ทำงานและเป็น dead feature

### Files deleted

| File | Lines |
|------|-------|
| `frontend/src/routes/_layout/admin.tsx` | 821 |
| `backend/src/routes/admin.ts` | 78 |

### Edits applied

| File | Change |
|------|--------|
| `backend/src/app.ts` | Removed `import { adminRoutes }` + `.route('/admin', adminRoutes)` from chain |
| `frontend/src/components/app-sidebar.tsx` | Removed `Wrench`, `Plus`, `Button` imports · removed "Maintenance Schedule" nav item · removed "New Maintenance Task" footer button |
| `frontend/src/components/site-header.tsx` | Removed `/admin` breadcrumb entry |
| `frontend/src/lib/queryKeys.ts` | Removed `admin: { floorIssues, inspectionResults, warrantyAlerts }` block |
| `frontend/src/hooks/useInspections.ts` | Removed 3 `queryKeys.admin.inspectionResults` invalidations (create/update/delete) |
| `frontend/src/routeTree.gen.ts` | Auto-regenerated — `/admin` route removed |

### Endpoints removed (3)

- `GET /api/admin/floor-issues`
- `GET /api/admin/inspection-results`
- `GET /api/admin/warranty-alerts`

### Verification
- [x] `bun run build` → **0 TypeScript errors**, 0 unused-import warnings
- [x] Sidebar no longer shows "Maintenance Schedule" or "New Maintenance Task"
- [x] Navigating to `/admin` now returns 404 (route tree no longer includes it)
- [x] `/inspections` and `/maintenance` endpoints still work — other pages (`/notifications`) still list inspection/maintenance alerts

### API Endpoint count update

Endpoint count updated: **53 → 50** (removed 3 admin reports)

---

## Phase 9 — SMTP Email Notifications (To-Do List)

**Completed 2026-04-14**

Admin-only SMTP configuration with test-send capability added to the Settings page.

### Notification channels — complete list

| # | Channel | Trigger | Delivery | Status |
|---|---------|---------|----------|--------|
| 1 | **In-App — Expired Warranty** | `warranty_expiry < CURRENT_DATE` | HTTP poll 60 s | ✅ Full |
| 2 | **In-App — Warning (expiring soon)** | Within 30 days of expiry | HTTP poll 60 s | ✅ Full |
| 3 | **In-App — Overdue Maintenance** | `due_date < today AND completed_at IS NULL` | HTTP poll 60 s | ✅ Full |
| 4 | **In-App — Major Inspection** | `result = 'major'` in last 7 days | HTTP poll 60 s | ✅ Full |
| 5 | **LINE Messaging API** | Manual test / future auto-trigger | LINE push API | ✅ Config + Test · ⚠️ no auto-trigger |
| 6 | **Email (SMTP)** | Manual test / future auto-trigger | Nodemailer SMTP | ✅ Config + Test · ⚠️ no auto-trigger |

### AppNotification type
```typescript
interface AppNotification {
  id: string;                  // "expired-{id}", "warning-{id}", "maintenance-{id}", "inspection-{id}"
  type: 'expired' | 'warning' | 'maintenance' | 'inspection' | 'info';
  title: string;
  description: string;
  roomNumber?: string;
  equipmentType?: string;
  daysRemaining?: number;
  createdAt: string;
  read: boolean;               // computed; mark-as-read not yet persisted
}
```

### SMTP tasks completed

- [x] Install `nodemailer` + `@types/nodemailer` in backend
- [x] `SmtpConfig` in-memory store: host, port, secure, user, pass, fromName, fromEmail
- [x] `GET /api/settings/smtp` — return config (password returned as `••••`; never sends real value)
- [x] `PUT /api/settings/smtp` — save full config; `zValidator` with `smtpUpsertSchema`
- [x] `POST /api/settings/smtp/test` — send HTML+text test email via `nodemailer.createTransport`
- [x] Frontend `SmtpSettingsSection` component (admin only):
  - Status banner: green "configured" / amber "not configured yet"
  - Fields: Host, Port, Encryption toggle (STARTTLS/SSL), Username, Password (show/hide), From Name, From Email
  - "Save SMTP Settings" button — disabled until user makes a change (`dirty` flag)
  - "Send Test" field + button — visible only when `configured === true`
  - Gmail and Office 365 placeholder hints
- [x] SMTP card added to `SettingsPage` — admin only, below LINE Notifications

### Pending / future

- [ ] Auto-trigger: background job to push SMTP email + LINE when alerts fire (expired/overdue/major)
- [ ] Persist SMTP config in PostgreSQL (currently in-memory, lost on restart)
- [ ] CC / BCC recipients list per alert type
- [ ] Email templates per alert type (not just generic test template)

---

## Phase 8 — Header Branding (To-Do List)

**Completed 2026-04-14**

Grand Richmond Hotel branding applied to the top site header.

### Changes made

| File | Change |
|------|--------|
| `frontend/src/components/site-header.tsx` | Background image `Cloud-Server-Cover-BG.webp` via `backgroundImage` inline style |
| `frontend/src/components/site-header.tsx` | Semi-transparent overlay (`bg-slate-50/80 backdrop-blur-md`) for text readability |
| `frontend/src/components/site-header.tsx` | `justify-between` layout — breadcrumb left, `LogoGRM.svg` right |
| `frontend/public/` | `Cloud-Server-Cover-BG.webp` + `LogoGRM.svg` already present |

### Tasks completed

- [x] Header background: `Cloud-Server-Cover-BG.webp` (`backgroundSize: cover`, `backgroundPosition: center`)
- [x] Readability overlay: `absolute inset-0 bg-slate-50/80 backdrop-blur-md`
- [x] Layout: `justify-between` — left (trigger + separator + breadcrumb) / right (logo)
- [x] Logo: `<img src="/LogoGRM.svg" alt="Grand Richmond Hotel" className="h-8 w-auto object-contain" />`
- [x] Removed static `bg-slate-50/85` class from header (replaced by overlay + background image)

### Pending / future

- [ ] Mobile: verify header logo scales correctly on narrow screens
- [ ] Dark mode: overlay opacity may need adjustment if dark theme is added
