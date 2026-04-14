# Summary: Asset Ledger — Grand Richmond Hotel Equipment System

> **Status: Fully operational** — Last verified 2026-04-14 (Phase 9)
> **Build:** `bun run build` → 0 TypeScript errors · 2696 modules bundled

---

## 1. Project Overview

Converted a **frontend-only Figma prototype** (Google Stitch / Richmond Hotel Equipment System) into a
**full-stack production application** with a real PostgreSQL database, a typed REST API, role-based
access control, QR code generation, and a multi-channel alert system (in-app · LINE · SMTP email).

| Metric | Value |
|--------|-------|
| Backend files | ~26 |
| Frontend files | ~105 |
| API endpoints | 53 |
| Pages / routes | 11 |
| Database tables | 5 |
| PostgreSQL enums | 6 |
| Seeded data | 22 rooms · ~100 equipment · 7 users |
| Notification channels | 6 (in-app ×4 · LINE · SMTP email) |

---

## 2. Infrastructure & Architecture

```
Browser (http://localhost:5173)
        │
        │  Static assets (HTML/JS/CSS)
        ▼
┌───────────────────────────────────────────────────────┐
│  frontend/  — Bun + Vite :5173                        │
│                                                       │
│  @tanstack/react-router  ── 11 file-based routes      │
│  @tanstack/react-query   ── Server state · 60s poll   │
│  @tanstack/react-table   ── Equipment server-side tbl │
│  @tanstack/react-form    ── Zod-validated forms       │
│  shadcn/ui + Tailwind 4  ── 55+ UI components         │
│  Hono RPC client         ── End-to-end typed API      │
│  shared/types.ts         ── Zod schemas (mirror copy) │
│                                                       │
│  Public assets:                                       │
│    /LogoGRM.svg                ← header logo          │
│    /Cloud-Server-Cover-BG.webp ← header background   │
│    /favicon.svg                                       │
└──────────────────┬────────────────────────────────────┘
                   │
                   │  fetch /api/*  (Vite proxy → :3000)
                   │  Authorization: Bearer <JWT>
                   ▼
┌───────────────────────────────────────────────────────┐
│  backend/  — Bun + Hono :3000                         │
│                                                       │
│  authMiddleware (jose JWT verify)                     │
│  12 route modules — 53 endpoints                      │
│  @hono/zod-validator — request validation             │
│  bcryptjs — password hashing                          │
│  nodemailer — SMTP email dispatch                     │
│  shared/types.ts — Zod schemas (source of truth)      │
│                                                       │
│  In-memory stores (reset on restart):                 │
│    store{}      ← general settings                    │
│    lineStore    ← per-dept LINE token + chatId        │
│    smtpStore    ← SMTP host/port/auth/from            │
└──────────────────┬────────────────────────────────────┘
                   │
                   │  Drizzle ORM  (postgres driver)
                   ▼
┌───────────────────────────────────────────────────────┐
│  PostgreSQL  — skwc.fortiddns.com:5432/easy           │
│                                                       │
│  Tables:  users · rooms · equipment                   │
│           inspections · maintenance_schedules         │
│  Enums:   room_type · equipment_category              │
│           inspection_result · maintenance_type        │
│           priority · user_role                        │
└───────────────────────────────────────────────────────┘

External services:
  LINE Messaging API  api.line.me/v2/bot/message/push
  LINE Notify (fallback, deprecated)
  SMTP server  (configurable — Gmail / Office 365 / etc.)
  Google OAuth  accounts.google.com  →  JWT callback
```

---

## 3. Database Schema

### Tables

| Table | Key Columns | Notes |
|-------|-------------|-------|
| `users` | id, email (unique), password_hash, name, role (enum), department (varchar 100), phone (varchar 20) | bcrypt hashed; department scopes manager access |
| `rooms` | id, room_number (unique), building (varchar 50: East/West/North Wing), floor (int), room_type (enum) | CASCADE → equipment |
| `equipment` | id, code (unique "EQ001"), room_id (FK), equipment_type, brand, model, serial_number (unique), category (enum), install_date, warranty_expiry, notes | Status computed in SQL, not stored |
| `inspections` | id, equipment_id (FK), inspector_name, department, result (enum), notes, inspected_at | CASCADE delete from equipment |
| `maintenance_schedules` | id, equipment_id (FK), schedule_type (enum), priority (enum), due_date, completed_at (nullable) | completed_at = null means pending |

### Equipment Status (computed SQL, never stored)

```sql
CASE
  WHEN warranty_expiry < CURRENT_DATE            THEN 'expired'
  WHEN warranty_expiry <= CURRENT_DATE + 30 days THEN 'warning'
  ELSE                                                'active'
END
```

### Property Wing Structure

| Wing | Floors | Count |
|------|--------|-------|
| East Wing | 9–16 | 8 floors |
| West Wing | 2–8 | 7 floors |
| North Wing | 9–35 | 27 floors |

---

## 4. API Endpoints (53 total)

### Auth — `routes/auth.ts`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/login` | No | Validate email+password → JWT + user |
| POST | `/api/auth/logout` | No | Clear session |
| GET | `/api/auth/me` | JWT | Authenticated user profile incl. `department` |
| POST | `/api/auth/change-password` | JWT | Verify current pw, bcrypt new pw |
| GET | `/api/auth/google` | No | Redirect to Google OAuth consent |
| GET | `/api/auth/google/callback` | No | Exchange code → JWT → redirect to `/auth/callback?token=` |

### Dashboard — `routes/dashboard.ts`

| Method | Path | Returns |
|--------|------|---------|
| GET | `/api/dashboard/stats` | `{ totalRooms, totalEquipment, active, warning, expired }` |
| GET | `/api/dashboard/expiring` | Top 10 equipment sorted by warranty_expiry |
| GET | `/api/dashboard/status-distribution` | `[{ name, value, color }]` for donut chart |

### Rooms — `routes/rooms.ts`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/rooms` | List: search, wing, floor, pagination + status counts |
| GET | `/api/rooms/:id` | Room + all equipment (status computed) |
| POST | `/api/rooms` | Create room + equipment in one DB transaction |
| PUT | `/api/rooms/:id` | Update room info |
| DELETE | `/api/rooms/:id` | Delete room (cascades to equipment) |

### Equipment — `routes/equipment.ts`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/equipment` | List: search, floor, status, sort, pagination |
| GET | `/api/equipment/:id` | Single item with computed status |
| POST | `/api/equipment` | Create with auto-generated code "EQ001" |
| PUT | `/api/equipment/:id` | Update fields |
| DELETE | `/api/equipment/:id` | Delete single |
| POST | `/api/equipment/batch-delete` | Delete by ID array |

### Inspections — `routes/inspections.ts`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/inspections` | List: search, inspector, result, department filters |
| POST | `/api/inspections` | Create record |
| PUT | `/api/inspections/:id` | Update (result, notes, inspector, inspectedAt) |
| DELETE | `/api/inspections/:id` | Delete |

### Maintenance — `routes/maintenance.ts`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/maintenance` | List uncompleted schedules |
| POST | `/api/maintenance` | Create schedule |
| PUT | `/api/maintenance/:id` | Update (scheduleType, priority, dueDate) |
| PUT | `/api/maintenance/:id/complete` | Mark done (sets completedAt = now) |
| DELETE | `/api/maintenance/:id` | Delete |

### Admin Reports — `routes/admin.ts`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/floor-issues` | Issue count grouped by floor |
| GET | `/api/admin/inspection-results` | Pass/minor/major distribution |
| GET | `/api/admin/warranty-alerts` | Expiring within N days |

### Users — `routes/users.ts`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/users` | JWT (admin) | List with search, role, dept filter + roleCounts |
| GET | `/api/users/:id` | JWT (admin) | Single user detail |
| POST | `/api/users` | JWT (admin) | Create user (email, password, name, role, dept, phone) |
| PUT | `/api/users/:id` | JWT (admin) | Update (incl. password reset, role, dept, phone) |
| DELETE | `/api/users/:id` | JWT (admin) | Delete user |

### Manager Team — `routes/manager.ts`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/manager/team` | JWT (manager/admin) | Manager: own dept; Admin: all or `?department=X` |
| POST | `/api/manager/team` | JWT (manager/admin) | Add member to dept |
| PUT | `/api/manager/team/:id` | JWT (manager/admin) | Edit member (same dept validation) |
| DELETE | `/api/manager/team/:id` | JWT (manager/admin) | Remove member (cannot delete admin or self) |

### Notifications — `routes/notifications.ts`

| Method | Path | Returns |
|--------|------|---------|
| GET | `/api/notifications` | Aggregated alerts from 4 DB sources with `roomNumber`, `floor`, `building` |

### Settings — `routes/settings.ts`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/settings` | JWT | Return general settings (in-memory store) |
| PUT | `/api/settings` | JWT | Update settings fields |
| GET | `/api/settings/line` | JWT | List all dept LINE configs (incl. chatId) |
| PUT | `/api/settings/line` | JWT | Upsert dept LINE config |
| POST | `/api/settings/line/test` | JWT | Send test LINE message to dept group |
| DELETE | `/api/settings/line/:dept` | JWT | Remove dept LINE config |
| GET | `/api/settings/smtp` | JWT | SMTP config (password masked as `••••`) |
| PUT | `/api/settings/smtp` | JWT | Save SMTP config (blank pass = keep existing) |
| POST | `/api/settings/smtp/test` | JWT | Send test email with sample room/floor/wing data |
| POST | `/api/settings/dispatch-alerts` | JWT | Query live DB alerts → send to LINE + Email with full room/floor/wing detail |

### Public — `routes/public.ts`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/public/rooms/:id` | None | Room + equipment for QR scan (mobile, no auth) |

---

## 5. Authentication Flow

```
┌─────────┐     POST /api/auth/login          ┌──────────┐
│ Browser │ ─────────────────────────────────> │  Hono    │
│         │  { email, password }               │  /login  │
│         │ <──────────────── 200 JWT ──────── │          │
│         │                                    └──────────┘
│ Store   │  localStorage.setItem('token', jwt)
│ token   │
│         │     All subsequent requests:
│         │  Authorization: Bearer <jwt>
│         │ ─────────────────────────────────> authMiddleware
│         │                                    jose.jwtVerify()
│         │                                    c.set('userId', sub)
│         │                                    c.set('userRole', role)
└─────────┘

Google OAuth flow:
  1. GET /api/auth/google  →  redirect to accounts.google.com
  2. User consents  →  Google → GET /api/auth/google/callback?code=
  3. Backend: exchange code → access_token → fetch profile email
  4. Match email to users table  →  sign JWT  →  redirect to
     ${FRONTEND_URL}/auth/callback?token=<jwt>
  5. Frontend /auth/callback: stores token → navigate to /

401 guard (frontend api.ts):
  • Any 401 response → clear token → window.location = '/login'
  • EXCEPT /auth/login → wrong password must show error, not redirect
```

---

## 6. Role-Based Access Control

| Capability | admin | manager | staff |
|-----------|:-----:|:-------:|:-----:|
| View all pages | ✅ | ✅ | ✅ |
| Equipment CRUD | ✅ | ❌ | ❌ |
| User Management (`/users`) | ✅ full CRUD | ✅ own dept only | ❌ denied |
| Create / promote admin | ✅ | ❌ | ❌ |
| Inspections / Maintenance CRUD | ✅ | ❌ | ❌ |
| Settings — Property + Alerts | ✅ | ❌ | ❌ |
| Settings — SMTP Email | ✅ | ❌ | ❌ |
| Settings — LINE Notifications | ✅ all depts | ✅ own dept | read-only |
| User Management nav visible | ✅ | ✅ | ❌ |
| Change own password | ✅ | ✅ | ✅ |

---

## 7. Frontend Pages & Routes

| Route | Page | Access | Key Features |
|-------|------|--------|-------------|
| `/login` | Login | Public | TanStack Form + Zod · JWT · Google OAuth button · inline error banner |
| `/auth/callback` | OAuth Callback | Public | Reads `?token=` → localStorage → navigate `/` |
| `/mobile-scan` | Mobile QR Scan | Public | No-auth room detail; empty + error states |
| `/` | Dashboard | All | 5 KPI cards · Recharts donut · expiring equipment table |
| `/rooms` | Room Grid | All | Wing + floor filter · status color bars · search |
| `/rooms/register` | QR Print | All | TanStack Form · dynamic equipment array · QR code generate + PNG download |
| `/rooms/:roomId` | Room Detail | All | Equipment list · Add Equipment dialog · QR Code dialog + PNG download |
| `/equipment` | Equipment Checklist | All | TanStack Table · server-side · CRUD dialogs · batch delete |
| `/admin` | Maintenance Schedule | All | Full CRUD inspections + maintenance · DropdownMenu · AlertDialog |
| `/notifications` | Notifications | All | Live feed 4 types · 60s poll · room/floor/wing in description |
| `/users` | User Management | Admin + Manager | Admin: full CRUD all roles · Manager: dept-scoped team view |
| `/settings` | Settings | All (gated) | Property · Alerts · Appearance · Security (change pw) · LINE · SMTP |

---

## 8. Notification System

### 8.1 All Channels

| # | Channel | Trigger Source | Delivery | Status |
|---|---------|---------------|----------|--------|
| 1 | **In-App — Expired** | `warranty_expiry < CURRENT_DATE` | HTTP poll 60 s | ✅ Full |
| 2 | **In-App — Warning** | Expiry within 30 days | HTTP poll 60 s | ✅ Full |
| 3 | **In-App — Overdue Maintenance** | `due_date < today AND completed_at IS NULL` | HTTP poll 60 s | ✅ Full |
| 4 | **In-App — Major Inspection** | `result='major'` in last 7 days | HTTP poll 60 s | ✅ Full |
| 5 | **LINE Messaging API** | Manual test · `dispatch-alerts` | LINE push API | ✅ Config + Send |
| 6 | **Email (SMTP)** | Manual test · `dispatch-alerts` | Nodemailer | ✅ Config + Send |

### 8.2 Notification Data Structure

Every notification includes **room number, floor, and wing** (building):

```typescript
interface Notification {
  id:            string;    // "expired-42", "warning-7", "maintenance-3", "inspection-9"
  type:          'expired' | 'warning' | 'maintenance' | 'inspection' | 'info';
  title:         string;    // "Warranty Expired — Air Conditioner"
  description:   string;    // "Room 901 · East Wing Fl.9 · Samsung · 15 days overdue"
  roomNumber?:   string;    // "901"
  floor?:        number;    // 9
  building?:     string;    // "East Wing"
  equipmentType?: string;   // "Air Conditioner"
  daysRemaining?: number;   // negative = overdue
  createdAt:     string;    // ISO timestamp
  read:          boolean;
}
```

### 8.3 LINE Message Template (ส่งข้อมูลจริง)

```
🏨 Asset Ledger — Grand Richmond Hotel
📋 รายงานแจ้งเตือน (3 รายการ)
─────────────────────
1. 🔴 หมดประกัน
   📦 เครื่องปรับอากาศ
   🚪 ห้อง 901  |  ชั้น 9  |  East Wing
   ℹ️  หมดแล้ว 15 วัน

2. 🟡 ใกล้หมดประกัน
   📦 โทรทัศน์
   🚪 ห้อง 512  |  ชั้น 5  |  West Wing
   ℹ️  เหลือ 8 วัน

3. 🔧 ซ่อมบำรุงเกินกำหนด
   📦 ระบบสปริงเกลอร์
   🚪 ห้อง 1203  |  ชั้น 12  |  North Wing
   ℹ️  monthly · Priority: high · Due: 2026-04-10
─────────────────────
Asset Ledger System
```

LINE routing logic:
- `chatId` set → **LINE Messaging API** `POST api.line.me/v2/bot/message/push`
- `chatId` empty → **LINE Notify** fallback (deprecated, token-only)

### 8.4 Email Template (HTML table พร้อม ห้อง/ชั้น/ตึก)

```
Subject: ⚠️ แจ้งเตือน 3 รายการ — Asset Ledger · 14 เมษายน 2569

┌──────────────────────────────────────────────────────────────┐
│  🏨 Asset Ledger — รายงานแจ้งเตือน          [header #162839] │
│  Grand Richmond Hotel · 14 เมษายน 2569                       │
├──────────────────────────────────────────────────────────────┤
│  สถานะ      │ อุปกรณ์        │ ห้อง    │ ชั้น │ ตึก/Wing    │
├─────────────┼────────────────┼─────────┼──────┼─────────────┤
│ 🔴 หมดประกัน│ เครื่องปรับอากาศ│ ห้อง 901│  9   │ East Wing   │
│ 🟡 ใกล้หมด  │ โทรทัศน์        │ ห้อง 512│  5   │ West Wing   │
│ 🔧 ซ่อมบำรุง│ ระบบสปริงเกลอร์ │ห้อง 1203│ 12   │ North Wing  │
├──────────────────────────────────────────────────────────────┤
│  พบ 3 รายการที่ต้องดำเนินการ  │  Grand Richmond Hotel         │
└──────────────────────────────────────────────────────────────┘
```

### 8.5 dispatch-alerts Flow

```
POST /api/settings/dispatch-alerts { to?: email }
  │
  ├── fetchLiveAlerts()  ← queries all 4 DB sources
  │     expired · warning · overdue_maintenance · major_inspection
  │     each row includes: equipmentType, roomNumber, floor, building
  │
  ├── LINE (all enabled depts in lineStore)
  │     buildLineMessage(alerts)  →  send via LINE Messaging API / Notify
  │
  └── SMTP (if smtpStore configured)
        buildEmailHtml(alerts)   →  nodemailer.sendMail()
        to: request.to || smtpStore.fromEmail
```

---

## 9. QR Code Flow

```
[Room Registration Page]
  ↓ Admin fills Room + Equipment form
  ↓ POST /api/rooms  (creates room + equipment in one transaction)
  ↓ Response: { id: 42 }
  ↓ QRCodeSVG renders:  http://localhost:5173/mobile-scan?roomId=42
  ↓ Admin downloads PNG (canvas → toDataURL)

[Maintenance Staff scans QR]
  ↓ Opens /mobile-scan?roomId=42
  ↓ GET /api/public/rooms/42  (NO auth required)
  ↓ Displays: room number · floor · wing · all equipment + status
```

---

## 10. Data Flow (React Query + Hono RPC)

```
React Component
  → useQuery({ queryKey: ['rooms', params], queryFn })
      → api.rooms.$get({ query: params })   ← Hono RPC typed client
          → fetch('/api/rooms?...')
              → authMiddleware verifies JWT
              → route handler queries PostgreSQL via Drizzle ORM
              → returns JSON
          ← typed response
      ← cached by React Query (staleTime, gcTime)
  → renders data / loading skeleton / error state

Mutation (create / update / delete):
  → useMutation({ mutationFn })
      → api.rooms.$post({ json: body })
          → POST /api/rooms
              → zValidator validates body against Zod schema
              → DB insert / update / delete
      ← onSuccess: queryClient.invalidateQueries(['rooms'])
          → React Query refetches → UI updates
```

---

## 11. Shared Types Architecture

```
backend/src/shared/types.ts  ← SOURCE OF TRUTH
  │
  ├── Enums:        roomType · equipmentStatus · equipmentCategory
  │                 inspectionResult · maintenanceType · priority
  │                 userRoleEnum (admin | manager | staff)
  │                 buildingEnum (East Wing | West Wing | North Wing)
  │
  ├── Create:       createRoom · createEquipment · createRoomWithEquipment
  │                 createInspection · createMaintenance · login
  │
  ├── Update:       updateInspection · updateMaintenance
  │
  ├── Query:        pagination · equipmentQuery · roomQuery · inspectionQuery
  │
  └── Types:        RoomType · Building · EquipmentStatus · EquipmentCategory
                    InspectionResult · UserRole · CreateEquipment · etc.

frontend/src/shared/types.ts  ← MIRROR COPY
  └── Same schemas — used by @tanstack/react-form + useQuery type params
```

---

## 12. Richmond Design System

| Token | Value | Usage |
|-------|-------|-------|
| Primary navy | `#162839` | Sidebar · buttons · headings · SMTP header |
| Amber gold | `#fed488` | Logo badge · admin badge · email header text |
| Background | `#f8f9fa` | App + email body background |
| Sidebar | `#f1f5f9` | Slate-100 sidebar fill |
| Radius | `0.375rem` | All card / input borders |

**Status colors (consistent across all pages + email):**

| Status | Classes |
|--------|---------|
| Active | `bg-green-50 text-green-700 border-green-200` |
| Warning | `bg-amber-50 text-amber-700 border-amber-200` |
| Expired | `bg-red-50 text-red-700 border-red-200` |

**Role badge colors:**

| Role | Style |
|------|-------|
| admin | `bg-[#162839] text-[#fed488]` (navy + amber) |
| manager | `bg-blue-50 text-blue-700 border-blue-200` |
| staff | `bg-slate-100 text-slate-600 border-slate-200` |

**Typography:** Manrope extrabold headings (`color: #162839`), Inter body.

**Site Header:**  
`Cloud-Server-Cover-BG.webp` background → `bg-slate-50/80 backdrop-blur-md` overlay →  
`justify-between`: left = SidebarTrigger + Breadcrumb · right = `LogoGRM.svg`

---

## 13. Seed Data (7 users)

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

## 14. Quick Start

### Prerequisites
- **Bun** — `curl -fsSL https://bun.sh/install | bash`
- **PostgreSQL** — running locally or via Docker / remote

### .env (backend/.env)
```env
DATABASE_URL=postgresql://user:pass@host:5432/dbname
JWT_SECRET=change-this-in-production
PORT=3000
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
BACKEND_URL=http://localhost:3000
FRONTEND_URL=http://localhost:5173
```

### Run
```bash
# Terminal 1 — Backend (port 3000)
cd backend
bun install
bun db:push      # create tables + enums in PostgreSQL
bun db:seed      # seed 22 rooms, ~100 equipment, 7 users
bun dev          # http://localhost:3000 (--watch)

# Terminal 2 — Frontend (port 5173)
cd frontend
bun install
bun dev          # http://localhost:5173 (proxies /api → :3000)
```

### Verify
```bash
curl http://localhost:3000/api/health       # → {"status":"ok"}
# Open http://localhost:5173/login
# admin@hotelguard.com / admin123
```

---

## 15. Phase History

| Phase | Date | Summary |
|-------|------|---------|
| **1** | Early | Full-stack conversion: Hono backend · Drizzle ORM · TanStack Router + Query + Form |
| **2** | Early | Richmond design system: navy #162839 · amber #fed488 · Manrope · status badges |
| **3** | Early | Gap analysis: CRUD completion · Notifications API · Settings API · Room detail QR |
| **4** | Early | Manager role: dept-scoped team API · manager page · 401 loop fix · 7-user seed |
| **5** | Early | Build system: tsc -b 0 errors · missing schema exports · Hono RPC depth workaround |
| **6** | 2026-04-14 | Unified User Management (`/users`) · LINE Messaging API per-dept · `auth/me` dept fix |
| **7** | 2026-04-14 | Wing structure: East/West/North Wing with floor ranges · building → varchar(50) |
| **8** | 2026-04-14 | Header branding: BG image + LogoGRM.svg + justify-between layout |
| **9** | 2026-04-14 | SMTP email: nodemailer · 3 endpoints · `dispatch-alerts` with room/floor/wing · LINE template fix |

---

## 16. Known Limitations / Future Work

| Area | Current State | Future |
|------|--------------|--------|
| Settings persistence | In-memory — lost on server restart | Persist to PostgreSQL table |
| LINE / SMTP persistence | In-memory store | Persist to PostgreSQL |
| Auto-trigger alerts | Manual dispatch only (button in Settings) | Background job / cron on backend |
| Seed wing assignment | All 22 seeded rooms default to `'East Wing'` | Distribute across correct wings |
| Admin floor-issues chart | Groups by bare floor number | Group by wing + floor |
| Equipment wing filter | Filter by floor only | Add wing/building filter |
| Room detail wing badge | Floor shown without wing | Add wing badge next to floor |
| Read/unread tracking | `read: false` always; no persist | Mark-as-read stored in DB or localStorage |
| Hono RPC type depth | 12-route chain → `UnionToIntersection` overflow → `client as any` | Split chain into ≤8 groups |
| Monorepo shared types | Manual mirror copy of `shared/types.ts` | Workspace package |
| LINE LINE Notify | Deprecated 2025-03; kept as fallback | Remove fallback, require chatId |
