<div align="center">

# 🐾 PawRescue

### Rescue. Adopt. Donate.

**A full-stack pet rescue, adoption and donation platform** — React Native mobile app, React admin portal and Node.js REST API with secure PayHere payments.

[![React Native](https://img.shields.io/badge/React%20Native-Expo%20SDK%2054-000020?logo=expo&logoColor=white)](https://expo.dev/)
[![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![PayHere](https://img.shields.io/badge/Payments-PayHere%20Sandbox-5A2D82)](https://www.payhere.lk/)
[![Deployment Ready](https://img.shields.io/badge/Status-Deployment%20Ready-2F8F83)](./DEPLOYMENT.md)

</div>

---

## 🎬 45-Second Demo

<div align="center">

<a href="docs/demo-45s.mp4" title="Watch the 45-second demo with sound">
  <img src="docs/demo-45s.gif" alt="PawRescue 45-second product demo" width="820" />
</a>

**▶ The demo starts playing automatically and loops when you scroll to it.**

[🎧 Watch the 45-second MP4 with voice-over](docs/demo-45s.mp4) · [📘 Deployment Guide](DEPLOYMENT.md)

<sub>The GIF auto-plays in GitHub READMEs. GitHub blocks autoplay for MP4 files, so the GIF is the auto-playing preview and the MP4 above has the full voice-over.</sub>

</div>

---

## 🌐 Live Website

**Admin Portal (live):** [https://paw-rescue-admin.vercel.app](https://paw-rescue-admin.vercel.app)

| Page | Link | Access |
| --- | --- | --- |
| Login | [paw-rescue-admin.vercel.app/login](https://paw-rescue-admin.vercel.app/login) | Public |
| Dashboard | [paw-rescue-admin.vercel.app](https://paw-rescue-admin.vercel.app/) | Admin login |
| Campaigns | [paw-rescue-admin.vercel.app/campaigns](https://paw-rescue-admin.vercel.app/campaigns) | Admin login |
| Verification | [paw-rescue-admin.vercel.app/verifications](https://paw-rescue-admin.vercel.app/verifications) | Admin login |
| Users | [paw-rescue-admin.vercel.app/users](https://paw-rescue-admin.vercel.app/users) | Admin login |
| Campaign details | `https://paw-rescue-admin.vercel.app/campaign/<id>` | Admin login |

**Backend API (live):** [https://pawrescue-api-kenath07.onrender.com](https://pawrescue-api-kenath07.onrender.com)

| Endpoint | Link |
| --- | --- |
| Health check | [pawrescue-api-kenath07.onrender.com/api/health](https://pawrescue-api-kenath07.onrender.com/api/health) |
| Base API URL | `https://pawrescue-api-kenath07.onrender.com/api` |

**Mobile App:** Android APK build — [Expo build page](https://expo.dev/accounts/kenath/projects/pawrescue-app/builds/6110f9ee-227d-413c-b6e9-350f80803299)

> Create the admin account from the Login page (**Need an admin account? Register**) with the `ADMIN_SECRET` from Render → service → Environment. Render free plan sleeps after idle, so the first request can take about 50 seconds.

---

## 📖 Overview

**PawRescue** connects pet lovers, shelters, rescuers and donors in one platform. Users can browse and save pets, request adoptions, book appointments, report rescue cases, find nearby shelters, and donate to verified campaigns. Admins review campaigns and verification documents, approve or reject them, and manage users.

The project has three apps in one repository:

| App | Folder | What it does | Stack |
| --- | --- | --- | --- |
| **Mobile App** | [`pawrescue-app`](./pawrescue-app) | Pet discovery, adoption requests, appointments, rescue reports, shelters, campaigns and PayHere donations | React Native 0.81, Expo SDK 54, Expo Router, TypeScript |
| **Admin Portal** | [`paw-rescue-admin`](./paw-rescue-admin) | Campaign verification, document review, user management, dashboard | React 19, Vite 8, React Router 7, Axios |
| **Backend API** | [`backend`](./backend) | Auth, pets, campaigns, payments, adoptions, appointments, shelters, rescue cases | Node.js, Express 5, MongoDB, Mongoose, JWT |

---

## ✨ Key Features

### 📱 Mobile App (iOS & Android)
- Register and log in with JWT authentication
- Browse pets, view details and save favourites
- Submit and manage adoption requests
- Book and manage appointments
- Find shelters, search locations and open maps
- Report rescue cases, edit and track them
- Create and edit donation campaigns
- Donate to campaigns via **PayHere hosted checkout**
- Profile, activity and saved pets

### 🖥️ Admin Portal
- Admin login and protected routes (JWT)
- Register admin accounts with `ADMIN_SECRET`
- Campaign management with search and status filters
- Verification workflow: review documents, approve or reject with notes
- Campaign detail view with target amount, organizer info and payment status
- Admin-only users directory

### ⚙️ Backend API
- REST API with Express 5 and Mongoose
- JWT auth with role-based access (`user` / `admin`)
- Secure PayHere payment flow:
  - Server-side payment creation and MD5 signature
  - Hosted checkout page
  - Return, cancel and server-to-server notify handling
  - Retrieval API confirmation for local testing
  - **Idempotent crediting** — a campaign is credited only once
- Campaign progress is admin-only; normal donations go through PayHere
- Configurable CORS (`CORS_ORIGINS`) and `trust proxy` for hosting
- Health check endpoint: `GET /api/health`

---

## 🧱 Tech Stack

| Layer | Technologies |
| --- | --- |
| **Mobile** | React Native 0.81, Expo SDK 54, Expo Router, TypeScript, React Navigation, `react-native-maps`, `expo-image-picker`, `expo-document-picker`, `expo-location`, `expo-web-browser` |
| **Admin Portal** | React 19, Vite 8, React Router 7, Axios, Lucide React, ESLint |
| **Backend** | Node.js 20+, Express 5, Mongoose 9, JSON Web Tokens, bcryptjs, Multer, CORS, dotenv |
| **Database** | MongoDB (Docker locally, MongoDB Atlas in production) |
| **Payments** | PayHere (sandbox tested; live configuration ready via `PAYHERE_IS_SANDBOX=false`) |
| **Deployment** | Render (`render.yaml`), Vercel (`paw-rescue-admin/vercel.json`), Expo EAS (`pawrescue-app/eas.json`), MongoDB Atlas |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    Mobile["📱 Expo Mobile App"] -->|REST / JWT| API["⚙️ Express API"]
    Admin["🖥️ React Admin Portal"] -->|REST / JWT| API
    API --> DB[("🍃 MongoDB")]
    API -->|Create payment / signatures| PH["💳 PayHere Checkout"]
    PH -->|Return + Server Notify| API
    PH -.->|Payment Retrieval API| API
```

### Donation flow
1. A logged-in user enters an amount on a campaign page and taps **Donate**.
2. The app calls `POST /api/payments/params` with the JWT.
3. The backend creates a `Payment` record (`pending`) and returns PayHere parameters plus a `checkout_url`.
4. The app opens `checkout_url` in the browser; the hosted checkout page submits the PayHere form.
5. PayHere redirects to `GET /api/payments/return` (or `/cancel`) and calls `POST /api/payments/notify`.
6. The backend verifies the `md5sig` signature and credits the campaign **only once**.
7. The app polls `GET /api/payments/status/:orderId` and shows the result.

---

## 🖼️ Screens at a Glance

| Admin — Campaign Verification | Admin — Users & Campaigns |
| --- | --- |
| ![Admin campaign verification](docs/screenshots/admin-verification.png) | ![Admin users and campaigns](docs/screenshots/admin-management.png) |

| PayHere Donations | Mobile App & Architecture |
| --- | --- |
| ![PayHere donation flow](docs/screenshots/payhere-donations.png) | ![Mobile app and architecture](docs/screenshots/mobile-architecture.png) |

---

## 📂 Project Structure

```text
PawRescue/
├── backend/                     # Express + MongoDB REST API
│   ├── config/                  # PayHere configuration
│   ├── controllers/             # Auth, pets, campaigns, payments, ...
│   ├── middleware/              # JWT auth and role checks
│   ├── models/                  # Mongoose schemas
│   ├── routes/                  # API routes
│   ├── tests/api.test.js        # Backend test suite (node:test)
│   ├── railway.json             # Railway deployment config (alternative host)
│   ├── .env.production.example  # Production env template
│   └── server.js                # Express app + server
├── paw-rescue-admin/            # React + Vite admin portal
│   ├── src/pages/               # Dashboard, Campaigns, Users, Login, ...
│   ├── vercel.json              # Vercel build + SPA rewrites
│   └── .env.example
├── pawrescue-app/               # Expo React Native mobile app
│   ├── app/                     # Expo Router screens
│   ├── screens/                 # Screen components
│   ├── services/                # API and payment services
│   ├── app.config.js            # Dynamic Expo config (Maps key)
│   ├── app.json                 # App IDs and permissions
│   ├── eas.json                 # EAS build profiles
│   └── .env.production.example
├── docs/                        # Demo video, GIF and screenshots
├── render.yaml                  # Render Blueprint for the backend API
├── DEPLOYMENT.md                # Step-by-step deployment guide
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js 20 LTS or 22 LTS** (mobile app supports `>=20 <24`)
- **npm**
- **MongoDB** — local Docker container or a MongoDB Atlas cluster
- **Expo Go** app or an Android/iOS emulator for the mobile app
- **PayHere sandbox account** for payment testing
- **Google Maps API key** (Places + Maps) for location search

### 1. Clone and install

```bash
git clone https://github.com/Kenath07/pawrescue.git PawRescue
cd PawRescue

# Backend
cd backend && npm install

# Admin portal
cd ../paw-rescue-admin && npm install

# Mobile app
cd ../pawrescue-app && npm install
```

### 2. Start MongoDB (local)

```bash
docker run -d --name pawrescue-mongo -p 27017:27017 -v pawrescue-mongo:/data/db mongo:7
```

Or use MongoDB Atlas and put the connection string in `backend/.env` as `MONGODB_URI`.

### 3. Configure environment variables

Copy `.env.example` to `.env` in each app and fill in your values. **Never commit `.env` files.**

**`backend/.env`** (see [`backend/.env.example`](./backend/.env.example))

| Variable | Description |
| --- | --- |
| `PORT` | API port (default `3001`) |
| `PUBLIC_URL` | Public backend URL used in PayHere return/cancel links |
| `CORS_ORIGINS` | Comma-separated allowed admin origins (`*` for local dev) |
| `MONGODB_URI` | Local: `mongodb://127.0.0.1:27017/pawrescue` · Production: Atlas URI |
| `JWT_SECRET`, `JWT_EXPIRE` | JWT signing secret and lifetime (e.g. `7d`) |
| `ADMIN_SECRET` | Secret required to register an admin account |
| `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET` | PayHere merchant credentials |
| `PAYHERE_APP_ID`, `PAYHERE_APP_SECRET` | PayHere API key for payment confirmation (Retrieval API) |
| `PAYHERE_IS_SANDBOX` | `true` for sandbox, `false` for live |

**`paw-rescue-admin/.env`** (see [`.env.example`](./paw-rescue-admin/.env.example))

```env
VITE_API_BASE_URL=http://localhost:3001/api
```

**`pawrescue-app/.env`** (see [`.env.example`](./pawrescue-app/.env.example) and [`.env.production.example`](./pawrescue-app/.env.production.example))

```env
# true = local backend (development only), false = live Render backend
EXPO_PUBLIC_USE_LOCAL_API=false
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_key
# Optional on a real phone: use your computer's LAN IP
# EXPO_PUBLIC_API_URL=http://192.168.1.10:3001/api
```

Release builds ignore `EXPO_PUBLIC_USE_LOCAL_API`. `pawrescue-app/eas.json` sets `EXPO_PUBLIC_API_URL=https://pawrescue-api-kenath07.onrender.com/api` for preview and production builds. Add `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` as an EAS environment variable before building. Mobile setup details: [`pawrescue-app/README.md`](./pawrescue-app/README.md).

### 4. Run the apps

Open three terminals:

```bash
# Terminal 1 — Backend API (http://localhost:3001)
cd backend
npm run dev
```

```bash
# Terminal 2 — Admin Portal (http://localhost:5173)
cd paw-rescue-admin
npm run dev
```

```bash
# Terminal 3 — Mobile App
cd pawrescue-app
npx expo start
```

### 5. Initialize database data

Create the default pet categories once:

```bash
curl -X POST http://localhost:3001/api/categories/initialize
```

Check the backend is healthy:

```bash
curl http://localhost:3001/api/health
# {"status":"ok","database":"connected",...}
```

Register the first admin from the admin portal login page (**Need an admin account? Register**) using your `ADMIN_SECRET`.

---

## 💳 PayHere Setup (Sandbox)

1. Sign in at [sandbox.payhere.lk](https://sandbox.payhere.lk) and add a domain (`localhost` for local testing).
2. Copy the **Merchant ID** and **Merchant Secret** into `PAYHERE_MERCHANT_ID` and `PAYHERE_MERCHANT_SECRET`.
3. Create an API key under **Settings → API Keys**, allow domain `*` in sandbox, enable **Payment Retrieval**, and set `PAYHERE_APP_ID` and `PAYHERE_APP_SECRET`.
4. The backend uses PayHere's Retrieval API to confirm payments on localhost because PayHere's browser return only sends `order_id`.
5. For a public deployment, set `PUBLIC_URL` to your HTTPS backend URL, add that domain in PayHere, and use its Merchant Secret. PayHere then calls `POST /api/payments/notify` directly.

> ⚠️ Live payments need a live PayHere merchant account and live API key. Set `PAYHERE_IS_SANDBOX=false` only when you are ready for live payments.

---

## 🧪 Tests & Verification

All checks below were run locally on the final code:

| Check | Command | Result |
| --- | --- | --- |
| Backend tests | `cd backend && npm test` | **12/12 passing** |
| Admin lint | `cd paw-rescue-admin && npm run lint` | **0 errors** |
| Admin production build | `cd paw-rescue-admin && npm run build` | **Passed** |
| Mobile TypeScript | `cd pawrescue-app && npx tsc --noEmit` | **Passed** |
| Mobile lint | `cd pawrescue-app && npx expo lint` | **0 errors, 0 warnings** |
| Mobile Android bundle | `cd pawrescue-app && CI=1 npx expo export --platform android` | **Passed** |
| Expo prebuild config | `npx expo config --type prebuild --json` | Bundle ID `com.pawrescue.app`, permissions and Maps key injected |
| Deployment smoke check | Production env + Atlas temp DB | **18/18 passed** |
| PayHere sandbox payment | Real sandbox card checkout + Retrieval API | **Verified** — campaign amount updated |
| Secret scan | Project files excluding `.env` | **No secrets found** |

Backend tests use a temporary `pawrescue_test` database and drop it after the run (MongoDB must be running).

**Live deployment:**
- Admin portal on Vercel: **https://paw-rescue-admin.vercel.app** (HTTP 200, SPA routes and API URL verified)
- Backend API on Render: **https://pawrescue-api-kenath07.onrender.com** — health returns `status: ok`, `database: connected`; CORS verified; 10 categories initialized

**Not yet verified:**
- Admin login on the live API (create the admin account with `ADMIN_SECRET` from Render → Environment)
- Mobile app on a physical phone or emulator
- PayHere with real money (live keys must be added on Render; sandbox only so far)

---

## 🌐 Deployment

The project is **deployment-ready**. Full instructions are in **[DEPLOYMENT.md](./DEPLOYMENT.md)**.

| Part | Host | Live URL | Config file / setting |
| --- | --- | --- | --- |
| Database | MongoDB Atlas | — | `MONGODB_URI` |
| Backend API | Render | `https://pawrescue-api-kenath07.onrender.com` | `render.yaml` Blueprint, health check `/api/health` |
| Admin Portal | Vercel | **https://paw-rescue-admin.vercel.app** | `paw-rescue-admin/vercel.json`, `VITE_API_BASE_URL` |
| Mobile App | Expo EAS Build | APK build: [expo.dev build page](https://expo.dev/accounts/kenath/projects/pawrescue-app/builds/6110f9ee-227d-413c-b6e9-350f80803299) | `pawrescue-app/eas.json`, `app.json`, `app.config.js` |

One-click Render Blueprint: https://render.com/deploy?repo=https://github.com/Kenath07/pawrescue

Production checklist:
- [x] Admin portal is live on Vercel
- [x] Admin build uses `https://pawrescue-api-kenath07.onrender.com/api`
- [x] Render Blueprint applied — backend API is live
- [x] `https://pawrescue-api-kenath07.onrender.com/api/health` returns `status: ok` and `database: connected`
- [x] `POST /api/categories/initialize` was run on the production database
- [x] `CORS_ORIGINS` contains the admin URL (verified)
- [ ] Admin portal login works against the Render API
- [ ] PayHere live keys set on Render with `PAYHERE_IS_SANDBOX=false` and backend domain added in PayHere
- [ ] Mobile build points to `https://pawrescue-api-kenath07.onrender.com/api` and works on a real phone
- [ ] Replace or remove demo accounts before going live

---

## 🔌 API Overview

| Area | Base Route | Auth |
| --- | --- | --- |
| Health | `GET /api/health` | Public |
| Auth | `/api/auth` — register, login, me, favorites, users | Users / Admin |
| Pets | `/api/pets` — create, list, details, update, delete | Public reads / Users write |
| Categories | `/api/categories` — list, initialize | Public |
| Campaigns | `/api/campaigns` — list, create, update, verify, progress | Public reads / Users / Admin |
| Payments | `/api/payments` — params, checkout, notify, return, cancel, status | Users / PayHere callback |
| Adoptions | `/api/adoptions` — requests and status updates | Users |
| Appointments | `/api/appointments` — create, list, update, delete | Users |
| Shelters | `/api/shelters` — list, details, create, update, delete | Public reads / Users write |
| Rescue Cases | `/api/rescues` — list, create, update, delete | Public reads / Users write |

Security notes:
- `POST /api/payments/notify` is public because PayHere calls it without a user token, but it is protected by the MD5 signature check.
- `GET /api/auth/users` and `PUT /api/campaigns/:id/progress` are admin-only.

---

## 📌 Important Notes

- The mobile app targets **Android and iOS**. Web export is not supported because `react-native-maps` has no web implementation.
- Never commit `.env` files; production secrets belong in Render / Vercel / EAS environment settings.
- PayHere sandbox payments use test cards only. Do not use real card details in sandbox.
- The demo video shows screens from the real running admin portal and the PayHere sandbox checkout with local demo data. The sandbox card payment flow was verified separately end to end.

---

## 👤 Author

**Kenath** — GitHub: [@Kenath07](https://github.com/Kenath07)

Built as a full-stack portfolio project. Contributions, issues and suggestions are welcome.

---

<div align="center">
  <sub>🐾 PawRescue — Rescue. Adopt. Donate.</sub>
</div>
