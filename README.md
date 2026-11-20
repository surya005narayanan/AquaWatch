# 🌊 AquaWatch: Connectivity-Aware Mobile Water Leakage Reporting and Resource Conservation Platform

**AquaWatch** is a production-grade Progressive Web App (PWA) and RESTful cloud platform engineered specifically to address municipal clean water loss, intermittent mobile network connectivity in the field, and community-driven resource conservation.

Developed as a **Mobile Computing Capstone Project**, AquaWatch demonstrates practical implementations of modern mobile systems engineering:
- **Offline-First Storage**: Zero data loss during disconnection using client-side IndexedDB (Dexie.js).
- **Connectivity-Aware Synchronization**: Dynamic network monitoring (`navigator.onLine` + `/api/health` heartbeat ping) with exponential backoff foreground retries.
- **Idempotency & Duplicate Prevention**: Stable client-generated UUIDs preventing repeated submissions across retries.
- **Intelligent Duplicate Assistance**: Dual-parameter engine evaluating Haversine geographic proximity ($\le 100\text{m}$) and token/character text similarity algorithms for human-in-the-loop decision making.
- **Geographic Information Systems (GIS)**: Interactive OpenStreetMap rendering via Leaflet with polite GPS permission handling.
- **End-to-End Maintenance Workflow**: Full lifecycle tracking (`Submitted` $\rightarrow$ `Under Review` $\rightarrow$ `Verified` $\rightarrow$ `Assigned` $\rightarrow$ `In Progress` $\rightarrow$ `Resolved` / `Rejected`) with immutable audit history.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router DOM, Lucide Icons |
| **Mobile PWA** | Web App Manifest (`manifest.webmanifest`), Service Worker (`sw.js`), Install Prompt |
| **Offline DB** | IndexedDB powered by Dexie.js (`drafts`, `syncQueue`, `cachedReports`) |
| **Maps & GIS** | Leaflet.js, React-Leaflet, OpenStreetMap |
| **Backend** | Node.js, Express.js, REST API Architecture, Multer (multipart & base64 photos) |
| **Database** | PostgreSQL 18, Prisma ORM, Full Database Migrations & Seeds |
| **Security** | JWT (JSON Web Tokens), Bcrypt password hashing, Role-Based Access Control (RBAC) |

---

## 👥 Demo Accounts & Roles

Pre-configured demo users are available in the database (or clickable via 1-click fill on the Sign In page):

| Role | Email | Password | Access Privileges |
|---|---|---|---|
| **Administrator** | `admin@aquawatch.org` | `admin123` | Full administrative command center, analytics, report verification, duplicate flag review, worker assignment |
| **Maintenance Lead** | `worker1@aquawatch.org` | `worker123` | View assigned leaks, update repair status (`In Progress`, `Resolved`), add field remarks |
| **Field Tech** | `worker2@aquawatch.org` | `worker123` | Field work execution and resolution |
| **Citizen** | `citizen@aquawatch.org` | `citizen123` | Private leak reporting, offline drafts, live remediation progress tracking |

*Guest citizens can also report leaks anonymously without signing in.*

---

## 📱 Mobile Computing Features & Architecture

### 1. Offline Report Capture (Module 1)
- Reports can be initiated, filled, photographed, and saved while completely offline.
- Images are preserved locally in IndexedDB as Base64/DataURL blobs.
- Drafts can be resumed, edited, or deleted at any time.
- Implements 10 lifecycle states: `Draft`, `Pending Sync`, `Submitted`, `Under Review`, `Verified`, `Assigned`, `In Progress`, `Resolved`, `Rejected`, `Needs Attention`.

### 2. Connectivity Detection & Foreground Sync (Module 2)
- Monitored via dual check: browser events (`online`/`offline`) + active backend heartbeat (`GET /api/health`).
- Visual real-time indicator pill:
  - 🟢 **Online**: Device connected and backend responsive.
  - 🟡 **Server Degraded**: Browser has network, but backend is unreachable.
  - 🔴 **Offline**: Network disconnected. Reports queue in IndexedDB.
  - 🔵 **Syncing**: Foreground synchronization active.
- **Retry Mechanism**: Controlled exponential backoff (2s, 4s, 8s, 16s, max 30s) with retry limits and manual "Sync Now" button.
- Re-triggers automatically upon window focus (`visibilitychange`).

### 3. Idempotent Duplicate Submission Prevention
- Every report generates a stable client UUID (`crypto.randomUUID()`) upon creation.
- The server enforces a PostgreSQL `UNIQUE` constraint on `clientReportId`.
- If a client retries synchronization multiple times, the server acknowledges with HTTP 200/201 and `isDuplicateSubmission: true`, without creating duplicate database rows or duplicate history events.

### 4. Intelligent Duplicate Detection Assistance (Module 7)
- Computes **Haversine Distance** in meters between report GPS coordinates.
- Computes **Text Similarity** combining token-level Jaccard overlap and character-level Dice coefficient.
- Flags suspected duplicates ($\le 100\text{m}$ distance and high similarity) into `DuplicateFlag` table.
- **Human-in-the-Loop**: Administrators review side-by-side comparison with distance and score, with choices to "Confirm Duplicate" or "Mark as Separate Issue".

### 5. OpenStreetMap & Geolocation (Module 8)
- Leaflet map with interactive draggable pin and click-to-pin.
- Polite GPS request explaining transparently why location is needed.
- Graceful fallback to manual address or landmark descriptions when GPS is denied or unavailable.
- Public community map strips reporter identities to preserve citizen privacy.

---

## 🚀 Quick Start & Local Setup

### Prerequisites
- Node.js (v18 or higher)
- npm (v9 or higher)
- PostgreSQL (or local cluster)

### 1. Clone & Install Dependencies
```bash
# In project root (c:\MC)
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables
Create or verify `server/.env`:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres@127.0.0.1:5433/aquawatch?schema=public"
JWT_SECRET="aquawatch_capstone_jwt_secret_key_2026_super_secure"
JWT_EXPIRES_IN="7d"
DUPLICATE_DISTANCE_THRESHOLD_METERS=100
DUPLICATE_SIMILARITY_THRESHOLD=0.35
UPLOAD_DIR="./uploads"
```

### 3. Initialize Database & Seed Demo Data
```bash
cd server
npx prisma db push
node prisma/seed.js
```

### 4. Build & Launch Full-Stack Application
```bash
# Build the PWA frontend
cd ../client
npm run build

# Start the Express full-stack server
cd ../server
npm start
```

Open your browser to:
👉 **`http://localhost:5000`**

*(For active frontend development with hot-reload, run `cd client && npm run dev` on port 5173).*

---

## 🧪 Automated Test Suite

AquaWatch includes a complete automated test suite validating all required scenarios:
```bash
cd server
node test/runTests.js
```

**Test Execution Results:**
```
====================================================
🧪 RUNNING AQUAWATCH COMPREHENSIVE TEST SUITE
====================================================

TEST 1: Health check returns online and healthy PostgreSQL DB... ✅ PASSED
TEST 2: Authentication: Admin, Worker, and Citizen logins succeed with proper roles... ✅ PASSED
TEST 3: Normal Online Reporting: Creates report and persists to PostgreSQL... ✅ PASSED
TEST 4: Duplicate Submission Prevention: Idempotency key prevents duplicate records... ✅ PASSED
TEST 5: Duplicate Report Detection: Flags geographically proximate similar reports... ✅ PASSED
TEST 6: Administrator Workflow: Submitted -> Under Review -> Verified -> Assigned -> In Progress -> Resolved... ✅ PASSED
TEST 7: Administrator Workflow: Rejection requires mandatory reason... ✅ PASSED
TEST 8: Public Community Map: Provides coordinates without leaking reporter private email/phone... ✅ PASSED
TEST 9: Analytics: Calculates genuine metrics from actual database records... ✅ PASSED

====================================================
🎉 TEST SUMMARY: 9 of 9 tests passed successfully!
====================================================
```

---

## 📂 Project Directory Structure

```
c:\MC\
├── client/                      # React 18 + Vite PWA
│   ├── public/
│   │   ├── favicon.ico
│   │   ├── logo.svg
│   │   ├── manifest.webmanifest # PWA Web App Manifest
│   │   └── sw.js                # Service Worker (Cache-first app shell)
│   ├── src/
│   │   ├── components/
│   │   │   └── common/          # Header, ConnectivityBanner, MapPicker, Badges, etc.
│   │   ├── context/             # AuthContext, ConnectivityContext
│   │   ├── database/            # Dexie.js IndexedDB schema & sync helpers
│   │   ├── pages/
│   │   │   ├── admin/           # AdminDashboard, AdminReportDetail, AdminAnalytics
│   │   │   ├── auth/            # Login, Register
│   │   │   └── citizen/         # CitizenDashboard, CreateReport, ReportDetails, PublicMap
│   │   ├── services/            # API client, SyncService
│   │   └── styles/              # Tailwind CSS configuration
│   ├── package.json
│   └── vite.config.js
│
├── server/                      # Node.js + Express REST API
│   ├── prisma/
│   │   ├── schema.prisma        # PostgreSQL Schema (User, Report, History, DuplicateFlags)
│   │   └── seed.js              # Realistic seed script
│   ├── src/
│   │   ├── config/              # Prisma client singleton
│   │   ├── controllers/         # Auth, Report, Analytics controllers
│   │   ├── middleware/          # JWT auth, RBAC, Multer upload
│   │   ├── routes/              # Express API routers
│   │   ├── services/            # Duplicate detection algorithm
│   │   ├── utils/               # Haversine distance & text similarity
│   │   └── index.js             # Server entry point & static PWA server
│   ├── test/
│   │   └── runTests.js          # Automated end-to-end integration tests
│   └── package.json
│
├── .gitignore
├── package.json                 # Monorepo task orchestrator
└── README.md
```

---

## 📜 Academic Capstone Evaluation Checklist

- [x] **Mobile-first PWA**: Responsive on mobile, tablet, and desktop viewports with install prompt.
- [x] **Service Worker**: Precaches app shell; offline fallback when disconnected.
- [x] **IndexedDB**: Persistent local report drafts, sync queue, and photo preservation.
- [x] **Network Heartbeat**: Real-time ping checking backend reachability, not merely `navigator.onLine`.
- [x] **Sync Engine**: Automatic synchronization with exponential backoff and manual trigger.
- [x] **Idempotency**: Stable UUID client keys preventing accidental duplicate submissions.
- [x] **Duplicate Detection**: Geospatial proximity + text similarity flagging with human review.
- [x] **GIS Integration**: Interactive Leaflet maps with status color coding.
- [x] **Security**: JWT authentication, bcrypt passwords, and role-based access control.
- [x] **Telemetry & Analytics**: Empirical metrics calculated from database rows, without fabricated values.
